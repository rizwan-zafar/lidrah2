import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import { isEmail } from '@/lib/utils';
import { sendCode } from '@/lib/verify';
import { mailEnabled } from '@/lib/mail';

export async function POST(req) {
  const { name, email, phone, password } = await req.json();
  if (!name || !email || !password || password.length < 6)
    return NextResponse.json({ error: 'Name, email and a password of 6+ characters are required' }, { status: 400 });
  if (!isEmail(email)) return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (exists) return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
  const user = await prisma.user.create({
    data: { name, email: email.toLowerCase(), phone: phone || null, passwordHash: await bcrypt.hash(password, 10) },
  });
  await createSession(user);
  // the email goes after the response; the verification page can send it again if it does not arrive
  const verify = mailEnabled();
  if (verify) await sendCode(user, { background: true });
  return NextResponse.json({ ok: true, verify });
}
