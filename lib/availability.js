// Single source of truth for the two markets. Pure functions, safe to import anywhere.
//
//   Pakistan   : visitors in Pakistan, prices in rupees      (inPakistan, price)
//   Worldwide  : every other country, prices in US dollars   (isWorldwide, priceUsdCents)
//
// A product is visible only when it AND its category are ticked for the market, and it has a price there.

export const HOME_COUNTRY = 'PK';
export const UNKNOWN_COUNTRY = 'XX';

export const isHome = (country) => country === HOME_COUNTRY;
export const currencyFor = (country) => (isHome(country) ? 'PKR' : 'USD');

export const isAllowed = (row, country) => (isHome(country) ? row.inPakistan === true : row.isWorldwide === true);
const priceFor = (product, country) => (isHome(country) ? product.price : product.priceUsdCents);

export function isProductAvailable(product, country) {
  // fail closed if a caller forgot to load the category
  if (product.categoryId && !product.category) return false;
  return isAllowed(product, country) && priceFor(product, country) > 0 && (!product.category || isAllowed(product.category, country));
}

// Replaces price and comparePrice with the visitor's market values (rupees, or US cents).
export function localize(product, country) {
  const { priceUsdCents, comparePriceUsdCents, ...rest } = product;
  return {
    ...rest,
    currency: currencyFor(country),
    price: isHome(country) ? product.price : priceUsdCents,
    comparePrice: isHome(country) ? product.comparePrice : comparePriceUsdCents,
  };
}

/* Prisma filters */
export const categoryWhere = (country) => (isHome(country) ? { inPakistan: true } : { isWorldwide: true });

export const productWhere = (country) => ({
  ...categoryWhere(country),
  ...(isHome(country) ? { price: { gt: 0 } } : { priceUsdCents: { gt: 0 } }),
  OR: [{ categoryId: null }, { category: { is: categoryWhere(country) } }],
});

// Combines page filters with the market rule without their OR clauses overwriting each other.
export const availableProducts = (country, ...filters) => ({ AND: [{ isActive: true }, ...filters, productWhere(country)] });

export const marketLabel = (row) => [row.inPakistan && 'Pakistan', row.isWorldwide && 'Worldwide'].filter(Boolean).join(' + ') || 'Nowhere';
