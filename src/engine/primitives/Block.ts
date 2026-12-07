import { boxGeometry, dims, ISO_U, pill, poly } from '../iso-math';
import type { NodeDef } from '../types';

export function renderBlock(node: NodeDef): string {
  const [a, b, h] = dims(node);
  const g = boxGeometry(a, b, h);
  let s = '';
  s += `<ellipse class="glow" cx="0" cy="${(-g.z / 2).toFixed(1)}" rx="${((a + b) * ISO_U * 1.65).toFixed(1)}" ry="${((a + b) * ISO_U * 1.15).toFixed(1)}"/>`;
  s += `<ellipse class="shadow" cx="${(ISO_U * 0.32).toFixed(1)}" cy="${(ISO_U * 0.18).toFixed(1)}" rx="${((a + b) * ISO_U * 1.04).toFixed(1)}" ry="${((a + b) * ISO_U * 0.52).toFixed(1)}"/>`;
  s += poly(g.left, 'fl') + poly(g.right, 'fr') + poly(g.top, 'ft');

  if (node.label) {
    if (!node.tag) s += pill(node.label, g.S[0], g.S[1] + 6, 'state');
    else if (node.tag === 'top') s += pill(node.label, 0, -g.z - ((a + b) * ISO_U) / 2 - 15, 'state');
    else if (node.tag === 'bot') s += pill(node.label, g.S[0], g.S[1] + 16, 'state');
    else if (node.tag === 'right') s += pill(node.label, g.E[0] + 66, -g.z * 0.45, 'state');
  }
  return s;
}
