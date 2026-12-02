// One size chart. units: which foot-length columns to show ('cm', 'in' or both).
// mark: the column that matches the numbers on the size buttons ('US' or 'EU').
export default function SizeTable({ rows, units = ['cm', 'in'], mark = 'US' }) {
  const columns = [
    ['US size', 1, 'US'], ['UK size', 2], ['Euro size', 0, 'EU'],
    ...(units.includes('cm') ? [['Foot length (cm)', 3]] : []),
    ...(units.includes('in') ? [['Foot length (inch)', 4]] : []),
  ];
  const cell = 'border border-neutral-200 px-2 py-2.5 text-center';
  const shade = (system) => (system && system === mark ? ' bg-brand-sand/30 font-semibold' : '');
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse bg-white text-[13px]">
        <thead>
          <tr className="bg-brand-soft">
            {columns.map(([label, , system]) => <th key={label} scope="col" className={`${cell} font-semibold${shade(system)}`}>{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              {columns.map(([label, i, system]) => <td key={label} className={`${cell} whitespace-nowrap${shade(system)}`}>{r[i]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
