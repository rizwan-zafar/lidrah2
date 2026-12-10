import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import ColourPanel from './ColourPanel';
import ColourRows from './ColourRows';
import ProductForm from './ProductForm';
import PhotoGuide from './PhotoGuide';
import PhotoPicker from './PhotoPicker';
import ReviewPanel from './ReviewPanel';
import { productReviews } from '@/lib/reviews';
import { imgs } from '@/lib/utils';
import { ProductMarkets } from '@/components/MarketFields';
import { marketLabel } from '@/lib/availability';
import { ONE_SIZE } from '@/lib/sizes';
import ProductSizesFields from './ProductSizesFields';

export default async function ProductPage(props) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const isNew = params.id === 'new';
  const [p, categories, collections] = await Promise.all([
    isNew ? null : prisma.product.findUnique({ where: { id: parseInt(params.id) }, include: { variants: true, collections: true } }),
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    prisma.collection.findMany({ orderBy: { name: 'asc' } }),
  ]);
  if (!isNew && !p) notFound();
  const colours = isNew ? [] : await prisma.product.findMany({ where: { name: p.name, gender: p.gender }, include: { variants: true }, orderBy: { id: 'asc' } });
  const reviews = isNew ? null : await productReviews(p, { includeHidden: true });
  const selCols = new Set((p?.collections || []).map((c) => c.id));
  const sizes = (p?.variants || []).map((v) => `${v.size}:${v.stock}`).join('\n');
  const stock = p?.hasSizes === false ? (p.variants.find((v) => v.size === ONE_SIZE)?.stock ?? p.variants[0]?.stock ?? 0) : 0;

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl">{isNew ? 'Add product' : `Edit: ${p.name}${p.color ? ` (${p.color})` : ''}`}</h1>
      {searchParams?.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{searchParams.error}</p>}
      {searchParams?.saved && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{searchParams.saved === 'colour' ? 'Colour added.' : searchParams.saved === 'colour-deleted' ? 'Colour deleted.' : 'Product saved. You can add more colours below.'}</p>}
      {isNew ? <p className="mt-2 text-sm text-neutral-500">To sell this product in several colours, use “More colours” near the bottom of this page.</p> : <ColourPanel key={`colours-${p.id}`} product={p} colours={colours} />}
      {/* where the colour "Edit" buttons lead */}
      <div id="details" className="scroll-mt-6" />
      <ProductForm key={`form-${p?.id || 'new'}`}>
        {!isNew && <input type="hidden" name="id" value={p.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Name</label><input required name="name" defaultValue={p?.name} className="input" /></div>
          <div><label className="label">SKU</label><input required name="sku" defaultValue={p?.sku} className="input" /></div>
          <div>
            <label className="label">Gender</label>
            <select name="gender" defaultValue={p?.gender || 'UNISEX'} className="input">
              {['MEN', 'WOMEN', 'KIDS', 'UNISEX'].map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select name="categoryId" defaultValue={p?.categoryId ?? ''} className="input">
              <option value="">— none —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.inPakistan && c.isWorldwide ? '' : ` (${marketLabel(c)} only)`}</option>)}
            </select>
          </div>
          <div><label className="label">Colour</label><input name="color" defaultValue={p?.color || ''} className="input" /></div>
        </div>
        <ProductMarkets product={p} />
        <div><label className="label">Description</label><textarea name="description" rows={4} defaultValue={p?.description || ''} className="input" /></div>
        <PhotoGuide />
        <div>
          <label className="label">Product images (square, 1600 × 1600 px)</label>
          <PhotoPicker showUrlField existing={p ? imgs(p).filter((u) => u !== '/placeholder.svg') : []} />
        </div>
        <ProductSizesFields hasSizes={p?.hasSizes ?? true} sizes={sizes} stock={stock} />
        <div>
          <label className="label">Collections</label>
          <div className="flex flex-wrap gap-4 text-sm">
            {collections.map((c) => (
              <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="collections" value={c.id} defaultChecked={selCols.has(c.id)} />{c.name}</label>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-3 rounded-2xl border border-brand-sand bg-brand-soft p-4 text-sm">
          <input type="checkbox" name="isHandmade" defaultChecked={p?.isHandmade} className="mt-1" />
          <span><b>✦ Hand Made</b><span className="block text-neutral-600">Adds the Hand Made badge and lists it on the Hand Made page. It also stays in the category chosen above.</span></span>
        </label>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="isActive" defaultChecked={p ? p.isActive : true} /> Active</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="isNew" defaultChecked={p?.isNew} /> New arrival</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="isBestSeller" defaultChecked={p?.isBestSeller} /> Best seller</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="isFeatured" defaultChecked={p?.isFeatured} /> Featured</label>
        </div>
        {isNew && <ColourRows />}
        {colours.length > 1 && (
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="applyToColours" /> Also apply prices, availability, description, category, collections and Hand Made to all {colours.length} colours</label>
        )}
      </ProductForm>
      {reviews && <ReviewPanel productId={p.id} data={reviews} error={searchParams?.reviewError} done={['added', 'deleted', 'shown', 'hidden'].includes(searchParams?.review) ? searchParams.review : ''} />}
    </div>
  );
}
