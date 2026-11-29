'use client';
// A submit button that asks "are you sure?" first.
export default function ConfirmButton({ message, children, className = 'text-red-600 underline' }) {
  return (
    <button className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
