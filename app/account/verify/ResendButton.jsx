'use client';
// "Resend code" stays off until the waiting time after the last email is over, and counts it down.
import { useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';

export default function ResendButton({ wait }) {
  const [left, setLeft] = useState(wait);
  const { pending } = useFormStatus();

  useEffect(() => {
    // measured against the clock, so a tab left in the background stays correct
    const until = Date.now() + wait * 1000;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(seconds);
      if (!seconds) clearInterval(timer);
    };
    const timer = setInterval(tick, 500);
    tick();
    return () => clearInterval(timer);
  }, [wait]);

  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <button disabled={left > 0 || pending} className="btn-outline w-full disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-brand">
      {pending ? 'Sending…' : left > 0 ? `Resend code in ${time}` : 'Resend code'}
    </button>
  );
}
