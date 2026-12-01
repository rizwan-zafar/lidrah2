// Icons for the social media links.
const filled = (d) => <path d={d} fill="currentColor" stroke="none" />;

const ICONS = {
  facebook: filled('M13.6 22v-8.2h2.9l.5-3.6h-3.4V8c0-1 .4-1.800 1.900-1.8H17.200V3.100c-.4-.060-1.500-.160-2.700-.160-2.800 0-4.600 1.700-4.600 4.700v2.560H7v3.600h2.900V22z'),
  instagram: (
    <>
      <rect x="3.200" y="3.200" width="17.600" height="17.600" rx="5.200" />
      <circle cx="12" cy="12" r="4.100" />
      <circle cx="17.200" cy="6.800" r="1.100" fill="currentColor" stroke="none" />
    </>
  ),
  tiktok: filled('M13.300 2.500h3.300c.250 2.450 1.900 4.200 4.400 4.450v3.350c-1.650 0-3.150-.500-4.400-1.400v6.250a6.150 6.150 0 1 1-6.150-6.150c.330 0 .660.030.970.080v3.420a2.830 2.830 0 1 0 1.880 2.650z'),
  pinterest: (
    <>
      <circle cx="12" cy="12" r="9.300" />
      <path d="M9.200 21.100 12 10.600" />
      <path d="M9 13.800c-.600-.800-.850-1.900-.550-3 .5-1.900 2.200-3.050 4.100-2.850 2.150.220 3.450 1.850 3.200 3.900-.25 2.150-1.800 3.650-3.550 3.450-.950-.100-1.600-.650-1.800-1.300" />
    </>
  ),
  etsy: filled('M7 3.500h10.300l.200 4.700h-.900c-.500-2.300-1.500-3.200-3.700-3.200h-2.400v6h1.900c1.400 0 1.900-.6 2.100-2.100h.9v5.700h-.9c-.2-1.6-.7-2.2-2.1-2.200h-1.900v5.1c0 1.200.5 1.600 1.8 1.600h1.700c2.400 0 3.500-1 4.4-3.5h.9L18 20.5H7v-.8c1.500-.2 1.9-.7 1.9-1.9V6.2c0-1.200-.4-1.700-1.9-1.9z'),
};

export default function SocialIcon({ id, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[id]}
    </svg>
  );
}
