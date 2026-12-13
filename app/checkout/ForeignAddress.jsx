'use client';
// The delivery address for orders outside Pakistan, laid out the way US forms are.
import { US_STATES, isUS } from '@/lib/address';

export default function ForeignAddress({ f, set, countries }) {
  const us = isUS(f.country);
  const optional = <span className="whitespace-nowrap">(if any)</span>;
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 text-xl font-semibold">Shipping address</legend>
      <div>
        <label className="label" htmlFor="country">Country / Region *</label>
        <select id="country" required autoComplete="country-name" className="input" value={f.country} onChange={set('country')}>
          <option value="">Choose your country</option>
          {countries.map(([code, name]) => <option key={code} value={name}>{name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="address">Street address *</label>
        <input id="address" required maxLength={500} autoComplete="address-line1" placeholder="House number and street name" className="input" value={f.address} onChange={set('address')} />
      </div>
      <div>
        <label className="label" htmlFor="address2">Apartment, suite, unit (optional)</label>
        <input id="address2" maxLength={120} autoComplete="address-line2" placeholder="Apt 4B" className="input" value={f.address2} onChange={set('address2')} />
      </div>
      <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1.7fr)_minmax(0,1.45fr)]">
        <div className="min-w-0">
          <label className="label" htmlFor="city">City *</label>
          <input id="city" required maxLength={100} autoComplete="address-level2" className="input" value={f.city} onChange={set('city')} />
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="state">{us ? 'State *' : <>State / Province {optional}</>}</label>
          {us ? (
            <select id="state" required autoComplete="address-level1" className="input" value={f.state} onChange={set('state')}>
              <option value="">Select state</option>
              {US_STATES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          ) : (
            <input id="state" maxLength={60} autoComplete="address-level1" className="input" value={f.state} onChange={set('state')} />
          )}
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="postalCode">{us ? 'ZIP code *' : <>Postal code {optional}</>}</label>
          <input
            id="postalCode" required={us} maxLength={20} autoComplete="postal-code" inputMode={us ? 'numeric' : 'text'}
            pattern={us ? '\\d{5}(-\\d{4})?' : undefined} title={us ? '5 digits, or ZIP+4 like 12345-6789' : undefined}
            placeholder={us ? '12345' : ''} className="input" value={f.postalCode} onChange={set('postalCode')}
          />
        </div>
      </div>
    </fieldset>
  );
}
