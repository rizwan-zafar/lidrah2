import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { readParams } from '@/lib/filters';
import { safePath } from '@/lib/redirect';
import { CODE_MINUTES, needsVerification, resendWait } from '@/lib/verify';
import ResendButton from './ResendButton';
import { resendCode, verifyCode } from '../actions';

export const metadata = { title: 'Confirm your email', robots: { index: false } };

const ERRORS = {
  wrong: 'That code is not correct. Please check and try again.',
  expired: 'This code has expired. Press “Resend code” for a new one.',
  locked: 'Too many wrong attempts. Press “Resend code” for a new one.',
  format: 'Enter the 6 digits from the email.',
  failed: 'We could not send the email just now. Please try again.',
};
const NOTES = {
  sent: 'A new code has been sent. Earlier codes no longer work.',
  wait: 'A code was sent a moment ago. You can ask for another when the timer ends.',
};

export default async function VerifyEmail(props) {
  const sp = readParams(await props.searchParams);
  const next = safePath(sp.next);
  const user = await requireUser();
  if (!needsVerification(user)) redirect(next);
  const wait = await resendWait(user.id);

  return (
    <div className="container-x max-w-md py-16">
      <h1 className="text-4xl">Confirm your email</h1>
      <p className="mt-4 text-sm leading-6">
        Enter the 6-digit code we emailed to <b className="break-all">{user.email}</b>. It works for {CODE_MINUTES} minutes. Please also check your spam folder.
      </p>
      {ERRORS[sp.result] && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{ERRORS[sp.result]}</p>}
      {NOTES[sp.result] && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{NOTES[sp.result]}</p>}

      <form action={verifyCode} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="code">Verification code</label>
          <input id="code" name="code" required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} placeholder="123456" className="input text-center !text-2xl tracking-[.4em]" />
        </div>
        <button className="btn w-full">Verify email</button>
      </form>

      <form action={resendCode} className="mt-4">
        <input type="hidden" name="next" value={next} />
        <ResendButton key={`${wait}-${sp.result}`} wait={wait} />
      </form>
      <p className="mt-6 text-sm text-neutral-500">
        You can <Link href="/collections/all" className="underline">keep browsing</Link>, but orders need a confirmed email.
      </p>
    </div>
  );
}
