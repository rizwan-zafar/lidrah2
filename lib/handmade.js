// "Hand Made" is the category that sets Lidrah apart, so the shop shows it more prominently than the rest.
// It appears once a category with this name exists (Admin > Categories) and is open to the visitor's country.
export const HANDMADE_SLUG = 'hand-made';
export const HANDMADE_LABEL = 'Hand Made';
export const HANDMADE_LINK = `/collections/${HANDMADE_SLUG}`;
export const HANDMADE_TEXT = 'Crafted by hand with care. This is what makes Lidrah different.';

export const isHandmade = (product) => product?.category?.slug === HANDMADE_SLUG;
