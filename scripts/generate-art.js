// Generates original placeholder artwork into public/art. Replace with real photos from the admin panel.
const fs = require('fs');
const path = require('path');
const out = path.join(__dirname, '..', 'public', 'art');
fs.mkdirSync(out, { recursive: true });

const tones = {
  black: ['#2b2b2f', '#111114'], brown: ['#8a5a3b', '#5a3721'], tan: ['#c69c6d', '#96704a'],
  navy: ['#2c4a74', '#172c4a'], grey: ['#9a9da3', '#6b6f76'],
};
const W = '#f4f4f2';
const shapes = {
  sneaker: (a, b) => `<path d="M110 470c0-60 20-135 62-150 30 38 92 52 135 14l70 46c55 36 120 45 185 62 50 13 75 37 75 70v14H110z" fill="${a}"/><path d="M105 520h536c0 36-26 56-62 56H150c-30 0-45-22-45-56z" fill="${W}" stroke="#d4d4d0" stroke-width="4"/><path d="M320 375l-38 48m84-20l-38 48m86-24l-34 44" stroke="${W}" stroke-width="13" stroke-linecap="round"/><path d="M135 480c120 12 230-18 300-66" stroke="${b}" stroke-width="16" fill="none"/>`,
  formal: (a, b) => `<path d="M105 515c-6-70 8-150 55-168 42 30 90 34 140 12 55 55 130 76 215 90 80 13 135 36 135 78z" fill="${a}"/><path d="M100 515h552c0 22-16 34-40 34H300l-8-12h-52v26H110c-8-12-10-30-10-48z" fill="${b}"/><path d="M285 375c35 50 90 78 165 92" stroke="${b}" stroke-width="8" fill="none"/><path d="M322 380l-22 30m52-8l-22 30m54-12l-20 28" stroke="${b}" stroke-width="9" stroke-linecap="round"/>`,
  sandal: (a, b) => `<path d="M95 520c40-26 120-20 200-14 110 8 210-14 300-4 55 7 60 40 30 55H135c-45 0-60-18-40-37z" fill="${b}"/><path d="M180 508c0-90 40-150 95-165 20 55 25 108 18 168zM390 508c10-80 52-125 118-125 40 28 55 76 52 122l-55 2c0-35-10-55-30-66-22 12-34 36-38 68z" fill="${a}"/><path d="M170 372c40-22 80-32 112-26" stroke="${a}" stroke-width="30" fill="none" stroke-linecap="round"/>`,
  slider: (a, b) => `<path d="M95 470c70-28 170-8 270-6 100 2 180-34 255-14 52 15 50 68 8 78-90 16-390 16-495 4-55-8-72-42-38-62z" fill="${b}"/><path d="M100 470c70-28 165-8 265-6 100 2 180-34 255-14 25 7 30 24 12 32-110 22-390 24-520 6-30-4-32-12-12-18z" fill="${a}"/><path d="M275 470c5-70 45-135 130-150 75-4 130 50 150 135l-60 12c-18-55-50-85-92-82-45 8-62 45-65 88z" fill="${a}" stroke="${b}" stroke-width="8"/><path d="M335 385c35-40 95-45 138-12" stroke="${W}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
  boot: (a, b) => `<path d="M185 190h150l8 150c40 70 130 92 200 108 55 12 80 38 80 72H185z" fill="${a}"/><path d="M178 520h450c0 30-20 48-48 48H330v-14h-40v14H182z" fill="${b}"/><path d="M235 205l8 140c10 30 30 55 55 72" stroke="${b}" stroke-width="10" fill="none"/>`,
  bag: (a, b) => `<path d="M270 300c0-150 180-150 180 0" stroke="${b}" stroke-width="22" fill="none"/><path d="M180 290h360l35 270c3 18-10 30-30 30H175c-20 0-33-12-30-30z" fill="${a}"/><path d="M190 350h340" stroke="${b}" stroke-width="10"/><rect x="335" y="335" width="50" height="38" rx="8" fill="#d8b46a"/>`,
  wallet: (a, b) => `<rect x="170" y="290" width="390" height="260" rx="28" fill="${a}"/><path d="M170 345h390" stroke="${b}" stroke-width="12"/><rect x="410" y="385" width="170" height="85" rx="22" fill="${b}"/><circle cx="455" cy="427" r="14" fill="#d8b46a"/>`,
  belt: (a) => `<ellipse cx="360" cy="400" rx="215" ry="150" fill="none" stroke="${a}" stroke-width="58"/><rect x="305" y="505" width="115" height="90" rx="14" fill="none" stroke="#c9a45c" stroke-width="18"/><path d="M362 505v90" stroke="#c9a45c" stroke-width="12"/>`,
  socks: (a, b) => `<path d="M230 210h110v230l-80 105c-25 32-95-8-75-52l45-85zM390 210h110v230l-80 105c-25 32-95-8-75-52l45-85z" fill="${a}"/><path d="M230 245h110M390 245h110" stroke="${b}" stroke-width="30"/>`,
  care: (a, b) => `<rect x="180" y="410" width="180" height="150" rx="22" fill="${a}"/><rect x="170" y="380" width="200" height="45" rx="14" fill="${b}"/><rect x="420" y="330" width="130" height="75" rx="20" fill="#b98b57"/><path d="M432 405v70m25-70v70m25-70v70m25-70v70m25-70v70" stroke="#3a2a1c" stroke-width="14" stroke-linecap="round"/>`,
  insole: (a, b) => `<path d="M260 180c90-10 110 110 80 200-18 55 25 90 5 150-25 70-130 55-135-20-5-90-30-110-25-195 5-80 30-130 75-135z" fill="${a}"/><path d="M455 230c-90-10-110 110-80 200 18 55-25 90-5 150 25 70 130 55 135-20 5-90 30-110 25-195-5-80-30-130-75-135z" fill="${b}" opacity=".75"/>`,
  bottle: (a, b) => `<rect x="320" y="180" width="80" height="70" rx="10" fill="#c9a45c"/><rect x="340" y="245" width="40" height="45" fill="#aaa"/><rect x="235" y="285" width="250" height="300" rx="40" fill="${a}" opacity=".92"/><rect x="285" y="390" width="150" height="90" rx="8" fill="${W}"/><text x="360" y="445" text-anchor="middle" font-family="Georgia" font-size="30" fill="${b}">LIDRAH</text>`,
};

for (const [shape, draw] of Object.entries(shapes)) {
  for (const [tone, [a, b]] of Object.entries(tones)) {
    const svg = (transform, bg) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 720"><rect width="720" height="720" fill="${bg}"/><ellipse cx="362" cy="598" rx="270" ry="16" fill="#000" opacity=".08"/><g transform="${transform}">${draw(a, b)}</g></svg>`;
    const views = [['', 'matrix(1 0 0 1 0 0)', '#f3ede3'], ['-b', 'matrix(-1 0 0 1 720 0)', '#ece4d8'], ['-c', 'rotate(-14 360 440)', '#f1e9de'], ['-d', 'translate(-108 -130) scale(1.3)', '#f3ede3']];
    for (const [suffix, transform, bg] of views) fs.writeFileSync(path.join(out, `${shape}-${tone}${suffix}.svg`), svg(transform, bg));
  }
}
console.log('Artwork written to public/art');
