import Link from 'next/link';

// Shown on the account page to a customer who has not confirmed their email yet.
export default function VerifyNotice({ email }) {
  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
      <p><b>Please confirm your email.</b> You can place orders once {email} is confirmed.</p>
      <Link href="/account/verify" className="btn mt-3 !py-2">Enter the code</Link>
    </div>
  );
}
