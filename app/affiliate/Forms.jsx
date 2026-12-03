'use client';
import { useActionState, useState } from 'react';
import { createProfile, saveItem, updatePage } from './actions';

const Problem = ({ state }) => (state?.error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{state.error}</p> : null);

// keeps what was typed when the server reports a problem
function useKept(action) {
  const [state, run, pending] = useActionState(action, {});
  const [kept, setKept] = useState(null);
  const submit = (fd) => {
    setKept(Object.fromEntries([...fd].filter(([, v]) => typeof v === 'string')));
    return run(fd);
  };
  const value = (name, fallback = '') => (state?.error && kept ? kept[name] ?? '' : fallback);
  return { state, submit, pending, value };
}

export function JoinForm({ site }) {
  const { state, submit, pending, value } = useKept(createProfile);
  const [username, setUsername] = useState('');
  return (
    <form action={submit} className="mt-6 grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
      <div>
        <label className="label" htmlFor="username">Choose your username</label>
        <input id="username" name="username" required minLength={3} maxLength={30} value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))} className="input" placeholder="e.g. rizwan" autoComplete="off" />
        <p className="mt-1 break-all text-xs text-neutral-500">Your page: <b>{site}/{username || 'your-name'}</b>. The username cannot be changed later.</p>
      </div>
      <div><label className="label" htmlFor="displayName">Page name</label><input id="displayName" name="displayName" required maxLength={80} defaultValue={value('displayName')} placeholder="e.g. Rizwan’s picks" className="input" /></div>
      <div><label className="label" htmlFor="bio">Short introduction (optional)</label><textarea id="bio" name="bio" rows={3} maxLength={300} defaultValue={value('bio')} className="input" /></div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="agree" required className="mt-1" />
        <span>I will only list lawful products with honest descriptions and pictures I may use, and I will tell my visitors if I earn from these links. Lidrah may remove listings or suspend my page.</span>
      </label>
      <Problem state={state} />
      <button className="btn" disabled={pending}>{pending ? 'Creating…' : 'Create my page'}</button>
    </form>
  );
}

export function PageForm({ profile }) {
  const { state, submit, pending, value } = useKept(updatePage);
  return (
    <form action={submit} className="mt-4 grid gap-4">
      <div><label className="label" htmlFor="pageName">Page name</label><input id="pageName" name="displayName" required maxLength={80} defaultValue={value('displayName', profile.displayName)} className="input" /></div>
      <div><label className="label" htmlFor="pageBio">Introduction</label><textarea id="pageBio" name="bio" rows={3} maxLength={300} defaultValue={value('bio', profile.bio || '')} className="input" /></div>
      <Problem state={state} />
      <div><button className="btn !py-2.5" disabled={pending}>Save page</button></div>
    </form>
  );
}

export function ItemForm({ item }) {
  const { state, submit, pending, value } = useKept(saveItem);
  const key = item?.id || 'new';
  const field = (name, label, props = {}) => (
    <div className={props.wide ? 'sm:col-span-2' : ''}>
      <label className="label" htmlFor={`${name}-${key}`}>{label}</label>
      <input id={`${name}-${key}`} name={name} className="input" required={props.required} maxLength={props.max} placeholder={props.placeholder} defaultValue={value(name, props.start || '')} />
    </div>
  );
  return (
    <form action={submit} className="grid gap-4 sm:grid-cols-2">
      {item && <input type="hidden" name="id" value={item.id} />}
      {field('url', 'Product link on the other website *', { required: true, wide: true, max: 2000, placeholder: 'https://www.amazon.com/dp/…', start: item?.url })}
      {field('name', 'Product name *', { required: true, wide: true, max: 150, start: item?.name })}
      {field('price', 'Price (optional)', { max: 40, placeholder: 'e.g. $24.99 or Rs. 2,500', start: item?.price })}
      {field('category', 'Category (optional)', { max: 40, placeholder: 'e.g. Shoes', start: item?.category })}
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`description-${key}`}>Short description (optional)</label>
        <textarea id={`description-${key}`} name="description" rows={2} maxLength={500} defaultValue={value('description', item?.description || '')} className="input" />
      </div>
      <div>
        <label className="label" htmlFor={`photo-${key}`}>Picture (optional, square looks best)</label>
        <input id={`photo-${key}`} type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="w-full text-sm" />
      </div>
      {field('imageUrl', '…or picture link', { max: 2000, placeholder: 'https://…', start: item?.image })}
      {item?.image && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="removeImage" /> Remove the picture</label>}
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="isVisible" defaultChecked={item ? item.isVisible : true} /> Show on my page</label>
      <Problem state={state} />
      <div className="sm:col-span-2"><button className="btn !py-2.5" disabled={pending}>{pending ? 'Saving…' : item ? 'Save changes' : 'Add product'}</button></div>
    </form>
  );
}
