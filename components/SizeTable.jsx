// One size chart. units: which foot-length columns to show ('cm', 'in' or both).
export default function SizeTable({ rows, units = ['cm', 'in'] }) {
  const lengths = [['cm', 'Foot length (cm)', 3], ['in', 'Foot length (inch)', 4]].filter(([u]) => units.includes(u));
  const cell = 'border border-neutral-200 px-2 py-2.5 text-center';
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse bg-white text-[13px]">
        <thead>
          <tr className="bg-brand-soft">
            {['Lidrah size', 'Euro size', 'US size', 'UK size', ...lengths.map(([, label]) => label)].map((h) => <th key={h} scope="col" className={`${cell} font-semibold`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              {[r[0], r[0], r[1], r[2], ...lengths.map(([, , i]) => r[i])].map((v, i) => <td key={i} className={`${cell} whitespace-nowrap`}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
