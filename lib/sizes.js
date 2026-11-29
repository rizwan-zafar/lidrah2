// Shoe size charts. The size on our label is the Euro size.
// Each row: [size, US, UK, foot length in cm, foot length in inches]
export const SIZE_CHARTS = {
  MEN: {
    title: 'Men shoe size chart',
    rows: [
      [39, 6, 5, '24.1 - 24.7', '9.5 - 9.7'],
      [40, 7, 6, '24.8 - 25.4', '9.8 - 10.0'],
      [41, 8, 7, '25.5 - 26.0', '10.0 - 10.2'],
      [42, 9, 8, '26.1 - 26.7', '10.3 - 10.5'],
      [43, 10, 9, '26.8 - 27.4', '10.6 - 10.8'],
      [44, 11, 10, '27.5 - 28.0', '10.8 - 11.0'],
      [45, 12, 11, '28.1 - 28.7', '11.1 - 11.3'],
      [46, 13, 12, '28.8 - 29.4', '11.3 - 11.6'],
    ],
  },
  WOMEN: {
    title: 'Women shoe size chart',
    rows: [
      [35, 5, 2, '21.5 - 22.0', '8.5 - 8.7'],
      [36, 6, 3, '22.1 - 22.7', '8.7 - 8.9'],
      [37, 7, 4, '22.8 - 23.4', '9.0 - 9.2'],
      [38, 8, 5, '23.5 - 24.0', '9.3 - 9.4'],
      [39, 9, 6, '24.1 - 24.7', '9.5 - 9.7'],
      [40, 10, 7, '24.8 - 25.4', '9.8 - 10.0'],
      [41, 11, 8, '25.5 - 26.0', '10.0 - 10.2'],
      [42, 12, 9, '26.1 - 26.7', '10.3 - 10.5'],
    ],
  },
};

// foot length for one size; unisex shoes get a line for men and one for women
export const footLengths = (gender, size) =>
  chartsFor(gender).flatMap((chart) => {
    const row = chart.rows.find((r) => String(r[0]) === String(size));
    const label = gender === 'UNISEX' ? (chart === SIZE_CHARTS.MEN ? 'men' : 'women') : '';
    return row ? [{ label, cm: row[3], inch: row[4] }] : [];
  });

// the charts that apply to a product (none for kids yet)
export const chartsFor = (gender) =>
  gender === 'UNISEX' ? [SIZE_CHARTS.MEN, SIZE_CHARTS.WOMEN] : SIZE_CHARTS[gender] ? [SIZE_CHARTS[gender]] : [];
