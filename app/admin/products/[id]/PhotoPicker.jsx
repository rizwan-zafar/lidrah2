'use client';
// Choose photos and see at once how each one will look on the website, with a warning when it will be cropped.
import { useCallback, useEffect, useRef, useState } from 'react';
import Cropper, { loadPicture } from '@/components/Cropper';
import { CloseIcon } from '@/components/Icons';
import { PHOTO, photoProblems } from '@/lib/photos';

// reads the size of a photo that is already on a web address, or in the browser's memory
const measure = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });

function Tile({ src, name, bytes, onCrop, onRemove }) {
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
    <li className={`relative rounded-xl border-2 bg-white p-2 text-xs ${tone}`}>
      {onRemove && (
        <button
          type="button"
          className="absolute right-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-full bg-black/75 text-white shadow hover:bg-black"
          onClick={onRemove}
          aria-label="Remove this photo"
        >
          <CloseIcon size={14} />
        </button>
      )}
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

// name: upload field. imagesName: saved URL lines on the product form. existing: URLs already on the product.
export default function PhotoPicker({ name = 'files', imagesName = 'images', existing = [], showUrlField = false }) {
  const [savedUrls, setSavedUrls] = useState(existing);
  const [files, setFiles] = useState([]);
  const blobUrls = useRef([]);
  const [previews, setPreviews] = useState([]);

  const input = useRef(null);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    setSavedUrls(existing);
  }, [existing.join('|')]);

  const showFiles = (chosen) => {
    blobUrls.current.forEach(URL.revokeObjectURL);
    blobUrls.current = chosen.map((f) => URL.createObjectURL(f));
    setFiles(chosen);
    setPreviews(blobUrls.current);
  };
  const change = (e) => showFiles([...e.target.files]);

  const removeFile = (index) => {
    if (editing?.index === index) setEditing(null);
    const next = files.filter((_, i) => i !== index);
    const list = new DataTransfer();
    next.forEach((f) => list.items.add(f));
    if (input.current) input.current.files = list.files;
    showFiles(next);
  };

  const crop = async (index) => {
    try {
      setEditing({ index, img: await loadPicture(files[index]), name: files[index].name });
    } catch {}
  };
  const cropped = (file) => {
    const next = files.map((f, i) => (i === editing.index ? file : f));
    const list = new DataTransfer();
    next.forEach((f) => list.items.add(f));
    input.current.files = list.files;
    showFiles(next);
    setEditing(null);
  };
  const cancel = useCallback(() => setEditing(null), []);
  useEffect(() => () => blobUrls.current.forEach(URL.revokeObjectURL), []);

  const tooBig = files.filter((f) => f.size > PHOTO.maxMb * 1024 * 1024).length;
  const hasGrid = savedUrls.length > 0 || files.length > 0;

  return (
    <div className="space-y-3">
      {showUrlField && (
        <div>
          <label className="label">Image URLs (one per line)</label>
          <textarea
            name={imagesName}
            rows={3}
            value={savedUrls.join('\n')}
            onChange={(e) => setSavedUrls(e.target.value.split('\n').map((line) => line.trim()).filter(Boolean))}
            className="input"
            placeholder="/uploads/photo.jpg"
          />
        </div>
      )}

      <input ref={input} type="file" name={name} multiple accept="image/*" onChange={change} />

      {hasGrid && (
        <p className="text-xs text-neutral-600">
          {showUrlField ? 'Saved and new photos below.' : `${files.length} photo${files.length > 1 ? 's' : ''} chosen.`}
          {' '}Tap ✕ to remove one before saving.
          {tooBig > 0 && ' Large files make the page slower.'}
        </p>
      )}

      {hasGrid && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {savedUrls.map((src, i) => (
            <Tile key={`url-${src}-${i}`} src={src} name={`Saved ${i + 1}`} onRemove={() => setSavedUrls((list) => list.filter((_, j) => j !== i))} />
          ))}
          {files.map((f, i) => (
            <Tile
              key={`${f.name}-${f.size}-${f.lastModified}-${i}`}
              src={previews[i]}
              name={f.name}
              bytes={f.size}
              onCrop={() => crop(i)}
              onRemove={() => removeFile(i)}
            />
          ))}
        </ul>
      )}

      {editing && <Cropper img={editing.img} name={editing.name} width={PHOTO.best} height={PHOTO.best} onDone={cropped} onCancel={cancel} />}
    </div>
  );
}