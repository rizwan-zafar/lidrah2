import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { getCountry } from '@/lib/country';
import { isHome } from '@/lib/availability';
import { stripeEnabled } from '@/lib/payments';
import { needsVerification } from '@/lib/verify';
import { US_NAME, countryList, isUS } from '@/lib/address';
import CheckoutForm from './CheckoutForm';

export const metadata = { title: 'Checkout' };

export default async function Checkout(props) {
  const { cancelled } = await props.searchParams;
  const user = await getUser();
  // guests can check out without an account
  if (user && needsVerification(user)) redirect('/account/verify?next=/checkout');
  // Pakistan pays cash on delivery; everywhere else pays by card, or arranges it on WhatsApp until cards are set up
  const country = await getCountry();
  const payment = isHome(country) ? 'cod' : stripeEnabled() ? 'card' : 'whatsapp';
  const countries = isHome(country) ? [] : countryList().filter(([code]) => code !== 'PK');
  // the saved country if it is in the list, otherwise the one the visitor is browsing from
  const saved = !user ? undefined : isUS(user.country) ? US_NAME : countries.find(([, name]) => name.toLowerCase() === String(user.country || '').trim().toLowerCase())?.[1];
  const startCountry = saved || countries.find(([code]) => code === country)?.[1] || '';
  return (
    <CheckoutForm
      guest={!user}
      user={user ? { name: user.name, email: user.email, phone: user.phone, address: user.address, address2: user.address2, city: user.city, state: user.state, postalCode: user.postalCode, country: startCountry } : { country: startCountry }}
      countries={countries}
      payment={payment}
      cancelled={typeof cancelled === 'string' && /^LD\d+$/.test(cancelled) ? cancelled : null}
    />
  );
}
