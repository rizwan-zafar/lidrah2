// Delivery addresses. Orders outside Pakistan use the US layout:
//
//   Street address
//   Apartment, suite (optional)
//   City, State ZIP
//   Country
//
// Pakistani addresses have no state or ZIP, so those lines simply read "City".

export const US_STATES = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'], ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'],
  ['DC', 'District of Columbia'], ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'], ['IA', 'Iowa'],
  ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
  ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'],
  ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'],
  ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'], ['PR', 'Puerto Rico'], ['GU', 'Guam'], ['VI', 'U.S. Virgin Islands'], ['AS', 'American Samoa'],
  ['MP', 'Northern Mariana Islands'], ['AA', 'Armed Forces Americas'], ['AE', 'Armed Forces Europe'], ['AP', 'Armed Forces Pacific'],
];

export const US_NAME = 'United States';
export const isUS = (country) => /^(us|usa|u\.s\.a?\.?|united states( of america)?)$/i.test(String(country || '').trim());
export const US_ZIP = /^\d{5}(-\d{4})?$/;

// longest allowed text for each part
export const ADDRESS_LIMITS = { address: 500, address2: 120, city: 100, state: 60, postalCode: 20, country: 60 };

// Checks an address outside Pakistan. Returns a message, or '' when it is fine.
export function checkForeignAddress({ state, postalCode, country }) {
  if (!isUS(country)) return ''; // many countries have no state or postal code
  if (!US_STATES.some(([code]) => code === state)) return 'Please choose your state';
  if (!US_ZIP.test(postalCode || '')) return 'Please enter a 5-digit ZIP code (or ZIP+4, like 12345-6789)';
  return '';
}

// "Austin, TX 78701"
export const cityLine = (a) => [a.city, [a.state, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ');

export const addressLines = (a) => [a.address, a.address2, cityLine(a), a.country].filter(Boolean);

// country names for the checkout list, built on the server so every browser shows the same
const CODES = 'AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GI GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VN VU WS YE ZA ZM ZW'.split(' ');

export function countryList() {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  return CODES.map((code) => [code, code === 'US' ? US_NAME : names.of(code)]).sort((a, b) => (a[0] === 'US' ? -1 : b[0] === 'US' ? 1 : a[1].localeCompare(b[1])));
}
