import type { LinkDef, NodeDef, PhoneOrientation, PortName } from './types';

export const STAGE_W = 960;
export const STAGE_H = 490;
export const STAGE_VIEWBOX = '0 -28 960 526';
export const ISO_U = 38;
export const ISO_FS = 11.5;

export type Pt = [number, number];

export function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[c] ?? c;
  });
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function fmtPt(x: number, y: number): string {
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

export function poly(pts: Pt[], cls: string): string {
  return `<polygon class="${cls}" points="${pts.map((p) => fmtPt(p[0], p[1])).join(' ')}"/>`;
}

export function dims(n: NodeDef): [number, number, number] {
  if (n.kind === 'slab') return [n.a ?? 1, n.b ?? 1, 0.24];
  if (n.kind === 'obj') return [0.34, 0.34, 0.66];
  return [n.a ?? 0.6, n.b ?? 0.6, n.h ?? 0.8];
}

export function phoneDims(orient: PhoneOrientation) {
  return orient === 'p'
    ? { wp: 1.75, hp: 3.25, PW: 100, PH: 184 }
    : { wp: 3.25, hp: 1.75, PW: 184, PH: 100 };
}

export function anchor(
  nodes: Record<string, NodeDef>,
  id: string,
  orient: PhoneOrientation,
): Pt {
  const n = nodes[id];
  if (n.on) {
    const parent = anchor(nodes, n.on, orient);
    const off = n.off ?? [0, 0];
    return [
      parent[0] + (off[0] - off[1]) * ISO_U,
      parent[1] + ((off[0] + off[1]) * ISO_U) / 2 - 0.24 * ISO_U,
    ];
  }
  const at = n.at ?? [0.5, 0.5];
  const shiftX = n.kind === 'phone' && orient !== 'p' ? 0.85 * ISO_U : 0;
  const shiftY = n.kind === 'phone' && orient !== 'p' ? 0.6 * ISO_U : 0;
  return [at[0] * STAGE_W - shiftX, at[1] * STAGE_H - shiftY];
}

export function depth(
  nodes: Record<string, NodeDef>,
  id: string,
  orient: PhoneOrientation,
): number {
  const n = nodes[id];
  return n.on
    ? depth(nodes, n.on, orient) + 1000 + anchor(nodes, id, orient)[1]
    : anchor(nodes, id, orient)[1];
}

export function boxGeometry(a: number, b: number, h: number) {
  const z = h * ISO_U;
  const Nn: Pt = [(-a + b) * ISO_U, ((-a - b) * ISO_U) / 2];
  const E: Pt = [(a + b) * ISO_U, ((a - b) * ISO_U) / 2];
  const Sv: Pt = [(a - b) * ISO_U, ((a + b) * ISO_U) / 2];
  const Wv: Pt = [(-a - b) * ISO_U, ((b - a) * ISO_U) / 2];
  const up = (p: Pt): Pt => [p[0], p[1] - z];

  return {
    top: [up(Nn), up(E), up(Sv), up(Wv)] as Pt[],
    left: [up(Wv), up(Sv), Sv, Wv] as Pt[],
    right: [up(Sv), up(E), E, Sv] as Pt[],
    S: Sv,
    W: Wv,
    E,
    z,
  };
}

export function port(
  nodes: Record<string, NodeDef>,
  id: string,
  p: PortName,
  orient: PhoneOrientation,
): Pt {
  const n = nodes[id];
  const A = anchor(nodes, id, orient);
  if (n.kind === 'phone') {
    const d = phoneDims(orient);
    if (p === 'edge') {
      return [
        A[0] - (d.wp / 2) * ISO_U - 4,
        A[1] - (d.wp / 4) * ISO_U - d.hp * ISO_U * 0.52,
      ];
    }
    return [A[0], A[1] - (d.hp * ISO_U) / 2];
  }
  const [a0, b0, h0] = dims(n);
  const a = a0 * ISO_U;
  const b = b0 * ISO_U;
  const h = h0 * ISO_U;
  if (n.kind === 'slab') {
    if (p === 'right') return [A[0] + (a + b) * 0.85, A[1] + ((a - b) / 2) * 0.85 - h];
    if (p === 'left') return [A[0] - (a + b) * 0.85, A[1] + ((b - a) / 2) * 0.85 - h];
    if (p === 'front') return [A[0] + (a - b) * 0.8, A[1] + ((a + b) / 2) * 0.8 - h];
    if (p === 'top') return [A[0], A[1] - h];
    return A;
  }
  if (n.kind === 'obj') {
    if (p === 'right') return [A[0] + (a + b) * 0.95, A[1] - h * 0.45];
    if (p === 'left') return [A[0] - (a + b) * 0.95, A[1] - h * 0.45];
    if (p === 'front') return [A[0], A[1] + (a + b) * 0.45];
    if (p === 'top') return [A[0], A[1] - h - 10];
    return A;
  }
  if (p === 'top') return [A[0], A[1] - h - 18];
  if (p === 'front') return [A[0] + (a - b) * 0.65, A[1] + (a + b) * 0.45 - h * 0.25];
  if (p === 'left') return [A[0] - (a + b) * 0.92, A[1] + (b - a) * 0.25 - h * 0.35];
  if (p === 'right') return [A[0] + (a + b) * 0.96, A[1] + (a - b) * 0.25 - h * 0.35];
  return A;
}

export function pill(text: string, x: number, y: number, cls = ''): string {
  const w = text.length * ISO_FS * 0.62 + 16;
  const h = ISO_FS + 10;
  return `<g class="pl ${cls}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}"/><text y=".5" style="font-size:${ISO_FS}px">${esc(text)}</text></g>`;
}

export function linkPath(
  nodes: Record<string, NodeDef>,
  link: LinkDef,
  orient: PhoneOrientation,
): string {
  const na = nodes[link.a];
  const nb = nodes[link.b];
  let A = port(nodes, link.a, link.ap, orient);
  let B = port(nodes, link.b, link.bp, orient);

  // Clean perimeter-shoulder ports for block-to-block lifecycle transitions so arrows NEVER stab top props, walls, or state pills
  if (na?.kind === 'block' && nb?.kind === 'block') {
    const aPos = anchor(nodes, link.a, orient);
    const bPos = anchor(nodes, link.b, orient);
    const [aa, ab, ah] = dims(na);
    const [ba, bb, bh] = dims(nb);

    if (link.kind === 'up' && link.ap === 'top' && link.bp === 'top') {
      // Exit right-rear shoulder above top face, arrive cleanly at left-rear shoulder above target top face
      A = [aPos[0] + aa * ISO_U * 0.58, aPos[1] - ah * ISO_U - aa * ISO_U * 0.42 - 14];
      B = [bPos[0] - bb * ISO_U * 0.58, bPos[1] - bh * ISO_U - bb * ISO_U * 0.42 - 14];
    } else if (link.kind === 'dn' && link.ap === 'left' && link.bp === 'right') {
      // Clean lower return rail routed cleanly BELOW the state pills (zero pill occlusion!)
      A = [aPos[0] - 10, aPos[1] + (aa + ab) * ISO_U * 0.5 + 24];
      B = [bPos[0] + 10, bPos[1] + (ba + bb) * ISO_U * 0.5 + 24];
    }
  }

  // Slight trim so arrowheads stop cleanly outside target perimeter
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const dist = Math.hypot(dx, dy) || 1;
  const trim = link.kind === 'io' ? 4 : 3;
  const Bx = B[0] - (dx / dist) * trim;
  const By = B[1] - (dy / dist) * trim;

  const C: Pt = [(A[0] + Bx) / 2, (A[1] + By) / 2 + link.bend * 1.85];
  return `M${fmtPt(A[0], A[1])} Q${fmtPt(C[0], C[1])} ${fmtPt(Bx, By)}`;
}
