import { ISO_U } from '../iso-math';
import type { ColorTone, LinkKind } from '../types';

const TONES: ColorTone[] = ['mint', 'rose', 'lilac', 'sky', 'butter', 'peach', 'stone'];

const MARKER_COLORS: Record<LinkKind, string> = {
  up: 'var(--mint-d)',
  dn: 'var(--rose-d)',
  new: 'var(--lilac-d)',
  bun: 'var(--lilac-d)',
  kill: 'var(--butter-d)',
  ipc: 'var(--peach-d)',
  io: 'var(--mut)',
  feed: 'var(--mut)',
};

export function buildStudioDefs(): string {
  const toneGrads = TONES.map(
    (t) =>
      `<linearGradient id="st-top-${t}" x1="0" y1="0" x2=".38" y2="1">` +
      `<stop offset="0%" style="stop-color:color-mix(in srgb,var(--${t}) 78%,#ffffff)"/>` +
      `<stop offset="100%" style="stop-color:var(--${t})"/>` +
      `</linearGradient>` +
      `<linearGradient id="st-side-${t}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" style="stop-color:color-mix(in srgb,var(--${t}) 84%,var(--shade))"/>` +
      `<stop offset="100%" style="stop-color:color-mix(in srgb,var(--${t}) 68%,var(--shade))"/>` +
      `</linearGradient>`,
  ).join('');

  const markers = Object.entries(MARKER_COLORS)
    .map(
      ([k, c]) =>
        `<marker id="sm-${k}" viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto" markerUnits="strokeWidth">` +
        `<path d="M1.2 1.6L8.8 5L1.2 8.4Z" style="fill:${c}" stroke="var(--ink)" stroke-width=".9" stroke-linejoin="round"/>` +
        `</marker>`,
    )
    .join('');

  return (
    // Crisp 2:1 isometric diamond grid + studio spotlight elliptical mask
    `<pattern id="st-grid" width="${ISO_U}" height="${ISO_U / 2}" patternUnits="userSpaceOnUse">` +
    `<path d="M0 ${ISO_U / 4}L${ISO_U / 2} 0L${ISO_U} ${ISO_U / 4}L${ISO_U / 2} ${ISO_U / 2}Z" fill="none" stroke="var(--st-grid-stroke)" stroke-width=".85"/>` +
    `</pattern>` +
    `<radialGradient id="st-grid-fade" cx="50%" cy="50%" r="54%" gradientTransform="translate(0 .14) scale(1 .72)">` +
    `<stop offset="0%" stop-color="#fff" stop-opacity="1"/>` +
    `<stop offset="48%" stop-color="#fff" stop-opacity=".92"/>` +
    `<stop offset="82%" stop-color="#fff" stop-opacity=".28"/>` +
    `<stop offset="100%" stop-color="#fff" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<mask id="st-grid-mask"><rect x="0" y="-28" width="960" height="526" fill="url(#st-grid-fade)"/></mask>` +
    // Subtle studio overhead pool of light
    `<radialGradient id="st-spotlight" cx="50%" cy="46%" r="56%">` +
    `<stop offset="0%" style="stop-color:var(--st-spot-in)" stop-opacity="1"/>` +
    `<stop offset="100%" style="stop-color:var(--st-spot-out)" stop-opacity="0"/>` +
    `</radialGradient>` +
    // Warm blurred contact shadow filters (lg for tall blocks, md for cylinders/objects, sm for top cushion)
    `<filter id="st-blur-lg" x="-45%" y="-45%" width="190%" height="190%"><feGaussianBlur stdDeviation="5.5"/></filter>` +
    `<filter id="st-blur-md" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.4"/></filter>` +
    `<filter id="st-blur-sm" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.0"/></filter>` +
    // Cylindrical specular sheen (for ViewModel capsule / vaulted memory objects)
    `<linearGradient id="st-cyl-sheen" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0%" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="28%" stop-color="#fff" stop-opacity=".42"/>` +
    `<stop offset="56%" stop-color="#fff" stop-opacity=".06"/>` +
    `<stop offset="100%" stop-color="#2b1e10" stop-opacity=".14"/>` +
    `</linearGradient>` +
    // Molded cream device pad gradients
    `<linearGradient id="st-pad-top" x1="0" y1="0" x2=".35" y2="1">` +
    `<stop offset="0%" style="stop-color:var(--st-pad-t1)"/>` +
    `<stop offset="100%" style="stop-color:var(--st-pad-t2)"/>` +
    `</linearGradient>` +
    `<linearGradient id="st-pad-side" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" style="stop-color:var(--st-pad-s1)"/>` +
    `<stop offset="100%" style="stop-color:var(--st-pad-s2)"/>` +
    `</linearGradient>` +
    // Glass sheen for smartphone screen
    `<linearGradient id="st-glass" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="#fff" stop-opacity=".22"/>` +
    `<stop offset="45%" stop-color="#fff" stop-opacity=".04"/>` +
    `<stop offset="46%" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="100%" stop-color="#fff" stop-opacity="0"/>` +
    `</linearGradient>` +
    toneGrads +
    markers
  );
}
