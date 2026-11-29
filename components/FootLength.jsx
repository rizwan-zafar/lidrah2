// The foot length that fits the chosen size, so nobody has to guess what the number means.
// compact: two short lines for the narrow product card.
import { footLengths } from '@/lib/sizes';

export default function FootLength({ gender, size, compact = false }) {
  return footLengths(gender, size).map(({ label, cm, inch }) => (
    <span key={label || 'fit'} className="block">
      Size {size}{label && ` (${label})`} fits foot length{compact ? <br /> : ': '}
      <b className="font-semibold text-brand">{cm} cm</b>
      {compact ? <br /> : ' / '}
      <b className="font-semibold text-brand">{inch} inches</b>
    </span>
  ));
}
