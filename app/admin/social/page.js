import SocialIcon from '@/components/SocialIcons';
import { SOCIALS, settingKey } from '@/lib/social';
import { readSocialSettings } from '@/lib/social-links';
import { readParams } from '@/lib/filters';
import { saveSocial } from './actions';

export default async function AdminSocial(props) {
  const sp = readParams(await props.searchParams);
  const { ready, values } = await readSocialSettings();
  const bad = SOCIALS.find((s) => s.id === sp.error);

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl">Social media</h1>
      <p className="mt-2 text-sm text-neutral-500">Paste the link to each of your pages. Their icons appear at the bottom of every page of the website. Leave a box empty to hide that icon.</p>
      {!ready && (
        <p role="alert" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <b>One database step is missing.</b> Run <code>prisma/migrations/7_site_settings/migration.sql</code> on this database, then reload this page.
        </p>
      )}
      {bad && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">Nothing was saved. The {bad.label} box needs a {bad.label} link, such as {bad.example}</p>}
      {sp.saved && !bad && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved. The website is updated.</p>}

      {/* the key refreshes the boxes after a save */}
      <form key={JSON.stringify(values)} action={saveSocial} className="mt-6 space-y-4 border p-4">
        {SOCIALS.map((s) => (
          <div key={s.id}>
            <label className="label flex items-center gap-2" htmlFor={s.id}><SocialIcon id={s.id} size={16} /> {s.label}</label>
            <input id={s.id} name={s.id} type="text" inputMode="url" maxLength={500} placeholder={s.example} defaultValue={values[settingKey(s.id)] || ''} className="input" />
          </div>
        ))}
        <button className="btn" disabled={!ready}>Save links</button>
      </form>
    </div>
  );
}
