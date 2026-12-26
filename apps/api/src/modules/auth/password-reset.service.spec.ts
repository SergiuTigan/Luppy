import 'reflect-metadata';

import type { ConfigService } from '@nestjs/config';
import { AccountStatus } from '@prisma/client';
import * as argon2 from 'argon2';

import type { MailService } from '@/modules/mail';
import type { PrismaService } from '@/prisma/prisma.service';
import { PasswordResetService } from './password-reset.service';

const EMAIL = 'ana@example.com';

function setup(status: AccountStatus = AccountStatus.ACTIVE) {
  const user = {
    id: 'user-1',
    email: EMAIL,
    status,
    passwordHash: 'old',
    failedLoginAttempts: 5,
    lockedAt: new Date() as Date | null,
  };
  type Token = {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    usedAt: Date | null;
  };
  const tokens: Token[] = [];
  const refreshRevoke = jest.fn();

  const prisma = {
    user: {
      findUnique: async ({ where }: { where: { email: string } }) =>
        where.email === user.email ? user : null,
      updateMany: async ({
        where,
        data,
      }: {
        where: { status: { in: AccountStatus[] } };
        data: Partial<typeof user>;
      }) => {
        if (!where.status.in.includes(user.status)) return { count: 0 };
        Object.assign(user, data);
        return { count: 1 };
      },
    },
    passwordResetToken: {
      count: async () => tokens.length,
      create: async ({ data }: { data: Omit<Token, 'id' | 'usedAt'> }) => {
        tokens.push({ id: `token-${tokens.length}`, usedAt: null, ...data });
      },
      // Copies, like a real query: a caller must not see later writes.
      findUnique: async ({ where }: { where: { tokenHash: string } }) => {
        const found = tokens.find((t) => t.tokenHash === where.tokenHash);
        return found ? { ...found } : null;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id?: string; userId?: string };
        data: { usedAt: Date };
      }) => {
        const hits = tokens.filter((t) => !t.usedAt && (!where.id || t.id === where.id));
        hits.forEach((t) => Object.assign(t, data));
        return { count: hits.length };
      },
    },
    refreshToken: { updateMany: refreshRevoke },
    $transaction: async (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  };
  const sendPasswordReset = jest.fn<Promise<void>, [string, string]>().mockResolvedValue();
  const service = new PasswordResetService(
    prisma as unknown as PrismaService,
    { sendPasswordReset } as unknown as MailService,
    // A real ConfigService would let FRONTEND_URL from a local .env win.
    { get: () => 'https://app.example.com/' } as unknown as ConfigService,
  );
  const requestToken = async () => {
    await service.requestReset(EMAIL);
    const link = sendPasswordReset.mock.calls.at(-1)?.[1] ?? '';
    return link.split('#token=')[1] ?? '';
  };
  return { service, user, tokens, refreshRevoke, sendPasswordReset, requestToken };
}

describe('PasswordResetService', () => {
  it('emails a link and stores only a hash of its token', async () => {
    const { sendPasswordReset, tokens, requestToken } = setup();
    const token = await requestToken();

    expect(sendPasswordReset).toHaveBeenCalledWith(
      EMAIL,
      `https://app.example.com/reset-password#token=${token}`,
    );
    expect(token).toHaveLength(43);
    expect(JSON.stringify(tokens)).not.toContain(token);
  });

  it.each([
    ['unknown email', AccountStatus.ACTIVE, 'nobody@example.com'],
    ['disabled account', AccountStatus.DISABLED, EMAIL],
  ])('sends nothing and does not fail for: %s', async (_case, status, email) => {
    const { service, sendPasswordReset } = setup(status);
    await expect(service.requestReset(email)).resolves.toBeUndefined();
    expect(sendPasswordReset).not.toHaveBeenCalled();
  });

  it('does not reject when sending fails', async () => {
    const { service, sendPasswordReset } = setup();
    sendPasswordReset.mockRejectedValue(new Error('SMTP down'));
    await expect(service.requestReset(EMAIL)).resolves.toBeUndefined();
  });

  it('sends at most three emails per hour to one account', async () => {
    const { service, sendPasswordReset } = setup();
    for (let i = 0; i < 5; i++) await service.requestReset(EMAIL);
    expect(sendPasswordReset).toHaveBeenCalledTimes(3);
  });

  it('changes the password, unlocks the account and revokes sessions', async () => {
    const { service, user, refreshRevoke, requestToken } = setup(AccountStatus.LOCKED);
    await service.resetPassword(await requestToken(), 'new-password');

    expect(await argon2.verify(user.passwordHash, 'new-password')).toBe(true);
    expect(user).toMatchObject({
      status: AccountStatus.ACTIVE,
      failedLoginAttempts: 0,
      lockedAt: null,
    });
    expect(refreshRevoke).toHaveBeenCalledTimes(1);
  });

  it('accepts a token once, and a reset also spends other open links', async () => {
    const { service, requestToken } = setup();
    const first = await requestToken();
    const second = await requestToken();
    await service.resetPassword(second, 'new-password');

    await expect(service.resetPassword(second, 'other-password')).rejects.toThrow('deja folosit');
    await expect(service.getStatus(first)).resolves.toEqual({ valid: false, reason: 'used' });
  });

  it('lets only one of two simultaneous resets through', async () => {
    const { service, requestToken } = setup();
    const token = await requestToken();
    const results = await Promise.allSettled([
      service.resetPassword(token, 'password-one'),
      service.resetPassword(token, 'password-two'),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('rejects expired and unknown tokens', async () => {
    const { service, tokens, requestToken } = setup();
    const token = await requestToken();
    tokens.forEach((t) => (t.expiresAt = new Date(Date.now() - 1)));

    await expect(service.getStatus(token)).resolves.toEqual({ valid: false, reason: 'expired' });
    await expect(service.resetPassword(token, 'new-password')).rejects.toThrow('expirat');
    await expect(service.resetPassword('nope', 'new-password')).rejects.toThrow('nu este valid');
  });

  it('does not re-enable an account disabled after the link was sent', async () => {
    const { service, user, requestToken } = setup();
    const token = await requestToken();
    user.status = AccountStatus.DISABLED;
    await expect(service.resetPassword(token, 'new-password')).rejects.toThrow('nu este valid');
    expect(user).toMatchObject({ status: AccountStatus.DISABLED, passwordHash: 'old' });
  });
});
