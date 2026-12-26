import { Injectable, Logger, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, Prisma } from '@prisma/client';
import { ErrorCode } from '@dobby-pet/shared-types';
import * as argon2 from 'argon2';
import { v4 as uuidv4 } from 'uuid';

import { PrismaService } from '@/prisma/prisma.service';

type UserWithRole = Prisma.UserGetPayload<{
  include: { role: { include: { permissions: { select: { action: true; subject: true } } } } };
}>;

/** Lock the account after this many consecutive failed login attempts. */
const MAX_FAILED_LOGIN_ATTEMPTS = 5;

/**
 * AuthService — login, refresh-token rotation, logout, and current-user lookup.
 *
 * Error messages are Romanian-friendly but generic; machine-readable codes come
 * from @dobby-pet/shared-types `ErrorCode` and surface in the standard error envelope.
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // ---------------------------------------------------------------------------
  // Login
  // ---------------------------------------------------------------------------

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        role: {
          include: { permissions: { select: { action: true, subject: true } } },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        message: 'Email sau parolă incorecte.',
        errorCode: ErrorCode.AUTH_INVALID_CREDENTIALS,
      });
    }

    if (user.status === AccountStatus.DISABLED) {
      throw new ForbiddenException({
        message: 'Contul este dezactivat.',
        errorCode: ErrorCode.AUTH_FORBIDDEN,
      });
    }

    // Locked (5 failed attempts or admin action): the old password no longer
    // works; the user must recover the account via a password reset.
    if (user.status === AccountStatus.LOCKED || user.lockedAt) {
      throw new ForbiddenException({
        message: 'Cont blocat. Resetează-ți parola pentru a-l recupera.',
        errorCode: ErrorCode.ACCOUNT_LOCKED,
      });
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);

    if (!passwordValid) {
      const attempts = user.failedLoginAttempts + 1;
      const shouldLock = attempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: attempts,
          ...(shouldLock ? { status: AccountStatus.LOCKED, lockedAt: new Date() } : {}),
        },
      });

      if (shouldLock) {
        // Wipe sessions so a previously-logged-in device can't keep working.
        await this.prisma.refreshToken.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        this.logger.warn(`Account ${user.email} locked after ${attempts} failed attempts`);
        throw new ForbiddenException({
          message:
            'Cont blocat după prea multe încercări. Resetează-ți parola pentru a-l recupera.',
          errorCode: ErrorCode.ACCOUNT_LOCKED,
        });
      }

      throw new UnauthorizedException({
        message: 'Email sau parolă incorecte.',
        errorCode: ErrorCode.AUTH_INVALID_CREDENTIALS,
      });
    }

    // Successful login: reset the failed-attempt counter.
    if (user.failedLoginAttempts > 0) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0 },
      });
    }

    this.logger.log(`User ${user.email} logged in`);
    return this.createSession(user);
  }

  /**
   * Issues tokens for an already authenticated user. Multi-device: each session
   * gets its own refresh token; other devices' sessions are not revoked here.
   */
  async createSession(user: UserWithRole) {
    const tokens = await this.generateTokens(user.id, user.email, user.role?.slug ?? '');

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: this.toAuthUser(user),
    };
  }

  // ---------------------------------------------------------------------------
  // Refresh tokens (rotation)
  // ---------------------------------------------------------------------------

  async refreshTokens(refreshToken: string) {
    const storedTokens = await this.prisma.refreshToken.findMany({
      where: { revokedAt: null },
      include: { user: { include: { role: true } } },
    });

    // Find the stored token whose hash matches the presented refresh token.
    let matchedToken: (typeof storedTokens)[number] | null = null;
    for (const stored of storedTokens) {
      if (await argon2.verify(stored.tokenHash, refreshToken)) {
        matchedToken = stored;
        break;
      }
    }

    if (!matchedToken) {
      throw new UnauthorizedException({
        message: 'Token de reîmprospătare invalid.',
        errorCode: ErrorCode.AUTH_TOKEN_INVALID,
      });
    }

    if (matchedToken.expiresAt < new Date()) {
      await this.prisma.refreshToken.update({
        where: { id: matchedToken.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException({
        message: 'Token de reîmprospătare expirat.',
        errorCode: ErrorCode.AUTH_TOKEN_EXPIRED,
      });
    }

    if (matchedToken.user.status === AccountStatus.DISABLED) {
      await this.prisma.refreshToken.update({
        where: { id: matchedToken.id },
        data: { revokedAt: new Date() },
      });
      throw new ForbiddenException({
        message: 'Contul este dezactivat.',
        errorCode: ErrorCode.AUTH_FORBIDDEN,
      });
    }

    // Rotation: revoke the old token before issuing the new pair.
    await this.prisma.refreshToken.update({
      where: { id: matchedToken.id },
      data: { revokedAt: new Date() },
    });

    const roleSlug = matchedToken.user.role?.slug ?? '';
    const tokens = await this.generateTokens(
      matchedToken.user.id,
      matchedToken.user.email,
      roleSlug,
    );

    this.logger.log(`Tokens refreshed for user ${matchedToken.user.email}`);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  // ---------------------------------------------------------------------------
  // Logout
  // ---------------------------------------------------------------------------

  async logout(userId: string, refreshToken: string) {
    const storedTokens = await this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null },
    });

    for (const stored of storedTokens) {
      if (await argon2.verify(stored.tokenHash, refreshToken)) {
        await this.prisma.refreshToken.update({
          where: { id: stored.id },
          data: { revokedAt: new Date() },
        });
        this.logger.log(`Refresh token revoked for user ${userId}`);
        return;
      }
    }

    // Idempotent logout — unknown token succeeds silently.
    this.logger.warn(`Logout called with unknown refresh token for user ${userId}`);
  }

  // ---------------------------------------------------------------------------
  // Validate user (used by /auth/me)
  // ---------------------------------------------------------------------------

  async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: { permissions: { select: { action: true, subject: true } } },
        },
      },
    });

    if (!user || user.status === AccountStatus.DISABLED) {
      return null;
    }

    return this.toAuthUser(user);
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private toAuthUser(user: any) {
    return {
      id: user.id,
      email: user.email,
      status: user.status,
      role: user.role ? { slug: user.role.slug, name: user.role.name } : null,
      permissions: (user.role?.permissions ?? []).map((p: { action: string; subject: string }) => ({
        action: p.action,
        subject: p.subject,
      })),
    };
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const accessToken = this.jwtService.sign({ sub: userId, email, role });

    const refreshToken = uuidv4();
    const refreshTokenHash = await argon2.hash(refreshToken);

    const refreshExpiry = this.configService.get<string>('JWT_REFRESH_EXPIRY', '7d');
    const expiresAt = this.calculateExpiry(refreshExpiry);

    await this.prisma.refreshToken.create({
      data: { userId, tokenHash: refreshTokenHash, expiresAt },
    });

    return { accessToken, refreshToken };
  }

  private calculateExpiry(duration: string): Date {
    const now = new Date();
    const match = duration.match(/^(\d+)([smhd])$/);

    if (!match) {
      // Default to 7 days if format is unrecognized.
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    }

    const value = parseInt(match[1]!, 10); // eslint-disable-line @typescript-eslint/no-non-null-assertion
    const unit = match[2]!; // eslint-disable-line @typescript-eslint/no-non-null-assertion

    switch (unit) {
      case 's':
        return new Date(now.getTime() + value * 1000);
      case 'm':
        return new Date(now.getTime() + value * 60 * 1000);
      case 'h':
        return new Date(now.getTime() + value * 60 * 60 * 1000);
      case 'd':
        return new Date(now.getTime() + value * 24 * 60 * 60 * 1000);
      default:
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    }
  }
}
