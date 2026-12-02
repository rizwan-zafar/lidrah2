'use client';
// Choose photos and see at once how each one will look on the website, with a warning when it will be cropped.
import { useCallback, useEffect, useRef, useState } from 'react';
import Cropper, { loadPicture } from '@/components/Cropper';
import { PHOTO, photoProblems } from '@/lib/photos';

// reads the size of a photo that is already on a web address, or in the browser's memory
const measure = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });

function Tile({ src, name, bytes, onCrop }) {
  const [size, setSize] = useState(undefined); // undefined while loading, null if unreadable
  useEffect(() => {
    let live = true;
    measure(src).then((s) => live && setSize(s));
    return () => { live = false; };
  }, [src]);

  const problems = size ? photoProblems({ ...size, bytes }) : [];
  const bad = problems.some((p) => p.level === 'bad');
  const tone = size === null ? 'border-red-300' : bad ? 'border-red-400' : problems.length ? 'border-amber-300' : 'border-green-400';

  return (
    <li className={`rounded-xl border-2 bg-white p-2 text-xs ${tone}`}>
      {/* the square is how the website shows it, cropped to fill */}
      <div className="aspect-square overflow-hidden rounded-lg bg-neutral-100">
        {size !== null && <img src={src} alt="" className="h-full w-full object-cover" />}
      </div>
      <p className="mt-1 truncate font-semibold" title={name}>{name}</p>
      {size === undefined && <p className="text-neutral-500">Checking…</p>}
      {size === null && <p className="text-red-700">This photo could not be opened.</p>}
      {size && (
        <>
          <p className="text-neutral-500">{size.width} × {size.height} px</p>
          {problems.length === 0
            ? <p className="font-semibold text-green-700">✓ Fits the website</p>
            : problems.map((p) => <p key={p.text} className={p.level === 'bad' ? 'text-red-700' : 'text-amber-800'}>{p.level === 'bad' ? '✕ ' : '! '}{p.text}</p>)}
        </>
      )}
      {onCrop && <button type="button" className="mt-2 w-full rounded-full border border-brand px-3 py-1 font-semibold hover:bg-brand hover:text-brand-ivory" onClick={onCrop}>Crop / position</button>}
    </li>
  );
}

// name: the form field. existing: photos already saved for this product.
export default function PhotoPicker({ name = 'files', existing = [] }) {
  const [files, setFiles] = useState([]);
  const urls = useRef([]);
  const [previews, setPreviews] = useState([]);

  const input = useRef(null);
  const [editing, setEditing] = useState(null); // { index, img, name }
  const show = (chosen) => {
    urls.current.forEach(URL.revokeObjectURL);
    urls.current = chosen.map((f) => URL.createObjectURL(f));
    setFiles(chosen);
    setPreviews(urls.current);
  };
  const change = (e) => show([...e.target.files]);

  const crop = async (index) => {
    try {
      setEditing({ index, img: await loadPicture(files[index]), name: files[index].name });
    } catch {}
  };
  // the cropped picture takes the original's place in what gets uploaded
  const cropped = (file) => {
    const next = files.map((f, i) => (i === editing.index ? file : f));
    const list = new DataTransfer();
    next.forEach((f) => list.items.add(f));
    input.current.files = list.files;
    show(next);
    setEditing(null);
  };
  const cancel = useCallback(() => setEditing(null), []);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const tooBig = files.filter((f) => f.size > PHOTO.maxMb * 1024 * 1024).length;
  return (
    <div className="space-y-3">
      <input ref={input} type="file" name={name} multiple accept="image/*" onChange={change} />
      {files.length > 0 && (
        <>
          <p className="text-xs text-neutral-600">
            {files.length} photo{files.length > 1 ? 's' : ''} chosen. Each frame below is how it will look on the website.
            {tooBig > 0 && ' Large files make the page slower.'}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {files.map((f, i) => <Tile key={`${f.name}-${f.size}-${i}`} src={previews[i]} name={f.name} bytes={f.size} onCrop={() => crop(i)} />)}
          </ul>
        </>
      )}
      {editing && <Cropper img={editing.img} name={editing.name} width={PHOTO.best} height={PHOTO.best} onDone={cropped} onCancel={cancel} />}
      {existing.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Current photos ({existing.length}): check how they fit</summary>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {existing.map((src, i) => <Tile key={`${src}-${i}`} src={src} name={`Photo ${i + 1}`} />)}
          </ul>
        </details>
      )}
    </div>
  );
}
