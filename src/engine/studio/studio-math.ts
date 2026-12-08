import { esc, ISO_FS, ISO_U, type Pt } from '../iso-math';

const f = (n: number) => n.toFixed(1);

/**
 * Generates an SVG path for a rounded isometric diamond centered at (0, yOffset).
 * Half-extents (a, b) are in ISO_U units; r controls corner rounding fraction (0..0.35).
 */
export function roundedDiamondPath(a: number, b: number, yOffset = 0, r = 0.16): string {
  const N: Pt = [(-a + b) * ISO_U, ((-a - b) * ISO_U) / 2 + yOffset];
  const E: Pt = [(a + b) * ISO_U, ((a - b) * ISO_U) / 2 + yOffset];
  const S: Pt = [(a - b) * ISO_U, ((a + b) * ISO_U) / 2 + yOffset];
  const W: Pt = [(-a - b) * ISO_U, ((b - a) * ISO_U) / 2 + yOffset];

  const lerp = (p: Pt, q: Pt, t: number): Pt => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
  ];

  const pts = [N, E, S, W];
  const segs: string[] = [];
  for (let i = 0; i < 4; i++) {
    const prev = pts[(i + 3) % 4];
    const curr = pts[i];
    const next = pts[(i + 1) % 4];
    const pIn = lerp(curr, prev, r);
    const pOut = lerp(curr, next, r);
    if (i === 0) segs.push(`M${f(pIn[0])},${f(pIn[1])}`);
    else segs.push(`L${f(pIn[0])},${f(pIn[1])}`);
    segs.push(`Q${f(curr[0])},${f(curr[1])} ${f(pOut[0])},${f(pOut[1])}`);
  }
  segs.push('Z');
  return segs.join(' ');
}

/**
 * Builds the extruded outer silhouette (top N->E -> E_bot -> S_bot -> W_bot -> W_top -> N)
 * with smooth rounded isometric corners for a 7-layer molded plinth.
 */
