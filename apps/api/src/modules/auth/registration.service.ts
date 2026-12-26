import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { AccountKind, PersonRole, Prisma } from '@prisma/client';
import { ErrorCode } from '@dobby-pet/shared-types';
import * as argon2 from 'argon2';

import { PrismaService } from '@/prisma/prisma.service';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto';

/** Role given to everyone who signs up on their own (see seed.ts). */
const SELF_SERVICE_ROLE_SLUG = 'member';

@Injectable()
export class RegistrationService {
  private readonly logger = new Logger(RegistrationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  /**
   * Creates User + Person + Account together and signs the person in. The email
   * is not verified, so an existing Person with the same email is never linked:
   * that would hand their records to whoever typed the address.
   */
  async register({ name, email, password }: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw this.emailTaken();

    const passwordHash = await argon2.hash(password);

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const role = await tx.role.findUnique({ where: { slug: SELF_SERVICE_ROLE_SLUG } });
        if (!role) {
          throw new Error(`Role "${SELF_SERVICE_ROLE_SLUG}" is missing. Run prisma:seed.`);
        }

        const created = await tx.user.create({
          data: { email, passwordHash, roleId: role.id },
          include: {
            role: { include: { permissions: { select: { action: true, subject: true } } } },
          },
        });
        const person = await tx.person.create({
          data: { userId: created.id, name, email, role: PersonRole.OWNER },
        });
        // The holder is also a member: GET /account/me lists people from members.
        await tx.account.create({
          data: {
            kind: AccountKind.OWNER,
            holderId: person.id,
            createdAt: new Date(),
            members: { create: { personId: person.id } },
          },
        });
        return created;
      });

      this.logger.log(`Registered user ${user.id}`);
      return await this.authService.createSession(user);
    } catch (error) {
      // Two sign-ups with the same email at once: the unique index decides.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw this.emailTaken();
      }
      throw error;
    }
  }

  private emailTaken() {
    return new ConflictException({
      message: 'Există deja un cont cu acest email.',
      errorCode: ErrorCode.CONFLICT,
    });
  }
}
