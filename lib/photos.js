// How product photos are shown on the website, so the admin can prepare them to fit.
// Every product photo (cards, product page, colour swatches) sits in a SQUARE frame and is cropped to fill it.
export const PHOTO = {
  best: 1600, // pixels, each side
  min: 1000,
  maxMb: 2,
  tolerance: 0.03, // how far from square still counts as square
};

// Checks one photo. Returns a list of problems; an empty list means it fits well.
export function photoProblems({ width, height, bytes }) {
  const problems = [];
  if (Math.abs(width / height - 1) > PHOTO.tolerance) {
    problems.push({ level: 'bad', text: `Not square (${width}×${height}). The website crops it to a square, so the edges will be cut off. Use “Crop / position” to choose what stays.` });
  }
  if (Math.min(width, height) < PHOTO.min) {
    problems.push({ level: 'warn', text: `Small. Under ${PHOTO.min}×${PHOTO.min} px can look blurry on large screens.` });
  }
  if (bytes && bytes > PHOTO.maxMb * 1024 * 1024) {
    problems.push({ level: 'warn', text: `Large file (${(bytes / 1024 / 1024).toFixed(1)} MB). Under ${PHOTO.maxMb} MB loads faster.` });
  }
  return problems;
}
