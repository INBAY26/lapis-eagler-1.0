import { useId } from 'react';

export function Gem({ size = 36, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
    >
      <defs>
        <linearGradient id={`gem-a-${id}`} x1="20" y1="3" x2="20" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9db4ff" />
          <stop offset="0.45" stopColor="#5077ff" />
          <stop offset="1" stopColor="#1c33a8" />
        </linearGradient>
        <linearGradient id={`gem-b-${id}`} x1="6" y1="11" x2="20" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3f66ff" />
          <stop offset="1" stopColor="#172b8a" />
        </linearGradient>
      </defs>
      <path d="M20 2.5 35.5 10.5v19L20 37.5 4.5 29.5v-19L20 2.5Z" fill={`url(#gem-b-${id})`} />
      <path d="M20 2.5 35.5 10.5 20 18.5 4.5 10.5 20 2.5Z" fill={`url(#gem-a-${id})`} />
      <path d="M20 18.5 35.5 10.5v19L20 37.5v-19Z" fill="#2a46c4" />
      <path d="M4.5 10.5 20 18.5v19L4.5 29.5v-19Z" fill="#1a2f9a" />
      <path d="M20 2.5v16M4.5 10.5l15.5 8 15.5-8" stroke="#d6e2ff" strokeOpacity="0.55" strokeWidth="0.8" />
      <path d="M13 8.5 20 12l7-3.5" stroke="#e5edff" strokeOpacity="0.4" strokeWidth="0.8" />
    </svg>
  );
}

export interface SkinPalette {
  hood: string;
  hoodDark: string;
  skin: string;
  hair: string;
  pants: string;
  shoe: string;
  eye: string;
}

const PALETTES: SkinPalette[] = [
  {
    hood: '#2f56dd',
    hoodDark: '#1b3390',
    skin: '#d9a877',
    hair: '#241a16',
    pants: '#26334f',
    shoe: '#080d18',
    eye: '#172041',
  },
  {
    hood: '#1f8a9e',
    hoodDark: '#11606f',
    skin: '#c58a5d',
    hair: '#1a1210',
    pants: '#20313c',
    shoe: '#08111a',
    eye: '#122530',
  },
  {
    hood: '#6a45c8',
    hoodDark: '#452a8d',
    skin: '#e0b285',
    hair: '#2a1c14',
    pants: '#30294b',
    shoe: '#0d0918',
    eye: '#231a3a',
  },
  {
    hood: '#3c7f5c',
    hoodDark: '#245840',
    skin: '#c98d64',
    hair: '#1b1411',
    pants: '#24382d',
    shoe: '#0a120e',
    eye: '#15251c',
  },
];

function hashName(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return hash;
}

export function skinPaletteFor(name: string): SkinPalette {
  // The default profile wears the flagship lapis set.
  if (!name || name.toLowerCase() === 'lapisplayer') return PALETTES[0];
  return PALETTES[hashName(name) % PALETTES.length];
}

function paletteFor(name: string) {
  return skinPaletteFor(name);
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const palette = paletteFor(name || 'player');
  const pixels: Array<[number, number, number, number, string]> = [
    [0, 0, 8, 2, palette.hair],
    [0, 2, 1, 3, palette.hair],
    [7, 2, 1, 3, palette.hair],
    [1, 2, 6, 3, palette.skin],
    [1, 5, 2, 1, '#f2ecd9'],
    [5, 5, 2, 1, '#f2ecd9'],
    [2, 5, 1, 1, '#172041'],
    [6, 5, 1, 1, '#172041'],
    [3, 7, 2, 1, '#a76f4d'],
    [0, 8, 8, 4, palette.hood],
    [0, 8, 8, 1, palette.hoodDark],
    [2, 9, 4, 2, palette.hoodDark],
  ];
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 8 12"
      shapeRendering="crispEdges"
      style={{ borderRadius: Math.max(6, size * 0.22), display: 'block' }}
    >
      <rect width="8" height="12" fill="#0a1020" />
      {pixels.map(([x, y, w, h, fill], index) => (
        <rect key={index} x={x} y={y} width={w} height={h} fill={fill} />
      ))}
    </svg>
  );
}
