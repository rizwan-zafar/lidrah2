'use client';
// Upload a category picture. It is resized in the browser to exactly the shape of the home page tile
// (900 × 1200, rounded top), so what is previewed here is what customers see.
import { useRef, useState } from 'react';

const W = 900;
const H = 1200;
// the part of the arch-shaped tile where a whole picture can never be clipped:
// clear of the rounded top corners, and above the name written along the bottom
const SAFE = { x: 90, y: 180, w: 720, h: 870 };

const load = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    img.src = url;
  });

// the colour of the picture's corners, used around it so the added space blends in
function edgeColour(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 20;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, 20, 20);
  const corners = [[0, 0], [19, 0], [0, 19], [19, 19]].map(([a, b]) => x.getImageData(a, b, 1, 1).data);
  if (corners.some((p) => p[3] < 200)) return '#f4ede2'; // transparent picture: use the shop's cream
  const mean = [0, 1, 2].map((i) => Math.round(corners.reduce((s, p) => s + p[i], 0) / 4));
  return `rgb(${mean.join(',')})`;
}

// whole: show all of the picture. Otherwise fill the tile and trim what sticks out.
function draw(img, whole) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = edgeColour(img);
  ctx.fillRect(0, 0, W, H);
  const box = whole ? SAFE : { x: 0, y: 0, w: W, h: H };
  const scale = (whole ? Math.min : Math.max)(box.w / img.naturalWidth, box.h / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
  return canvas;
}

const Arch = ({ src, className }) => <img src={src} alt="" className={`aspect-[3/4] rounded-t-full rounded-b-lg border border-neutral-200 object-cover ${className}`} />;

export default function TileImage({ current }) {
  const input = useRef(null);
  const picture = useRef(null);
  const [preview, setPreview] = useState('');
  const [whole, setWhole] = useState(true);
  const [note, setNote] = useState('');

  const apply = async (img, name, fit) => {
    const canvas = draw(img, fit);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
    // the prepared picture replaces the chosen file, so that is what gets uploaded
    const list = new DataTransfer();
    list.items.add(new File([blob], name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' }));
    input.current.files = list.files;
    setPreview(canvas.toDataURL('image/jpeg', 0.8));
  };

  const choose = async (e) => {
    const file = e.target.files[0];
    setPreview('');
    setNote('');
    if (!file) return;
    try {
      const img = await load(file);
      picture.current = { img, name: file.name };
      if (Math.min(img.naturalWidth, img.naturalHeight) < 600) setNote(`This picture is small (${img.naturalWidth} × ${img.naturalHeight}) and may look blurry.`);
      await apply(img, file.name, whole);
    } catch {
      e.target.value = '';
      setNote('This file could not be opened. Please choose a JPG, PNG or WebP picture.');
    }
  };

  const change = (fit) => {
    setWhole(fit);
    if (picture.current) apply(picture.current.img, picture.current.name, fit);
  };

  const option = (fit, label) => (
    <button type="button" aria-pressed={whole === fit} onClick={() => change(fit)} className={`rounded-full border px-3 py-1 ${whole === fit ? 'border-brand bg-brand text-brand-ivory' : 'border-neutral-300'}`}>{label}</button>
  );

  return (
    <div className="flex w-full flex-wrap items-center gap-3 text-xs">
      {(preview || current) && <Arch src={preview || current} className={preview ? 'w-28' : 'w-12'} />}
      <div className="min-w-0 flex-1 space-y-2">
        <input ref={input} type="file" name="files" accept="image/*" onChange={choose} aria-label="Upload picture" className="max-w-full" />
        {preview && (
          <>
            <div className="flex flex-wrap gap-2">
              {option(true, 'Show whole picture')}
              {option(false, 'Fill the tile (trims edges)')}
            </div>
            <p className="text-neutral-500">The preview is exactly how the tile will look. Press Save or Add to upload it.</p>
          </>
        )}
        {note && <p role="status" className="text-amber-800">{note}</p>}
      </div>
    </div>
  );
}
