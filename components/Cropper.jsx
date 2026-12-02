'use client';
// Move and zoom a picture inside the exact frame the website uses, then save it at that size.
// What is on screen is the file that gets uploaded.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const loadPicture = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    img.src = url;
  });

// the colour of the corners, used for any empty space so that it blends in
function edgeColour(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 20;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, 20, 20);
  const corners = [[0, 0], [19, 0], [0, 19], [19, 19]].map(([a, b]) => x.getImageData(a, b, 1, 1).data);
  if (corners.some((p) => p[3] < 200)) return '#f4ede2';
  return `rgb(${[0, 1, 2].map((i) => Math.round(corners.reduce((s, p) => s + p[i], 0) / 4)).join(',')})`;
}

// keeps the picture from leaving gaps when it is bigger than the frame, and inside it when smaller
const clamp = (centre, size, frame) => Math.min(Math.max(centre, Math.min(size / 2, frame - size / 2)), Math.max(size / 2, frame - size / 2));

// width, height: size of the saved picture. safe: where the whole picture fits without being clipped.
// arch: preview with the rounded top of the home page tiles.
export default function Cropper({ img, name, width, height, safe, arch = false, startWhole = false, onDone, onCancel }) {
  const box = safe || { x: 0, y: 0, w: width, h: height };
  const cover = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const whole = Math.min(box.w / img.naturalWidth, box.h / img.naturalHeight);
  const most = cover * 4;
  const filled = { scale: cover, x: width / 2, y: height / 2 };
  const fitted = { scale: whole, x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const [view, setView] = useState(startWhole ? fitted : filled);
  const [busy, setBusy] = useState(false);
  const canvas = useRef(null);
  const drag = useRef(null);
  const background = useMemo(() => edgeColour(img), [img]);

  const place = (next) => {
    const scale = Math.min(most, Math.max(whole, next.scale));
    return { scale, x: clamp(next.x, img.naturalWidth * scale, width), y: clamp(next.y, img.naturalHeight * scale, height) };
  };

  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const w = img.naturalWidth * view.scale;
    const h = img.naturalHeight * view.scale;
    ctx.drawImage(img, view.x - w / 2, view.y - h / 2, w, h);
  }, [view, img, width, height, background]);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onCancel();
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', esc);
    };
  }, [onCancel]);

  const perPixel = () => width / canvas.current.getBoundingClientRect().width;
  const down = (e) => {
    canvas.current.setPointerCapture?.(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, ...view };
  };
  const move = (e) => {
    const d = drag.current;
    if (d) setView(place({ scale: d.scale, x: d.x + (e.clientX - d.px) * perPixel(), y: d.y + (e.clientY - d.py) * perPixel() }));
  };
  const keys = (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    setView((v) => place({ scale: v.scale, x: v.x + step[0] * width * 0.02, y: v.y + step[1] * height * 0.02 }));
  };

  const save = () => {
    setBusy(true);
    canvas.current.toBlob((blob) => onDone(new File([blob], `${name.replace(/\.[^.]*$/, '')}.jpg`, { type: 'image/jpeg' }), canvas.current.toDataURL('image/jpeg', 0.8)), 'image/jpeg', 0.9);
  };

  const small = Math.max(img.naturalWidth, img.naturalHeight) < Math.max(width, height) * 0.6;
  const chip = 'rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold hover:border-brand';

  return createPortal(
    <div className="overlay flex items-center justify-center p-3">
      <div className="scrim" onClick={onCancel} />
      <div className="relative flex max-h-full w-full max-w-md flex-col overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl" role="dialog" aria-modal="true" aria-label="Crop picture">
        <p className="text-lg font-semibold">Position your picture</p>
        <p className="text-xs text-neutral-500">Drag to move, use the slider to zoom. Saved at {width} × {height} px.</p>
        <div className="mt-3 flex justify-center rounded-xl bg-neutral-100 p-3">
          <canvas
            ref={canvas}
            width={width}
            height={height}
            tabIndex={0}
            aria-label="Picture preview. Use the arrow keys to move it."
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={keys}
            className={`max-h-[50vh] max-w-full cursor-move touch-none shadow ${arch ? 'rounded-t-[999px] rounded-b-xl' : 'rounded-lg'}`}
            style={{ aspectRatio: `${width} / ${height}` }}
          />
        </div>
        <label className="mt-3 flex items-center gap-3 text-xs font-semibold">
          Zoom
          <input
            type="range" className="min-w-0 flex-1 accent-brand" min={0} max={1000}
            value={Math.round((Math.log(view.scale / whole) / Math.log(most / whole)) * 1000) || 0}
            onChange={(e) => setView((v) => place({ ...v, scale: whole * (most / whole) ** (e.target.value / 1000) }))}
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={chip} onClick={() => setView(place(filled))}>Fill the frame</button>
          <button type="button" className={chip} onClick={() => setView(place(fitted))}>Show whole picture</button>
        </div>
        {small && <p className="mt-2 text-xs text-amber-800">This picture is small ({img.naturalWidth} × {img.naturalHeight}) and may look blurry.</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn-outline !px-5 !py-2" onClick={onCancel}>Cancel</button>
          <button type="button" autoFocus className="btn !px-5 !py-2" disabled={busy} onClick={save}>Use this picture</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
