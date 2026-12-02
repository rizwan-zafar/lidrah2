import { PHOTO } from '@/lib/photos';

// The size rules for product photos, shown on the product form.
export default function PhotoGuide() {
  return (
    <details open className="rounded-2xl border border-brand-sand bg-brand-soft p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Photo size guide: what to upload</summary>
      <div className="mt-4 grid gap-5 sm:grid-cols-[150px_1fr]">
        {/* a picture of the rule: a square, with the product kept inside the dashed line */}
        <div>
          <div className="relative mx-auto aspect-square w-[150px] border-2 border-brand bg-white" role="img" aria-label="A square photo with the product kept inside a margin">
            <div className="absolute inset-[11%] grid place-items-center border border-dashed border-brand-accent text-center text-[11px] leading-4 text-brand-accent">Keep the<br />product<br />in here</div>
            <span className="absolute -top-5 left-0 right-0 text-center text-[11px] font-semibold">{PHOTO.best} px</span>
            <span className="absolute -right-11 top-1/2 -translate-y-1/2 -rotate-90 text-[11px] font-semibold">{PHOTO.best} px</span>
          </div>
        </div>
        <ul className="space-y-2 leading-6">
          <li><b>Shape: square (1:1).</b> The website shows every photo in a square frame, so any other shape is cropped and the edges are cut off.</li>
          <li><b>Size: {PHOTO.best} × {PHOTO.best} px</b> is best. Not smaller than {PHOTO.min} × {PHOTO.min} px, or it can look blurry.</li>
          <li><b>Position:</b> centre the product and leave about 10% empty space on every side (inside the dashed line), so nothing is trimmed.</li>
          <li><b>Background:</b> plain and light, the same for every photo of a product.</li>
          <li><b>File:</b> JPG or WebP, under {PHOTO.maxMb} MB each. PNG is fine for sharp edges.</li>
          <li><b>Order:</b> the <b>first photo</b> is the main one on cards. The <b>second</b> appears when someone hovers over the card. Upload 3 to 5 photos from different angles.</li>
        </ul>
      </div>
    </details>
  );
}
