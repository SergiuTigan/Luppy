import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccountStatus, PasswordResetToken } from '@prisma/client';
import { ErrorCode } from '@dobby-pet/shared-types';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';

import { MailService } from '@/modules/mail';
import { PrismaService } from '@/prisma/prisma.service';
import { ResetStatusResponseDto, ResetTokenProblem } from './dto';

const HOUR_MS = 60 * 60 * 1000;
/** The email and the web page both say "one hour". */
const TOKEN_TTL_MS = HOUR_MS;
/** Reset emails one account can receive per hour, whoever asks for them. */
const MAX_EMAILS_PER_HOUR = 3;
/** Disabled accounts stay disabled; invited ones go through their invitation. */
const RESETTABLE_STATUSES: AccountStatus[] = [AccountStatus.ACTIVE, AccountStatus.LOCKED];

const PROBLEM_MESSAGES: Record<ResetTokenProblem, string> = {
  invalid: 'Linkul de resetare nu este valid.',
  expired: 'Linkul de resetare a expirat. Cere unul nou.',
  used: 'Linkul de resetare a fost deja folosit. Cere unul nou.',
};

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  /** Runs detached from the request, so it never rejects; failures are only logged. */
  async requestReset(email: string): Promise<void> {
    try {
      const user = await this.prisma.user.findUnique({ where: { email } });
      if (!user || !RESETTABLE_STATUSES.includes(user.status)) return;

      const recent = await this.prisma.passwordResetToken.count({
        where: { userId: user.id, createdAt: { gt: new Date(Date.now() - HOUR_MS) } },
      });
      if (recent >= MAX_EMAILS_PER_HOUR) {
        this.logger.warn(`Reset email limit reached for user ${user.id}`);
        return;
      }

      // Earlier unexpired links stay valid, so asking again (or someone else
      // asking) doesn't break an email the owner is about to open.
      const token = randomBytes(32).toString('base64url');
      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        },
      });

      // The token goes in the fragment, which browsers never send to a server.
      const baseUrl = this.config
        .get<string>('FRONTEND_URL', 'http://localhost:3000')
        .replace(/\/+$/, '');
      await this.mail.sendPasswordReset(user.email, `${baseUrl}/reset-password#token=${token}`);
    } catch (error) {
      this.logger.error(
        'Password reset request failed',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async getStatus(token: string): Promise<ResetStatusResponseDto> {
    const problem = this.findProblem(await this.findToken(token));
    return problem ? { valid: false, reason: problem } : { valid: true };
  }

  /** Sets the password, unlocks the account and ends every session. */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const stored = await this.findToken(token);
    const problem = this.findProblem(stored);
    if (!stored || problem) throw this.tokenError(problem ?? 'invalid');

    const passwordHash = await argon2.hash(newPassword);

    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      // Conditional update: of two simultaneous requests only one claims the token.
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: stored.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) throw this.tokenError('used');

      const updated = await tx.user.updateMany({
        where: { id: stored.userId, status: { in: RESETTABLE_STATUSES } },
        data: {
          passwordHash,
          status: AccountStatus.ACTIVE,
          failedLoginAttempts: 0,
          lockedAt: null,
        },
      });
      if (updated.count !== 1) throw this.tokenError('invalid');

      await tx.passwordResetToken.updateMany({
        where: { userId: stored.userId, usedAt: null },
        data: { usedAt: now },
      });
      await tx.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    this.logger.log(`Password reset for user ${stored.userId}`);
  }

  private findToken(token: string) {
    return this.prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  }

  private findProblem(stored: PasswordResetToken | null): ResetTokenProblem | null {
    if (!stored) return 'invalid';
    if (stored.usedAt) return 'used';
    if (stored.expiresAt <= new Date()) return 'expired';
    return null;
  }

  private tokenError(problem: ResetTokenProblem) {
    return new BadRequestException({
      message: PROBLEM_MESSAGES[problem],
      errorCode:
        problem === 'expired' ? ErrorCode.AUTH_TOKEN_EXPIRED : ErrorCode.AUTH_TOKEN_INVALID,
    });
  }
}
