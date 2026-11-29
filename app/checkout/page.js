import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { getCountry } from '@/lib/country';
import { isHome } from '@/lib/availability';
import { stripeEnabled } from '@/lib/payments';
import { needsVerification } from '@/lib/verify';
import CheckoutForm from './CheckoutForm';

export const metadata = { title: 'Checkout' };

export default async function Checkout(props) {
  const { cancelled } = await props.searchParams;
  const user = await getUser();
  if (!user) redirect('/account/login?next=/checkout');
  if (needsVerification(user)) redirect('/account/verify?next=/checkout');
  // Pakistan pays cash on delivery; everywhere else pays by card, or arranges it on WhatsApp until cards are set up
  const payment = isHome(await getCountry()) ? 'cod' : stripeEnabled() ? 'card' : 'whatsapp';
  return (
    <CheckoutForm
      user={{ name: user.name, email: user.email, phone: user.phone, address: user.address, city: user.city, country: user.country }}
      payment={payment}
      cancelled={typeof cancelled === 'string' && /^LD\d+$/.test(cancelled) ? cancelled : null}
    />
  );
}
