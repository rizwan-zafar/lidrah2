import { changePassword, updateProfile } from './actions';

const SAVED = { profile: 'Your profile was saved.', password: 'Your password was changed.' };

export default function ProfileCard({ user, error, saved }) {
  const details = [
    ['Name', user.name],
    ['Email', user.email],
    ['Phone', user.phone || 'Not added yet'],
    ['Address', [user.address, user.address2].filter(Boolean).join(', ') || 'Not added yet'],
    ['City', user.city || 'Not added yet'],
    ['State / ZIP', [user.state, user.postalCode].filter(Boolean).join(' ') || 'Not added'],
    ['Country', user.country || 'Not added yet'],
    ['Member since', user.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })],
  ];
  return (
    <section aria-labelledby="profile-title" className="mt-8">
      <h2 id="profile-title" className="mb-4 text-2xl">My profile</h2>
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {SAVED[saved] && !error && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{SAVED[saved]}</p>}
      <dl className="grid gap-4 border p-4 text-sm sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs uppercase tracking-widest text-neutral-500">{label}</dt>
            <dd className="mt-1 break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <details className="mt-3 border p-4">
        <summary className="cursor-pointer text-sm font-semibold">Edit profile</summary>
        {/* the key refreshes the fields after a save */}
        <form key={[user.name, user.phone, user.address, user.address2, user.city, user.state, user.postalCode, user.country].join('|')} action={updateProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="name">Name</label><input id="name" required maxLength={100} name="name" autoComplete="name" defaultValue={user.name} className="input" /></div>
          <div><label className="label" htmlFor="phone">Phone</label><input id="phone" type="tel" maxLength={30} name="phone" autoComplete="tel" defaultValue={user.phone || ''} className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="address">Address</label><input id="address" maxLength={500} name="address" autoComplete="street-address" defaultValue={user.address || ''} className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="address2">Apartment, suite, unit</label><input id="address2" maxLength={120} name="address2" autoComplete="address-line2" defaultValue={user.address2 || ''} className="input" /></div>
          <div><label className="label" htmlFor="state">State / Province</label><input id="state" maxLength={60} name="state" autoComplete="address-level1" defaultValue={user.state || ''} className="input" /></div>
          <div><label className="label" htmlFor="postalCode">ZIP / Postal code</label><input id="postalCode" maxLength={20} name="postalCode" autoComplete="postal-code" defaultValue={user.postalCode || ''} className="input" /></div>
          <div><label className="label" htmlFor="city">City</label><input id="city" maxLength={100} name="city" autoComplete="address-level2" defaultValue={user.city || ''} className="input" /></div>
          <div><label className="label" htmlFor="country">Country</label><input id="country" maxLength={60} name="country" autoComplete="country-name" defaultValue={user.country || ''} className="input" /></div>
          <div className="sm:col-span-2"><button className="btn">Save profile</button></div>
        </form>
      </details>

      <details className="mt-3 border p-4">
        <summary className="cursor-pointer text-sm font-semibold">Change password</summary>
        <form action={changePassword} className="mt-4 grid max-w-sm gap-4">
          <div><label className="label" htmlFor="current">Current password</label><input id="current" required type="password" name="current" autoComplete="current-password" className="input" /></div>
          <div><label className="label" htmlFor="password">New password</label><input id="password" required minLength={6} type="password" name="password" autoComplete="new-password" className="input" /></div>
          <div><label className="label" htmlFor="confirm">New password again</label><input id="confirm" required minLength={6} type="password" name="confirm" autoComplete="new-password" className="input" /></div>
          <div><button className="btn">Change password</button></div>
        </form>
      </details>
    </section>
  );
}
