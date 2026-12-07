import type { MemoryMap, NodeDef, PhoneOrientation, PhoneScreen } from '../types';
import { renderBlock } from './Block';
import { renderObjectCube } from './ObjectCube';
import { renderPhone } from './Phone';
import { renderSlab } from './Slab';

export interface RenderContext {
  memory: MemoryMap;
  screen: PhoneScreen;
  orient: PhoneOrientation;
}

export function renderPrimitive(id: string, node: NodeDef, ctx: RenderContext): string {
  switch (node.kind) {
    case 'phone':
      return renderPhone(ctx.screen, ctx.orient);
    case 'slab':
      return renderSlab(id, node, ctx.memory);
    case 'obj':
      return renderObjectCube(node, ctx.memory);
    case 'block':
    default:
      return renderBlock(node);
  }
}
