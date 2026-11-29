'use client';
// The confirmation shown after signing in or creating an account.
// It appears only once the account is ready: not while a verification code is still awaited.
// Signing in reloads the page, so the note travels in sessionStorage. Confirming the code happens
// on the server, which leaves the note in a short-lived cookie instead.
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { CloseIcon } from './Icons';
import { WELCOME_KEY as KEY } from '@/lib/welcome';

const SHOW_MS = 6000;
const LEAVE_MS = 450;

export function saveWelcome({ type, name }) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ type, name }));
  } catch {}
}

// reads the waiting note, if any, and removes it so it shows only once
function takeWelcome() {
  try {
    let saved = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const cookie = document.cookie.split('; ').find((c) => c.startsWith(`${KEY}=`));
    if (cookie) {
      document.cookie = `${KEY}=; Max-Age=0; path=/`;
      saved = decodeURIComponent(cookie.slice(KEY.length + 1));
    }
    return JSON.parse(saved || 'null');
  } catch {
    return null;
  }
}

const wording = ({ type, name }) => {
  const first = String(name || '').trim().split(/\s+/)[0];
  const hello = first ? `, ${first}` : '';
  if (type === 'register') return { eyebrow: 'Account created', title: `Welcome to Lidrah${hello}`, text: 'Your account is ready. Enjoy the collection.' };
  return { eyebrow: 'Signed in', title: `Welcome back${hello}`, text: 'It is lovely to see you again.' };
};

export default function WelcomeToast() {
  const [toast, setToast] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [held, setHeld] = useState(false); // paused while pointed at or focused
  const left = useRef(SHOW_MS);
  const path = usePathname();

  // checked on every page, because confirming the code moves on without a full reload
  useEffect(() => {
    const saved = takeWelcome();
    if (!saved) return;
    left.current = SHOW_MS;
    setLeaving(false);
    setHeld(false);
    setToast(saved);
  }, [path]);

  useEffect(() => {
    if (!toast || held || leaving) return;
    const started = Date.now();
    const timer = setTimeout(() => setLeaving(true), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(800, left.current - (Date.now() - started));
    };
  }, [toast, held, leaving]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setToast(null), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  const words = toast && wording(toast);
  return (
    // the live region is always present, so screen readers announce the message when it appears
    <div className="toast-zone" role="status">
      {words && (
        <div
          className={`toast ${leaving ? 'leaving' : ''} ${held ? 'held' : ''}`}
          onMouseEnter={() => setHeld(true)}
          onMouseLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <div className="toast-seal" aria-hidden="true">
            <svg viewBox="0 0 52 52">
              <circle className="toast-ring" cx="26" cy="26" r="23" />
              <path className="toast-tick" d="M15.5 27.2l7.2 7.1 14-15.4" />
            </svg>
            {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ '--i': i }} />)}
          </div>
          <div className="min-w-0">
            <p className="toast-eyebrow">{words.eyebrow}</p>
            <p className="toast-title">{words.title}</p>
            <p className="toast-text">{words.text}</p>
          </div>
          <button type="button" className="toast-close" onClick={() => setLeaving(true)} aria-label="Close message"><CloseIcon size={16} /></button>
          <span className="toast-bar" aria-hidden="true" style={{ animationDuration: `${SHOW_MS}ms` }} />
        </div>
      )}
    </div>
  );
}
