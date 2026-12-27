// Pixel-art sprites drawn as SVG from character grids. '.' is transparent.

export function sprite(rows, palette, scale = 4, title = '', className = '') {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let run = 1;
      while (row[x + run] === ch) run++;
      if (ch !== '.' && palette[ch]) rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${palette[ch]}"/>`;
      x += run;
    }
  });
  const label = title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"';
  return `<svg class="px ${className}" ${label} viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
}

const INK = '#1b1036';

export const ICONS = {
  pencil: [
    '......KK',
    '.....KKK',
    '....KKK.',
    '...KKK..',
    '..KKK...',
    '.KKK....',
    'KK......',
    'K.......',
  ],
  mic: [
    '...KK...',
    '..KKKK..',
    '..KWKK..',
    '..KKKK..',
    'K.KKKK.K',
    'K.KKKK.K',
    '.K.KK.K.',
    '..KKKK..',
    '...KK...',
    '..KKKK..',
  ],
  headphones: [
    '..KKKKKK..',
    '.KK....KK.',
    'KK......KK',
    'K........K',
    'KKK....KKK',
    'KKK....KKK',
    'KKK....KKK',
    'KKK....KKK',
  ],
  play: [
    'KK.....',
    'KKKK...',
    'KKKKKK.',
    'KKKKKKK',
    'KKKKKK.',
    'KKKK...',
    'KK.....',
  ],
  pause: [
    'KKK.KKK',
    'KKK.KKK',
    'KKK.KKK',
    'KKK.KKK',
    'KKK.KKK',
    'KKK.KKK',
    'KKK.KKK',
  ],
  stop: [
    'KKKKKK',
    'KKKKKK',
    'KKKKKK',
    'KKKKKK',
    'KKKKKK',
    'KKKKKK',
  ],
  speaker: [
    '...K....',
    '..KK..K.',
    'KKKK...K',
    'KKKK.K.K',
    'KKKK.K.K',
    'KKKK...K',
    '..KK..K.',
    '...K....',
  ],
  dice: [
    'KKKKKKK',
    'K.....K',
    'K.K...K',
    'K..K..K',
    'K...K.K',
    'K.....K',
    'KKKKKKK',
  ],
  edit: [
    '.....KK',
    '....K.K',
    '...K.K.',
    '..K.K..',
    '.K.K...',
    'KKK....',
    'KK.....',
  ],
  gear: [
    '...KK...',
    '.K.KK.K.',
    '..KKKK..',
    'KKK..KKK',
    'KKK..KKK',
    '..KKKK..',
    '.K.KK.K.',
    '...KK...',
  ],
  heart: [
    '.RR.RR.',
    'RWRRRRR',
    'RRRRRRR',
    '.RRRRR.',
    '..RRR..',
    '...R...',
  ],
  coin: [
    'KKKKKKKK',
    'KYYYYYYK',
    'KYYOOYYK',
    'KYYOOYYK',
    'KYYOOYYK',
    'KYYOOYYK',
    'KYYYYYYK',
    'KKKKKKKK',
  ],
};

export function icon(name, scale = 4, color = INK) {
  return sprite(ICONS[name], { K: color, W: '#ffffff', R: '#ff5f7e', Y: '#ffd93d', O: '#f2a516' }, scale);
}

const FLAGS = {
  es: ['RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR'],
  fr: Array(8).fill('BBBBWWWWRRRR'),
  de: ['KKKKKKKKKKKK', 'KKKKKKKKKKKK', 'KKKKKKKKKKKK', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY'],
  it: Array(8).fill('GGGGWWWWRRRR'),
  pt: ['GGGGRRRRRRRR', 'GGGGRRRRRRRR', 'GGGYYRRRRRRR', 'GGYRRYRRRRRR', 'GGYRRYRRRRRR', 'GGGYYRRRRRRR', 'GGGGRRRRRRRR', 'GGGGRRRRRRRR'],
  en: ['BBBBBWRWBBBB', 'BBBBBWRWBBBB', 'WWWWWWRWWWWW', 'RRRRRRRRRRRR', 'WWWWWWRWWWWW', 'BBBBBWRWBBBB', 'BBBBBWRWBBBB', 'BBBBBWRWBBBB'],
  nl: ['RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB'],
  pl: ['WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR'],
  tr: ['RRRRRRRRRRRR', 'RRRWWWRRRRRR', 'RRWWRRRRWRRR', 'RRWRRRRWWWRR', 'RRWRRRRRWRRR', 'RRWWRRRRRRRR', 'RRRWWWRRRRRR', 'RRRRRRRRRRRR'],
  ru: ['WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR'],
  uk: ['BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY'],
  zh: ['RRRRRRRRRRRR', 'RRYRRYRRRRRR', 'RYYYRRYRRRRR', 'RRYRRRYRRRRR', 'RYRYRYRRRRRR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR'],
  ja: ['WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'WWWWRRRRWWWW', 'WWWRRRRRRWWW', 'WWWRRRRRRWWW', 'WWWWRRRRWWWW', 'WWWWWWWWWWWW', 'WWWWWWWWWWWW'],
  ko: ['WWWWWWWWWWWW', 'WKWWWWWWWWKW', 'WWKWRRRRWKWW', 'WWWRRRRRBWWW', 'WWWRBBBBBWWW', 'WWKWBBBBWKWW', 'WKWWWWWWWWKW', 'WWWWWWWWWWWW'],
};
const FLAG_COLORS = { R: '#e8394a', Y: '#ffd93d', B: '#2a5bd7', W: '#ffffff', K: '#1b1036', G: '#1f9e4f' };

export function flag(code, scale = 5) {
  return sprite(FLAGS[code] ?? FLAGS.es, FLAG_COLORS, scale, '', 'flag');
}

// ---- Cats ----
const CAT_BASE = [
  '..OOO..........OOO..',
  '..OPO..........OPO..',
  '..OOOOOOOOOOOOOOOO..',
  '.OOOOOOOOOOOOOOOOOO.',
  '.OOO111OOOOOO111OOO.',
  '.OOO222OOOOOO222OOO.',
  '.OOOOOOOOPPOOOOOOOO.',
  'KKKOOOOOOMMOOOOOOKKK',
  '.OOOOOOOOOOOOOOOOOO.',
  '..OOOOOOOOOOOOOOOO..',
  '....OOOOOOOOOOOO....',
];

// Eye rows (3 px wide); '.' means fur colour.
const EYES = {
  idle: ['.W.', '.K.'],
  happy: ['.K.', 'K.K'],
  sad: ['.K.', '.T.'],
  think: ['.K.', '.W.'],
};
const MOUTHS = { idle: 'OO', happy: 'KK', sad: 'OO', think: 'OO' };

export const CAT_COATS = {
  orange: { O: '#ff9f1c', P: '#ff7eb6' },
  grey: { O: '#d3d3e6', P: '#ff7eb6' },
  cream: { O: '#ffe7b8', P: '#ff7eb6', H: '#ff5fa2' },
};

export function cat(coat = 'orange', mood = 'idle', scale = 9, headphones = false) {
  const [e1, e2] = EYES[mood] ?? EYES.idle;
  let rows = CAT_BASE.map((row) => row
    .replace(/111/g, e1.replace(/\./g, 'O'))
    .replace(/222/g, e2.replace(/\./g, 'O'))
    .replace('MM', MOUTHS[mood] ?? 'OO'));
  if (headphones) {
    rows = rows.map((row, y) => {
      if (y === 2) return '..HHHHHHHHHHHHHHHH..';
      if (y >= 4 && y <= 7) return `H${row.slice(1, 19)}H`;
      return row;
    });
  }
  return sprite(rows, { ...CAT_COATS[coat], K: INK, W: '#ffffff', T: '#4cc9f0' }, scale, 'cat mascot');
}
