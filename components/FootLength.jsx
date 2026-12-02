// What the chosen size means: the same size in the other systems and the foot length that fits it.
// compact: short lines for the narrow product card.
import { footLengths } from '@/lib/sizes';

const B = ({ children }) => <b className="font-semibold text-brand">{children}</b>;

export default function FootLength({ gender, size, compact = false }) {
  return footLengths(gender, size).map(({ label, us, uk, eu, cm, inch }) => (
    <span key={label || 'fit'} className="block">
      <B>US {us}</B> = UK {uk} = Euro {eu}{label && ` (${label})`}
      {compact ? <br /> : ' · '}
      fits foot length{compact ? <br /> : ': '}
      <B>{cm} cm</B>
      {compact ? <br /> : ' / '}
      <B>{inch} inches</B>
    </span>
  ));
}
