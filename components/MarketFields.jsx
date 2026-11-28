const dollars = (cents) => (cents ? (cents / 100).toFixed(2) : '');

function Box({ name, title, hint, checked, children }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4">
      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" name={name} defaultChecked={checked} /> {title}
      </label>
      <p className="mb-3 mt-1 text-xs text-neutral-500">{hint}</p>
      <div className="grid gap-3">{children}</div>
    </div>
  );
}

const Price = ({ name, label, value, step }) => (
  <div>
    <label className="label" htmlFor={name}>{label}</label>
    <input id={name} type="number" min="0" step={step} name={name} defaultValue={value} className="input" />
  </div>
);

// Product form: where it is sold, with a separate price for each market
export function ProductMarkets({ product }) {
  return (
    <fieldset>
      <legend className="label">Availability & prices (tick one or both)</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <Box name="inPakistan" title="Pakistan" hint="Shown to visitors in Pakistan, in rupees." checked={product ? product.inPakistan : true}>
          <Price name="price" label="Price (Rs.)" step="1" value={product?.price || ''} />
          <Price name="comparePrice" label="Compare-at price (Rs.)" step="1" value={product?.comparePrice ?? ''} />
        </Box>
        <Box name="isWorldwide" title="Worldwide" hint="Shown to every country outside Pakistan, in US dollars." checked={product ? product.isWorldwide : false}>
          <Price name="priceUsd" label="Price (US$)" step="0.01" value={dollars(product?.priceUsdCents)} />
          <Price name="comparePriceUsd" label="Compare-at price (US$)" step="0.01" value={dollars(product?.comparePriceUsdCents)} />
        </Box>
      </div>
    </fieldset>
  );
}

// Category rows: where the category is shown
export function MarketChecks({ row }) {
  return (
    <span className="flex items-center gap-3 whitespace-nowrap text-xs">
      <label className="flex items-center gap-1"><input type="checkbox" name="inPakistan" defaultChecked={row ? row.inPakistan : true} /> Pakistan</label>
      <label className="flex items-center gap-1"><input type="checkbox" name="isWorldwide" defaultChecked={row ? row.isWorldwide : true} /> Worldwide</label>
    </span>
  );
}
