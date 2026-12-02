// An order's status as a coloured label, so it can be read at a glance.
const TONES = {
  PENDING: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-blue-100 text-blue-900',
  SHIPPED: 'bg-violet-100 text-violet-900',
  DELIVERED: 'bg-green-100 text-green-900',
  CANCELLED: 'bg-neutral-200 text-neutral-600',
};

export const statusName = (status) => status[0] + status.slice(1).toLowerCase();

export default function StatusBadge({ status }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[status] || TONES.CANCELLED}`}>{statusName(status)}</span>;
}
