// Sorting, filtering and filter options shared by the collection and search pages.
import { isHome } from './availability';
import { discountPct } from './utils';
import { ONE_SIZE, sizeLabel } from './sizes';

export const GENDER_LABEL = { MEN: 'Men', WOMEN: 'Women', KIDS: 'Kids', UNISEX: 'Unisex' };

const SORTS = {
  featured: [{ isFeatured: 'desc' }, { isBestSeller: 'desc' }, { id: 'desc' }],
  best: [{ isBestSeller: 'desc' }, { id: 'desc' }],
  az: [{ name: 'asc' }],
  za: [{ name: 'desc' }],
  'price-asc': [{ price: 'asc' }],
  'price-desc': [{ price: 'desc' }],
  oldest: [{ id: 'asc' }],
  newest: [{ id: 'desc' }],
};

export const sortOrder = (sort, country) => {
  if (!isHome(country) && sort?.startsWith('price')) return [{ priceUsdCents: sort === 'price-asc' ? 'asc' : 'desc' }];
  return SORTS[sort] || SORTS.featured;
};

// price filters are typed in rupees or dollars; dollar prices are stored in cents
export const priceUnit = (country) => (isHome(country) ? 'Rs.' : 'US$');

// `products` must already be localized to the visitor's market
export function filterProducts(products, sp, country) {
  const list = (k) => (sp[k] ? sp[k].split(',') : []);
  const [genders, sizes, colors, types] = ['gender', 'size', 'color', 'type'].map(list);
  const unit = isHome(country) ? 1 : 100;
  const min = parseFloat(sp.min) * unit, max = parseFloat(sp.max) * unit, discount = parseInt(sp.discount);

  return products.filter((p) =>
    (!genders.length || genders.includes(p.gender) || p.gender === 'UNISEX') &&
    (!sizes.length || (p.hasSizes !== false && p.variants.some((v) => v.stock > 0 && sizes.includes(v.size)))) &&
    (!colors.length || colors.includes(p.color)) &&
    (!types.length || types.includes(p.category?.slug)) &&
    (sp.sale !== '1' || discountPct(p) > 0) &&
    (sp.new !== '1' || p.isNew) &&
    (isNaN(discount) || discountPct(p) >= discount) &&
    (isNaN(min) || p.price >= min) &&
    (isNaN(max) || p.price <= max)
  );
}

// counts how many products carry each value
const tally = (products, values) => {
  const map = new Map();
  products.forEach((p) => new Set(values(p).filter(Boolean)).forEach((v) => map.set(v, (map.get(v) || 0) + 1)));
  return [...map].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
};

export function buildFacets(products) {
  const categoryNames = new Map(products.filter((p) => p.category).map((p) => [p.category.slug, p.category.name]));
  return [
    { key: 'type', title: 'Category', options: tally(products, (p) => [p.category?.slug]).map(([v, count]) => ({ value: v, label: categoryNames.get(v), count })) },
    { key: 'gender', title: 'Gender', options: tally(products, (p) => [p.gender]).filter(([v]) => v !== 'UNISEX').map(([v, count]) => ({ value: v, label: GENDER_LABEL[v], count })) },
    { key: 'size', title: 'Size', options: tally(products.filter((p) => p.hasSizes !== false), (p) => p.variants.map((v) => v.size).filter((s) => s !== ONE_SIZE)).map(([v]) => ({ value: v, label: sizeLabel(v) })) },
    { key: 'color', title: 'Colour', options: tally(products, (p) => [p.color]).map(([v, count]) => ({ value: v, label: v, count })) },
  ];
}
