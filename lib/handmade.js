// "Hand Made" is what sets Lidrah apart, so the shop shows it more prominently than the rest.
// A product is hand made when its "Hand Made" box is ticked (or it is filed under a category of that name),
// so it can stay in its normal category, such as Loafers, at the same time.
export const HANDMADE_SLUG = 'hand-made';
export const HANDMADE_LABEL = 'Hand Made';
export const HANDMADE_LINK = `/collections/${HANDMADE_SLUG}`;
export const HANDMADE_TEXT = 'Crafted by hand with care. This is what makes Lidrah different.';

export const isHandmade = (product) => !!product?.isHandmade || product?.category?.slug === HANDMADE_SLUG;
// the same rule for database queries
export const handmadeWhere = { OR: [{ isHandmade: true }, { category: { is: { slug: HANDMADE_SLUG } } }] };
