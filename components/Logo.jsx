import Link from 'next/link';
import { SITE } from '@/lib/utils';

export default function Logo() {
  return (
    <Link href="/" className="logo">
      <img src="/brand/logo.png" alt={SITE} width="1081" height="772" />
    </Link>
  );
}
