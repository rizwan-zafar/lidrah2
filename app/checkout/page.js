import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import CheckoutForm from './CheckoutForm';

export const metadata = { title: 'Checkout' };

export default async function Checkout() {
  const user = await getUser();
  if (!user) redirect('/account/login?next=/checkout');
  return <CheckoutForm user={{ name: user.name, email: user.email, phone: user.phone }} />;
}
