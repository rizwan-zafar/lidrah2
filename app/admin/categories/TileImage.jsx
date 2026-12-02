'use client';
// The picture of a category or collection: choose it, position it in the tile's shape, then save the row.
import { useCallback, useEffect, useRef, useState } from 'react';
import Cropper, { loadPicture } from '@/components/Cropper';

export const TILE = { width: 900, height: 1200 };
// clear of the rounded top corners and of the name written along the bottom
const SAFE = { x: 90, y: 180, w: 720, h: 870 };

export default function TileImage({ current, name = 'picture' }) {
  const input = useRef(null);
  const original = useRef(null);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState('');
  const [note, setNote] = useState('');

  const clear = useCallback(() => {
    original.current = null;
    if (input.current) input.current.value = '';
    setPreview('');
    setEditing(null);
  }, []);
  // after the row is saved the form resets itself, so the preview goes too
  useEffect(() => {
    const form = input.current.form;
    form?.addEventListener('reset', clear);
    return () => form?.removeEventListener('reset', clear);
  }, [clear]);

  const choose = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    setNote('');
    if (!file) return;
    try {
      const img = await loadPicture(file);
      original.current = { img, name: file.name };
      setEditing(original.current);
    } catch {
      setNote('This file could not be opened. Choose a JPG, PNG or WebP picture.');
    }
  };

  const done = (file, dataUrl) => {
    const list = new DataTransfer();
    list.items.add(file);
    input.current.files = list.files; // the positioned picture is what gets uploaded
    setPreview(dataUrl);
    setEditing(null);
  };
  const cancel = useCallback(() => {
    setEditing(null);
  }, []);

  const shown = preview || current;
  // a picture that is already close to the tile's shape starts filled, anything else starts whole
  const startWhole = editing && Math.abs(editing.img.naturalWidth / editing.img.naturalHeight - TILE.width / TILE.height) > 0.12;

  return (
    <div className="w-32 flex-none">
      <div className="relative aspect-[3/4] overflow-hidden rounded-t-full rounded-b-xl border border-neutral-200 bg-brand-soft">
        {shown ? <img src={shown} alt={`Picture of ${name}`} className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center px-2 text-center text-xs text-neutral-500">No picture</span>}
      </div>
      <label className="mt-2 block cursor-pointer rounded-full border border-brand px-3 py-1.5 text-center text-xs font-semibold focus-within:ring-2 hover:bg-brand hover:text-brand-ivory">
        {shown ? 'Change picture' : 'Upload picture'}
        <input type="file" accept="image/*" onChange={choose} className="sr-only" />
      </label>
      {/* holds the positioned picture until the row is saved */}
      <input ref={input} type="file" name="files" className="hidden" tabIndex={-1} aria-hidden="true" />
      {preview && (
        <div className="mt-1 text-center text-xs">
          <p className="font-semibold text-amber-800">Not saved yet</p>
          <button type="button" className="text-brand-accent underline" onClick={() => setEditing(original.current)}>Adjust</button>
          {' · '}
          <button type="button" className="text-red-600 underline" onClick={clear}>Undo</button>
        </div>
      )}
      {note && <p role="alert" className="mt-1 text-xs text-red-700">{note}</p>}
      {editing && <Cropper img={editing.img} name={editing.name} width={TILE.width} height={TILE.height} safe={SAFE} arch startWhole={startWhole} onDone={done} onCancel={cancel} />}
    </div>
  );
}
