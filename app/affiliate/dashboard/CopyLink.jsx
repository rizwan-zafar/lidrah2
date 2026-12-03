'use client';
import { useState } from 'react';

export default function CopyLink({ path }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return <button type="button" className="btn-outline !px-5 !py-2" onClick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button>;
}
