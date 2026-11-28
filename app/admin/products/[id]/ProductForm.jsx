'use client';
import { useState, useTransition } from 'react';
import { saveProduct } from '../../actions';

const MAX_UPLOAD_MB = 20;

// Submits without clearing the fields, so nothing is lost when the server reports a problem
export default function ProductForm({ children }) {
  const [error, setError] = useState('');
  const [busy, start] = useTransition();

  const submit = (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const bytes = [...data.values()].reduce((sum, v) => sum + (v instanceof File ? v.size : 0), 0);
    if (bytes > MAX_UPLOAD_MB * 1024 * 1024) return setError(`Photos are larger than ${MAX_UPLOAD_MB} MB in total. Use smaller files, or add some colours after saving.`);
    setError('');
    start(async () => {
      const result = await saveProduct(data);
      if (result?.error) setError(result.error);
    });
  };

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      {children}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
    </form>
  );
}