export function roundedPlinthGeometry(a: number, b: number, h: number, r = 0.16) {
  const z = h * ISO_U;
  const N0: Pt = [(-a + b) * ISO_U, ((-a - b) * ISO_U) / 2];
  const E0: Pt = [(a + b) * ISO_U, ((a - b) * ISO_U) / 2];
  const S0: Pt = [(a - b) * ISO_U, ((a + b) * ISO_U) / 2];
  const W0: Pt = [(-a - b) * ISO_U, ((b - a) * ISO_U) / 2];
  const up = (p: Pt): Pt => [p[0], p[1] - z];

  const Nt = up(N0);
  const Et = up(E0);
  const St = up(S0);
  const Wt = up(W0);

  const lerp = (p: Pt, q: Pt, t: number): Pt => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
  ];

  // Outer silhouette around the entire 3D prism (no interior vertical stroke!)
  const nIn = lerp(Nt, Wt, r);
  const nOut = lerp(Nt, Et, r);
  const eIn = lerp(Et, Nt, r);
  const eBotIn = lerp(E0, S0, r);
  const sIn = lerp(S0, E0, r);
  const sOut = lerp(S0, W0, r);
  const wBotIn = lerp(W0, S0, r);
  const wOut = lerp(Wt, Nt, r);

  const outerSilhouette = [
    `M${f(nIn[0])},${f(nIn[1])}`,
    `Q${f(Nt[0])},${f(Nt[1])} ${f(nOut[0])},${f(nOut[1])}`,
    `L${f(eIn[0])},${f(eIn[1])}`,
    `Q${f(Et[0])},${f(Et[1])} ${f(Et[0])},${f(Et[1] + 2)}`,
    `L${f(E0[0])},${f(E0[1] - 2)}`,
    `Q${f(E0[0])},${f(E0[1])} ${f(eBotIn[0])},${f(eBotIn[1])}`,
    `L${f(sIn[0])},${f(sIn[1])}`,
    `Q${f(S0[0])},${f(S0[1])} ${f(sOut[0])},${f(sOut[1])}`,
    `L${f(wBotIn[0])},${f(wBotIn[1])}`,
    `Q${f(W0[0])},${f(W0[1])} ${f(W0[0])},${f(W0[1] - 2)}`,
    `L${f(Wt[0])},${f(Wt[1] + 2)}`,
    `Q${f(Wt[0])},${f(Wt[1])} ${f(wOut[0])},${f(wOut[1])}`,
    'Z',
  ].join(' ');

  // Side skirt only (W_top -> S_top -> E_top -> E_bot -> S_bot -> W_bot)
  const sTopIn = lerp(St, Wt, r);
  const sTopOut = lerp(St, Et, r);
  const sideBody = [
    `M${f(Wt[0])},${f(Wt[1])}`,
    `L${f(sTopIn[0])},${f(sTopIn[1])}`,
    `Q${f(St[0])},${f(St[1])} ${f(sTopOut[0])},${f(sTopOut[1])}`,
    `L${f(Et[0])},${f(Et[1])}`,
    `L${f(E0[0])},${f(E0[1] - 1.5)}`,
    `Q${f(E0[0])},${f(E0[1])} ${f(eBotIn[0])},${f(eBotIn[1])}`,
    `L${f(sIn[0])},${f(sIn[1])}`,
    `Q${f(S0[0])},${f(S0[1])} ${f(sOut[0])},${f(sOut[1])}`,
    `L${f(wBotIn[0])},${f(wBotIn[1])}`,
    `Q${f(W0[0])},${f(W0[1])} ${f(W0[0])},${f(W0[1] - 1.5)}`,
    'Z',
  ].join(' ');

  // Right-half ambient shading wedge (S_top -> E_top -> E_bot -> S_bot)
  const rightShade = [
    `M${f(St[0])},${f(St[1])}`,
    `L${f(Et[0])},${f(Et[1])}`,
    `L${f(E0[0])},${f(E0[1] - 1.5)}`,
    `Q${f(E0[0])},${f(E0[1])} ${f(eBotIn[0])},${f(eBotIn[1])}`,
    `L${f(sIn[0])},${f(sIn[1])}`,
    `Q${f(S0[0])},${f(S0[1])} ${f(S0[0])},${f(S0[1])}`,
    'Z',
  ].join(' ');

  // Front V bevel edge (W_top -> S_top -> E_top) for specular highlight + underside crease
  const wLip = lerp(Wt, St, 0.08);
  const eLip = lerp(Et, St, 0.08);
  const frontLip = [
    `M${f(wLip[0])},${f(wLip[1])}`,
    `L${f(sTopIn[0])},${f(sTopIn[1])}`,
    `Q${f(St[0])},${f(St[1])} ${f(sTopOut[0])},${f(sTopOut[1])}`,
    `L${f(eLip[0])},${f(eLip[1])}`,
  ].join(' ');

  const topFace = roundedDiamondPath(a, b, -z, r);
  const topHighlight = roundedDiamondPath(a * 0.72, b * 0.72, -z, r);
  const baseFootprint = roundedDiamondPath(a, b, 0, r);
  const activeRingPath = roundedDiamondPath(a * 1.18, b * 1.18, 2, r);

  return {
    outerSilhouette,
    sideBody,
    rightShade,
    frontLip,
    topFace,
    topHighlight,
    baseFootprint,
    activeRingPath,
    S: S0,
    W: W0,
    E: E0,
    St,
    z,
  };
}

/**
 * 3D tactile double-rect SVG pill matching designedtoscale.app:
 * a crisp dark offset shadow rect (+2.2px down) behind the warm parchment/tinted pill.
 */
export function studioPill(text: string, x: number, y: number, cls = ''): string {
  const w = text.length * ISO_FS * 0.62 + 18;
  const h = ISO_FS + 10.5;
  const rx = h / 2;
  return (
    `<g class="pl st-pl ${cls}" transform="translate(${f(x)},${f(y)})">` +
    `<rect class="pl-sh" x="${f(-w / 2 + 1)}" y="${f(-h / 2 + 2.3)}" width="${f(w)}" height="${f(h)}" rx="${f(rx)}"/>` +
    `<rect class="pl-bg" x="${f(-w / 2)}" y="${f(-h / 2)}" width="${f(w)}" height="${f(h)}" rx="${f(rx)}"/>` +
    `<text y=".6" style="font-size:${ISO_FS}px">${esc(text)}</text>` +
    `</g>`
  );
}
