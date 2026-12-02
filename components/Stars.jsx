// A rating out of five, filled to the exact value (4.5 shows four and a half stars).
export default function Stars({ value, size = 16 }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="relative inline-block whitespace-nowrap leading-none" style={{ fontSize: size }}>
      <span aria-hidden="true" className="text-neutral-300">★★★★★</span>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 overflow-hidden text-[#c8912f]" style={{ width: `${(value / 5) * 100}%` }}>★★★★★</span>
    </span>
  );
}
