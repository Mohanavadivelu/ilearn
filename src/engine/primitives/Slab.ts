import { boxGeometry, dims, ISO_U, pill, poly } from '../iso-math';
import type { MemoryMap, NodeDef } from '../types';

export function renderSlab(id: string, node: NodeDef, memory: MemoryMap): string {
  const [a, b, h] = dims(node);
  const g = boxGeometry(a, b, h);
  let s = '';
  s += `<ellipse class="shadow" cx="${(ISO_U * 0.32).toFixed(1)}" cy="${(ISO_U * 0.18).toFixed(1)}" rx="${((a + b) * ISO_U * 1.04).toFixed(1)}" ry="${((a + b) * ISO_U * 0.52).toFixed(1)}"/>`;
  s += poly(g.left, 'fl') + poly(g.right, 'fr') + poly(g.top, 'ft');

  let label = node.label ?? '';
  if (id === 'app') {
    const [val, status] = memory.pid ?? ['12034', 'kept'];
    label = status === 'lost' ? 'process killed' : `app process · pid ${val}`;
  } else if (id === 'sys') {
    label = 'system_server';
  }

  const isSouth = node.labelPos === 's';
  const isSW = node.labelPos === 'sw';
  const mx = isSouth ? g.S[0] : isSW ? (g.W[0] + g.S[0]) / 2 - 10 : (g.W[0] + g.S[0]) / 2 - 12;
  const my = isSouth ? g.S[1] + 16 : isSW ? (g.W[1] + g.S[1]) / 2 + 18 : (g.W[1] + g.S[1]) / 2 + 17;
  const isGhost = id === 'app' && memory.pid?.[1] === 'lost';
  if (label) s += pill(label, mx, my, isGhost ? 'ghost' : '');
  return s;
}
