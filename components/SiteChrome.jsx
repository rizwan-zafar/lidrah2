'use client';
import { usePathname } from 'next/navigation';

// Hides storefront-only pieces (header, footer, announcement) inside the admin panel
export default function StoreOnly({ children }) {
  return usePathname().startsWith('/admin') ? null : children;
}
