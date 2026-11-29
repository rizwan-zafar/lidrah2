// Email verification with a one-time code (OTP) sent to the customer.
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { after } from 'next/server';
import { prisma } from './prisma';
import { authSecret } from './secret';
import { mailEnabled } from './mail';
import { sendCodeEmail } from './emails';

export const CODE_MINUTES = 10;
export const RESEND_SECONDS = 120; // wait after every code before another can be sent
const MAX_ATTEMPTS = 5; // wrong guesses allowed per code

// only a keyed fingerprint of the code is stored, tied to the account and address it was sent to
const fingerprint = (user, code) => createHmac('sha256', authSecret()).update(`otp:${user.id}:${user.email}:${code}`).digest('hex');

// Without a working mailbox nobody could receive a code, so nothing is blocked then.
export const needsVerification = (user) => mailEnabled() && user.role !== 'ADMIN' && !user.emailVerifiedAt;

// Emails a new code, replacing the previous one. Returns 'sent', 'wait' or 'failed'.
// background: save the code now but let the email go after the response, so nobody waits for the mail server.
export async function sendCode(user, { background = false } = {}) {
  const now = Date.now();
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  // checking the waiting time and saving happen in one step, so repeated clicks send one email
  const { count } = await prisma.user.updateMany({
    where: { id: user.id, OR: [{ verifyCodeSentAt: null }, { verifyCodeSentAt: { lt: new Date(now - RESEND_SECONDS * 1000) } }] },
    data: { verifyCodeHash: fingerprint(user, code), verifyCodeExpiresAt: new Date(now + CODE_MINUTES * 60 * 1000), verifyCodeSentAt: new Date(now), verifyAttempts: 0 },
  });
  if (!count) return 'wait';
  const deliver = async () => {
    if (await sendCodeEmail(user, code, CODE_MINUTES)) return 'sent';
    await prisma.user.updateMany({ where: { id: user.id }, data: { verifyCodeSentAt: null } }); // allow another try at once
    return 'failed';
  };
  if (!background) return deliver();
  after(deliver);
  return 'sent';
}

// seconds until another code may be sent (0 = now)
export async function resendWait(userId) {
  const row = await prisma.user.findUnique({ where: { id: userId }, select: { verifyCodeSentAt: true } });
  const passed = Date.now() - (row?.verifyCodeSentAt?.getTime() || 0);
  return Math.max(0, Math.min(RESEND_SECONDS, Math.ceil((RESEND_SECONDS * 1000 - passed) / 1000)));
}

// true while a code that was sent can still be used
export async function hasLiveCode(userId) {
  const row = await prisma.user.findUnique({ where: { id: userId }, select: { verifyCodeSentAt: true, verifyCodeExpiresAt: true, verifyAttempts: true } });
  return !!row?.verifyCodeSentAt && row.verifyCodeExpiresAt > new Date() && row.verifyAttempts < MAX_ATTEMPTS;
}

// Returns 'ok', 'wrong', 'expired' or 'locked'.
export async function checkCode(user, code) {
  // the attempt is counted before comparing, so parallel guesses cannot get extra tries
  const { count } = await prisma.user.updateMany({
    where: { id: user.id, verifyCodeHash: { not: null }, verifyCodeExpiresAt: { gt: new Date() }, verifyAttempts: { lt: MAX_ATTEMPTS } },
    data: { verifyAttempts: { increment: 1 } },
  });
  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { verifyCodeHash: true, verifyAttempts: true, verifyCodeExpiresAt: true } });
  if (!count) return row?.verifyAttempts >= MAX_ATTEMPTS ? 'locked' : 'expired';
  const given = Buffer.from(fingerprint(user, code));
  const saved = Buffer.from(row.verifyCodeHash || '');
  if (given.length !== saved.length || !timingSafeEqual(given, saved)) return row.verifyAttempts >= MAX_ATTEMPTS ? 'locked' : 'wrong';
  await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date(), verifyCodeHash: null, verifyCodeExpiresAt: null, verifyAttempts: 0 } });
  return 'ok';
}
