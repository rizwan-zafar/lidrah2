import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import { hasLiveCode, needsVerification, sendCode } from '@/lib/verify';

export async function POST(req) {
  const { email, password } = await req.json();
  const user = await prisma.user.findUnique({ where: { email: String(email || '').toLowerCase() } });
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash)))
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  if (user.blockedAt) return NextResponse.json({ error: 'This account has been blocked. Please contact hello@lidrah.com.' }, { status: 403 });
  await createSession(user);
  const verify = needsVerification(user);
  // send a code unless the last one can still be used
  if (verify && !(await hasLiveCode(user.id))) await sendCode(user, { background: true });
  return NextResponse.json({ ok: true, role: user.role, name: user.name, verify });
}
