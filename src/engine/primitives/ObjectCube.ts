import { boxGeometry, dims, ISO_U, pill, poly } from '../iso-math';
import type { MemoryMap, NodeDef } from '../types';

export function renderObjectCube(node: NodeDef, memory: MemoryMap): string {
  const [a, b, h] = dims(node);
  const g = boxGeometry(a, b, h);
  let s = '';
  s += `<ellipse class="shadow" cx="${(ISO_U * 0.32).toFixed(1)}" cy="${(ISO_U * 0.18).toFixed(1)}" rx="${((a + b) * ISO_U * 1.04).toFixed(1)}" ry="${((a + b) * ISO_U * 0.52).toFixed(1)}"/>`;
  s += poly(g.left, 'fl') + poly(g.right, 'fr') + poly(g.top, 'ft');

  if (node.memKey) {
    const { key, prefix } = node.memKey;
    const [val, status] = memory[key] ?? ['—', 'none'];
    const base = prefix.replace(/\s*·\s*$/, '').trim();
    const text = status === 'lost' ? `${base} · gone` : `${prefix}${val}`;
    s += pill(text, 0, -g.z - ((a + b) * ISO_U) / 2 - 14, status === 'lost' ? 'ghost' : '');
  }
  return s;
}
