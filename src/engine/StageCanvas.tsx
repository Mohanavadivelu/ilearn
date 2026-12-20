'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/lib/icons';
import { StageClock, type LinkElements } from './clock';
import {
  anchor,
  depth,
  ISO_U,
  linkPath,
  pill,
  STAGE_VIEWBOX,
} from './iso-math';
import { renderPrimitive } from './primitives/registry';
import { buildStudioDefs } from './studio/studio-defs';
import { studioPill } from './studio/studio-math';
import {
  renderStudioBlock,
  renderStudioObject,
  renderStudioPhone,
  renderStudioSlab,
} from './studio/studio-props';
import type {
  FlowDef,
  HudMetric,
  LegendItem,
  LessonSpec,
  LinkKind,
  LogEntry,
  MemoryMap,
  NodeDef,
  PhoneOrientation,
  PhoneScreen,
  SequenceItem,
  StepSpec,
} from './types';

const NS = 'http://www.w3.org/2000/svg';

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

function formatTs(ms: number): string {
  const x = new Date(2026, 0, 1, 10, 24, 7, 0);
  x.setMilliseconds(ms);
  const hh = String(x.getHours()).padStart(2, '0');
  const mm = String(x.getMinutes()).padStart(2, '0');
  const ss = String(x.getSeconds()).padStart(2, '0');
  const mmm = String(x.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${mmm}`;
}

function getDefaultFlows(step: StepSpec, stateId: string): FlowDef[] {
  if (step.flows) return step.flows;
  if (step.layout === 'int') {
    return [
      { linkId: 'vs', cls: 'fr', rate: 0.85, speed: 72 },
      { linkId: 'inp', cls: 'in', rate: 0.55, speed: 72 },
    ];
  }
  if (step.layout === 'life') {
    if (stateId === 'resumed') {
      return [
        { linkId: 'io', cls: 'in', rate: 1.1, speed: 64 },
        { linkId: 'io', rev: true, cls: 'fr', rate: 1.65, speed: 82 },
      ];
    }
    if (stateId === 'started') {
      return [{ linkId: 'io', rev: true, cls: 'fr', rate: 1.65, speed: 82 }];
    }
  }
  return [];
}

function buildLifeHud(lesson: LessonSpec, stateId: string): HudMetric[] {
  const st = lesson.states[stateId] ?? Object.values(lesson.states)[0];
  if (!st) return [];
  const good = (v: 'Yes' | 'No') => (v === 'Yes' ? 'var(--mint-d)' : 'var(--rose-d)');
  const procColor: Record<string, string> = {
    Foreground: 'var(--mint-d)',
    Visible: 'var(--sky-d)',
    Cached: 'var(--butter-d)',
    Gone: 'var(--rose-d)',
  };
  return [
    { icon: 'layers', label: 'STATE', value: st.label, color: `var(--${st.tone}-d, var(--mut))` },
    { icon: 'eye', label: 'ON SCREEN', value: st.onScreen, color: good(st.onScreen) },
    { icon: 'hand', label: 'GETS INPUT', value: st.getsInput, color: good(st.getsInput) },
    { icon: 'cpu', label: 'PROCESS', value: st.process, color: procColor[st.process] ?? 'var(--mut)' },
  ];
}

function buildIntHud(vals: [string, string, string, string]): HudMetric[] {
  const [thr, ipc, q, st] = vals;
  const tc =
    thr === 'Main thread'
      ? 'var(--mint-d)'
      : thr === 'Binder thread'
        ? 'var(--peach-d)'
        : 'var(--butter-d)';
  const sc =
    st === 'RESUMED'
      ? 'var(--mint-d)'
      : st === 'STARTED'
        ? 'var(--sky-d)'
        : st === 'CREATED'
          ? 'var(--lilac-d)'
          : 'var(--mut)';
  return [
    { icon: 'cpu', label: 'THREAD', value: thr, color: tc },
    { icon: 'send', label: 'IPC', value: ipc, color: 'var(--peach-d)' },
    { icon: 'list', label: 'QUEUE', value: q, color: 'var(--sky-d)' },
    { icon: 'layers', label: 'ACTIVITY', value: st, color: sc },
  ];
}

function resolveLegend(lesson: LessonSpec, step: StepSpec): LegendItem[] {
  if (step.legend) return step.legend;
  if (lesson.legend) return lesson.legend;
  if (step.layout === 'int') {
    return [
      { kind: 'dot', color: 'var(--mint-d)', label: 'vsync signal' },
      { kind: 'dot', color: 'var(--peach-d)', label: 'input event' },
      { kind: 'line', color: 'var(--peach-d)', label: 'Binder IPC' },
      { kind: 'line', color: 'var(--mint-d)', label: 'main-thread dispatch' },
    ];
  }
  return [
    { kind: 'dot', color: 'var(--peach-d)', label: 'touch input' },
    { kind: 'dot', color: 'var(--mint-d)', label: 'frame drawn' },
    { kind: 'square', color: 'var(--lilac)', label: 'saved Bundle' },
    { kind: 'line', color: 'var(--mint-d)', label: 'to front' },
    { kind: 'line', color: 'var(--rose-d)', label: 'going away' },
    { kind: 'dotted', color: 'var(--lilac-d)', label: 'new instance' },
  ];
}

function renderNodeHtml(
  isStudio: boolean,
  id: string,
  def: NodeDef,
  ctx: { memory: MemoryMap; screen: PhoneScreen; orient: PhoneOrientation },
): string {
  if (!isStudio) return renderPrimitive(id, def, ctx);
  switch (def.kind) {
    case 'phone':
      return renderStudioPhone(ctx.screen, ctx.orient);
    case 'slab':
      return renderStudioSlab(id, def, ctx.memory);
    case 'obj':
      return renderStudioObject(id, def, ctx.memory);
    case 'block':
    default:
      return renderStudioBlock(id, def);
  }
}

function renderStudioFloorZones(lessonId: string, layout: StepSpec['layout']): string {
  if (layout === 'int') {
    return (
      `<g class="st-floor-zones">` +
      `<text class="st-floor-lbl" transform="matrix(1 .5 -1 .5 98 378)">SYSTEM PROCESS</text>` +
      `<text class="st-floor-lbl" transform="matrix(1 .5 -1 .5 640 426)">APP MAIN LOOPER</text>` +
      `</g>`
    );
  }
  if (lessonId === 'activity-lifecycle' || lessonId === 'fragment-lifecycle') {
    return (
      `<g class="st-floor-zones">` +
      // Architectural drafting surface mat under Process & Heap Memory (top deck)
      `<rect class="st-zone-mat" x="48" y="48" width="600" height="150" rx="18"/>` +
      `<text class="st-zone-tag" x="64" y="66">PROCESS &amp; HEAP MEMORY</text>` +
      // Architectural runway surface mat under Lifecycle Pipeline (lower track)
      `<rect class="st-zone-mat st-zone-mat--track" x="104" y="242" width="618" height="190" rx="18"/>` +
      `<line class="st-track-rail" x1="176" y1="331" x2="640" y2="331"/>` +
      `<text class="st-zone-tag" x="120" y="420">LIFECYCLE PIPELINE</text>` +
      `</g>`
    );
  }
  const labelMap: Record<string, string> = {
    services: 'EXECUTION PIPELINE',
    'broadcast-receivers': 'BROADCAST DISPATCH',
    'content-providers': 'CROSS-PROCESS IPC',
  };
  const lbl = labelMap[lessonId] ?? 'ANDROID WORKBENCH';
  return (
    `<g class="st-floor-zones">` +
    `<text class="st-floor-lbl" transform="matrix(1 .5 -1 .5 696 420)">${lbl}</text>` +
    `</g>`
  );
}

interface StageCanvasProps {
  lesson: LessonSpec;
  stepIndex: number;
  replayNonce: number;
  paused: boolean;
  speed: number;
  onTogglePause: () => void;
  onReplay: () => void;
  onCycleSpeed: () => void;
  onLogReset: () => void;
  onLogLine: (entry: LogEntry) => void;
  onLiveChange: (live: boolean) => void;
  onStepSequenceComplete: () => void;
}

export function StageCanvas({
  lesson,
  stepIndex,
  replayNonce,
  paused,
  speed,
  onTogglePause,
  onReplay,
  onCycleSpeed,
  onLogReset,
  onLogLine,
  onLiveChange,
  onStepSequenceComplete,
}: StageCanvasProps) {
  const isStudio = lesson.visualStyle === 'studio';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gFloorRef = useRef<SVGGElement | null>(null);
  const gNRef = useRef<SVGGElement | null>(null);
  const gLRef = useRef<SVGGElement | null>(null);
  const gPRef = useRef<SVGGElement | null>(null);
  const gFxRef = useRef<SVGGElement | null>(null);

  const nodeElsRef = useRef<Map<string, SVGGElement>>(new Map());
  const linkElsRef = useRef<Map<string, LinkElements>>(new Map());
  const clockRef = useRef<StageClock | null>(null);
  const runIdRef = useRef(0);
  const logSeqRef = useRef(0);
  const hasMountedRef = useRef(false);

  const callbacksRef = useRef({
    onLogReset,
    onLogLine,
    onLiveChange,
    onStepSequenceComplete,
  });
  callbacksRef.current = {
    onLogReset,
    onLogLine,
    onLiveChange,
    onStepSequenceComplete,
  };

  const step = lesson.steps[stepIndex] ?? lesson.steps[0];
  const [hud, setHud] = useState<HudMetric[]>(() =>
    step.initialHud
      ? step.initialHud
      : step.layout === 'int'
        ? buildIntHud(['system_server', 'Waiting', 'Idle', 'INITIALIZED'])
        : buildLifeHud(lesson, step.initialState),
  );
  const [tip, setTip] = useState<[string, string] | null>(null);
  const legend = useMemo(() => resolveLegend(lesson, step), [lesson, step]);

  // Mount SVG layers and rAF clock per lesson
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const defs = document.createElementNS(NS, 'defs');
    if (isStudio) {
      defs.innerHTML = buildStudioDefs();
    } else {
      defs.innerHTML =
        `<pattern id="grid" width="${2 * ISO_U}" height="${ISO_U}" patternUnits="userSpaceOnUse">` +
        `<path d="M0 ${ISO_U / 2}L${ISO_U} 0L${2 * ISO_U} ${ISO_U / 2}L${ISO_U} ${ISO_U}Z" fill="none" stroke="var(--grid)" stroke-width="1.15"/>` +
        `</pattern>` +
        `<radialGradient id="glow"><stop offset="0" stop-color="var(--mint-d)" stop-opacity=".55"/><stop offset="1" stop-color="var(--mint-d)" stop-opacity="0"/></radialGradient>` +
        Object.entries(MARKER_COLORS)
          .map(
            ([k, c]) =>
              `<marker id="m-${k}" viewBox="0 0 12 12" markerWidth="10" markerHeight="10" refX="9" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1.5L11 6L1 10.5Z" style="fill:${c}" stroke="var(--ink)" stroke-width="1"/></marker>`,
          )
          .join('');
    }

    const gFloor = document.createElementNS(NS, 'g');
    if (isStudio) {
      gFloor.innerHTML =
        `<rect x="-240" y="-240" width="1440" height="980" fill="url(#st-spotlight)"/>` +
        `<rect x="0" y="-28" width="960" height="526" fill="url(#st-grid)" mask="url(#st-grid-mask)"/>` +
        `<g class="st-zones-slot"></g>`;
    } else {
      const floor = document.createElementNS(NS, 'rect');
      floor.setAttribute('x', '-1000');
      floor.setAttribute('y', '-1000');
      floor.setAttribute('width', '3000');
      floor.setAttribute('height', '3000');
      floor.setAttribute('fill', 'url(#grid)');
      gFloor.appendChild(floor);
    }

    const gN = document.createElementNS(NS, 'g');
    const gL = document.createElementNS(NS, 'g');
    const gP = document.createElementNS(NS, 'g');
    const gFx = document.createElementNS(NS, 'g');

    svg.innerHTML = '';
    svg.append(defs, gFloor, gN, gL, gP, gFx);
    gFloorRef.current = gFloor;
    gNRef.current = gN;
    gLRef.current = gL;
    gPRef.current = gP;
    gFxRef.current = gFx;

    const handleMove = (e: PointerEvent) => {
      const target = e.target as Element | null;
      const nd = target?.closest('.nd') as SVGGElement | null;
      if (!nd?.dataset.id) {
        setTip(null);
        return;
      }
      const def = lesson.nodes[nd.dataset.id];
      if (def?.tooltip) setTip(def.tooltip);
    };
    const handleLeave = () => setTip(null);
    svg.addEventListener('pointermove', handleMove);
    svg.addEventListener('pointerleave', handleLeave);

    const spawnArrivalFx = (x: number, y: number, cls: LinkKind | 'bun') => {
      if (!isStudio || !gFxRef.current) return;
      const fx = document.createElementNS(NS, 'g');
      fx.setAttribute('class', `st-fx st-fx-${cls}`);
      fx.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      fx.innerHTML =
        `<path class="fx-ring" d="M0 -8 L15 0 L0 8 L-15 0 Z"/>` +
        `<circle class="fx-ring fx-ring-2" r="5"/>`;
      gFxRef.current.appendChild(fx);
      setTimeout(() => fx.remove(), 820);
    };

    const clock = new StageClock(
      () => gPRef.current,
      (id) => linkElsRef.current.get(id),
      spawnArrivalFx,
    );
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clock.start(reduced);
    clockRef.current = clock;

    return () => {
      svg.removeEventListener('pointermove', handleMove);
      svg.removeEventListener('pointerleave', handleLeave);
      clock.stop();
      clockRef.current = null;
      nodeElsRef.current.clear();
      linkElsRef.current.clear();
      hasMountedRef.current = false;
    };
  }, [isStudio, lesson]);

  useEffect(() => {
    if (clockRef.current) clockRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    if (clockRef.current) clockRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    const clock = clockRef.current;
    const gN = gNRef.current;
    const gL = gLRef.current;
    if (!clock || !gN || !gL) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animateEntrance = hasMountedRef.current && !reduced;
    hasMountedRef.current = true;

    const st = lesson.steps[stepIndex] ?? lesson.steps[0];
    const NE = nodeElsRef.current;
    const LE = linkElsRef.current;

    if (isStudio && gFloorRef.current) {
      const slot = gFloorRef.current.querySelector('.st-zones-slot');
      if (slot) slot.innerHTML = renderStudioFloorZones(lesson.id, st.layout);
    }

    clock.cancelAll();
    if (gFxRef.current) gFxRef.current.innerHTML = '';
    const myRun = ++runIdRef.current;

    let curState = st.initialState;
    let mem: MemoryMap = JSON.parse(JSON.stringify(st.initialMemory));
    let screen: PhoneScreen = st.initialScreen ?? 'home';
    let orient: PhoneOrientation = 'p';
    let intHudVals: [string, string, string, string] = [
      'system_server',
      'Waiting',
      'Idle',
      'INITIALIZED',
    ];
    let customHud: HudMetric[] | null = st.initialHud ? [...st.initialHud] : null;
    let activeFlows: FlowDef[] | null = st.flows ? [...st.flows] : null;

    const isHighlightedBlock = (id: string) => {
      if (st.highlightNodes?.includes(id)) return true;
      if (st.id === 'recap' && st.layout === 'life') {
        return ['init', 'created', 'started', 'resumed'].includes(id);
      }
      return id === curState;
    };

    const updateMemClasses = (id: string, el: SVGGElement) => {
      const def = lesson.nodes[id];
      if (!def) return;
      if (def.memKey) {
        const status = (mem[def.memKey.key] ?? ['', 'none'])[1];
        if (def.kind === 'obj') el.classList.toggle('hid', status === 'none');
        el.classList.toggle('gone', status === 'lost');
      } else if (id === 'app') {
        el.classList.toggle('gone', Boolean(mem.pid && mem.pid[1] === 'lost'));
      }
      if (def.kind === 'block') {
        el.classList.toggle('on', isHighlightedBlock(id));
      }
    };

    const drawNode = (id: string) => {
      const el = NE.get(id);
      const def = lesson.nodes[id];
      if (!el || !def) return;
      const A = anchor(lesson.nodes, id, orient);
      el.setAttribute('transform', `translate(${A[0].toFixed(1)},${A[1].toFixed(1)})`);
      const inner = el.firstChild as SVGGElement;
      inner.innerHTML = renderNodeHtml(isStudio, id, def, { memory: mem, screen, orient });
      updateMemClasses(id, el);
    };

    const drawLink = (id: string) => {
      const o = LE.get(id);
      const def = lesson.links[id];
      if (!o || !def) return;
      const d = linkPath(lesson.nodes, def, orient);
      o.p.setAttribute('d', d);
      if (o.shadow) o.shadow.setAttribute('d', d);
      if (o.halo) o.halo.setAttribute('d', d);
      if (o.flow) o.flow.setAttribute('d', d);
      if (o.t && def.label) {
        const len = o.p.getTotalLength();
        const m = o.p.getPointAtLength(len / 2);
        const po = def.pillOffset ?? [0, def.bend < 0 ? -16 : 16];
        o.t.innerHTML = isStudio
          ? studioPill(def.label, m.x + po[0], m.y + po[1], def.kind)
          : pill(def.label, m.x + po[0], m.y + po[1], def.kind);
      }
    };

    const wantNodes = new Set(st.nodes);
    let exits = 0;
    for (const [id, el] of [...NE.entries()]) {
      if (!wantNodes.has(id)) {
        NE.delete(id);
        exits++;
        if (animateEntrance) {
          el.classList.add('out');
          setTimeout(() => el.remove(), 420);
        } else {
          el.remove();
        }
      }
    }
    const delay = exits > 2 ? 340 : 0;
    const orderedNodes = [...st.nodes].sort(
      (a, b) => depth(lesson.nodes, a, orient) - depth(lesson.nodes, b, orient),
    );
    let k = 0;
    for (const id of orderedNodes) {
      let el = NE.get(id);
      const fresh = !el;
      if (!el) {
        const def = lesson.nodes[id];
        el = document.createElementNS(NS, 'g');
        el.setAttribute('class', `nd ${def.kind}${isStudio ? ' st-nd' : ''}`);
        el.dataset.id = id;
        el.style.setProperty('--c', `var(--${def.color ?? 'stone'})`);
        const body = document.createElementNS(NS, 'g');
        body.setAttribute('class', 'b');
        el.appendChild(body);
        NE.set(id, el);
      }
      gN.appendChild(el);
      drawNode(id);
      if (fresh && animateEntrance) {
        el.classList.add('in');
        const targetEl = el;
        setTimeout(() => targetEl.classList.remove('in'), delay + 40 + k++ * 55);
      }
    }

    const wantLinks = new Set(st.links);
    for (const [id, o] of [...LE.entries()]) {
      if (!wantLinks.has(id)) {
        LE.delete(id);
        if (o.t) o.t.style.display = 'none';
        if (animateEntrance) {
          o.g.classList.add('out');
          setTimeout(() => o.g.remove(), 320);
        } else {
          o.g.remove();
        }
      }
    }
    let j = 0;
    for (const id of st.links) {
      const def = lesson.links[id];
      let o = LE.get(id);
      const fresh = !o;
      if (!o) {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', `lk ${def.kind}${isStudio ? ' st-lk' : ''}`);
        let shadow: SVGPathElement | null = null;
        let halo: SVGPathElement | null = null;
        let flow: SVGPathElement | null = null;
        if (isStudio) {
          shadow = document.createElementNS(NS, 'path');
          shadow.setAttribute('class', 'w-shadow');
          g.appendChild(shadow);
          halo = document.createElementNS(NS, 'path');
          halo.setAttribute('class', 'w-halo');
          g.appendChild(halo);
        }
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('class', 'w');
        p.setAttribute('marker-end', `url(#${isStudio ? 'sm' : 'm'}-${def.kind})`);
        g.appendChild(p);
        if (isStudio) {
          flow = document.createElementNS(NS, 'path');
          flow.setAttribute('class', 'w-flow');
          g.appendChild(flow);
        }
        let t: SVGGElement | null = null;
        if (def.label) {
          t = document.createElementNS(NS, 'g');
          t.setAttribute('class', 'lk-pill');
          g.appendChild(t);
        }
        gL.appendChild(g);
        o = { g, p, shadow, halo, flow, t };
        LE.set(id, o);
      }
      // Reset link traversal state on each step/replay
      o.g.classList.remove('done', 'hot');
      if (st.id === 'recap') o.g.classList.add('done');
      drawLink(id);
      if (fresh && animateEntrance) {
        const solid = ['up', 'dn', 'ipc'].includes(def.kind);
        const p = o.p;
        const g = o.g;
        const len = p.getTotalLength();
        g.classList.add('in');
        if (solid) {
          p.style.strokeDasharray = String(len);
          p.style.strokeDashoffset = String(len);
        }
        setTimeout(() => {
          g.classList.remove('in');
          if (!solid) return;
          p.style.transition = 'stroke-dashoffset .55s cubic-bezier(.65,0,.35,1)';
          p.style.strokeDashoffset = '0';
          setTimeout(() => {
            p.style.transition = '';
            p.style.strokeDasharray = '';
            p.style.strokeDashoffset = '';
          }, 600);
        }, delay + 240 + j++ * 75);
      }
    }

    const applyHud = () => {
      if (customHud) setHud(customHud);
      else if (st.layout === 'int') setHud(buildIntHud(intHudVals));
      else setHud(buildLifeHud(lesson, curState));
    };

    const visitedBlocks = new Set<string>([st.initialState]);
    if (st.id === 'recap') {
      for (const id of st.nodes) visitedBlocks.add(id);
    }

    const applyFlows = () => {
      const flows = activeFlows ?? getDefaultFlows(st, curState);
      clock.setFlows(flows);
      // Illuminate active streaming links (e.g., io during STARTED/RESUMED)
      const streamingIds = new Set(flows.map((f) => f.linkId));
      for (const [lid, lo] of LE.entries()) {
        lo.g.classList.toggle('streaming', streamingIds.has(lid));
      }
    };

    const setState = (nextState: string, triggerLand = false) => {
      curState = nextState;
      visitedBlocks.add(nextState);
      for (const [id, el] of NE.entries()) {
        if (lesson.nodes[id]?.kind === 'block') {
          const isOn = isHighlightedBlock(id);
          const isVis = visitedBlocks.has(id);
          el.classList.toggle('on', isOn);
          el.classList.toggle('visited', isVis);
          el.classList.toggle('pending', !isVis && !isOn && st.id !== 'recap');
          if (triggerLand && id === nextState) {
            el.classList.remove('land');
            void el.getBBox();
            el.classList.add('land');
            setTimeout(() => el.classList.remove('land'), 620);
          }
        }
      }
      if (st.layout === 'int' && !customHud) {
        intHudVals = [
          intHudVals[0],
          intHudVals[1],
          intHudVals[2],
          lesson.states[nextState]?.label ?? nextState.toUpperCase(),
        ];
      }
      applyHud();
      applyFlows();
    };

    const setMemory = (patch: Partial<MemoryMap>) => {
      for (const [k2, v2] of Object.entries(patch)) {
        if (v2) mem[k2] = v2;
      }
      for (const [id, el] of NE.entries()) {
        const def = lesson.nodes[id];
        if (!def) continue;
        const mk = def.memKey?.key;
        const matchesApp = id === 'app' && Boolean(patch.pid);
        if ((mk && patch[mk]) || matchesApp) {
          drawNode(id);
          if (mk && patch[mk]?.[1] === 'new') {
            el.classList.remove('pop');
            void el.getBBox();
            el.classList.add('pop');
            setTimeout(() => el.classList.remove('pop'), 600);
          }
        }
      }
    };

    const setScreen = (nextScr?: PhoneScreen, nextOrient?: PhoneOrientation) => {
      if (nextScr) screen = nextScr;
      if (nextOrient) orient = nextOrient;
      if (NE.has('phone')) {
        drawNode('phone');
        if (LE.has('io')) drawLink('io');
      }
    };

    const hitNode = (id: string) => {
      const el = NE.get(id);
      if (!el) return;
      el.classList.add('hit');
      setTimeout(() => el.classList.remove('hit'), 800);
    };

    const t0 = clock.time;
    let nLog = 0;
    const defaultTag = lesson.defaultLogTag ?? 'MainActivity';
    const emitLog = (
      kind: LogEntry['kind'],
      tag: string | undefined,
      message: string,
      linkKind?: LinkKind,
    ) => {
      const ms = reduced ? nLog * 37 : Math.round(clock.time - t0);
      nLog++;
      callbacksRef.current.onLogLine({
        id: ++logSeqRef.current,
        time: formatTs(ms),
        kind,
        tag,
        message,
        linkKind,
      });
    };

    const runItem = async (it: SequenceItem) => {
      if (it.waitMs) await clock.sleep(it.waitMs);
      if (myRun !== runIdRef.current) return;
      if (it.hud) {
        customHud = [...it.hud];
        applyHud();
      }
      if (it.intHud) {
        intHudVals = [...it.intHud];
        applyHud();
      }
      if (it.flows) {
        activeFlows = [...it.flows];
        applyFlows();
      }
      if (it.note) emitLog('nt', undefined, it.note);
      if (it.sys) emitLog('sys', it.sys[0], it.sys[1]);
      if (it.hit) hitNode(it.hit);
      if (it.orient) {
        setScreen(undefined, it.orient);
        await clock.sleep(450);
        if (myRun !== runIdRef.current) return;
      }
      if (it.packetLink) {
        const pKind = lesson.links[it.packetLink]?.kind ?? 'bun';
        await clock.travel(it.packetLink, Boolean(it.packetRev), pKind === 'bun' ? 'bun' : pKind);
        if (myRun !== runIdRef.current) return;
      }
      if (it.link) {
        const lk = lesson.links[it.link];
        await clock.travel(it.link, false, lk.kind);
        if (myRun !== runIdRef.current) return;
        if (lesson.states[lk.b] || st.layout === 'custom') setState(lk.b, true);
        else if (lesson.nodes[lk.b]?.kind === 'block' || lesson.nodes[lk.b]?.kind === 'slab') hitNode(lk.b);
      }
      if (it.activateNode) setState(it.activateNode, true);
      if (it.screen) setScreen(it.screen);
      if (it.memory) setMemory(it.memory);
      if (it.callbacks) {
        const lkKind = it.link ? lesson.links[it.link].kind : 'up';
        const tag = it.logTag ?? defaultTag;
        for (let i = 0; i < it.callbacks.length; i++) {
          if (i > 0) await clock.sleep(340);
          if (myRun !== runIdRef.current) return;
          if (it.states?.[i]) setState(it.states[i]);
          emitLog('cb', tag, it.callbacks[i], lkKind);
        }
      }
      await clock.sleep(it.link || it.packetLink ? 220 : 420);
    };

    const play = async () => {
      setState(st.initialState);
      callbacksRef.current.onLiveChange(true);
      callbacksRef.current.onLogReset();
      emitLog('ac', undefined, st.actionLine);
      await clock.sleep(750);
      for (const item of st.sequence) {
        if (myRun !== runIdRef.current) return;
        await runItem(item);
      }
      if (myRun === runIdRef.current) {
        callbacksRef.current.onLiveChange(false);
        if (stepIndex < lesson.steps.length - 1) {
          emitLog('nt', undefined, 'Step done. Press R to replay, or → for the next step.');
        } else {
          callbacksRef.current.onStepSequenceComplete();
        }
      }
    };

    void play();

    return () => {
      runIdRef.current++;
      clock.cancelAll();
    };
  }, [isStudio, lesson, stepIndex, replayNonce]);

  return (
    <div className={`stage-box${isStudio ? ' st-stage' : ''}`} aria-label="Animated isometric diagram">
      <div className="hud">
        {hud.map((m) => (
          <div
            key={`${m.label}-${m.value}`}
            className={`met${isStudio ? ' met-pop' : ''}`}
            style={{ '--t': m.color, '--tc': m.color } as React.CSSProperties}
          >
            <span>
              <Icon name={m.icon} />
              {m.label}
            </span>
            <b>{m.value}</b>
          </div>
        ))}
      </div>

      <div className="stage-tools">
        <button className="btn sm" onClick={onCycleSpeed} title="Playback speed">
          {speed}×
        </button>
        <button className="btn sm" onClick={onReplay}>
          <Icon name="replay" />
          Replay
        </button>
        <button className="btn sm" onClick={onTogglePause}>
          <Icon name={paused ? 'play' : 'pause'} />
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
      </div>

      <div className="swrap">
        <svg
          ref={svgRef}
          id="stage"
          className={isStudio ? 'st-svg' : ''}
          viewBox={STAGE_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Isometric diagram for ${lesson.title}`}
        />
      </div>

      <div className="stage-legend">
        {legend.map((item) => (
          <span key={item.label}>
            {item.kind === 'dot' && <i className="dot" style={{ background: item.color }} />}
            {item.kind === 'square' && (
              <i className="dot" style={{ background: item.color, borderRadius: 3 }} />
            )}
            {item.kind === 'line' && <i className="ln" style={{ color: item.color }} />}
            {item.kind === 'dotted' && (
              <i className="ln" style={{ color: item.color, borderTopStyle: 'dotted' }} />
            )}
            {item.label}
          </span>
        ))}
      </div>

      <div className={`stage-tip${tip ? ' show' : ''}`} aria-live="polite">
        {tip && (
          <>
            <b>{tip[0]}</b>
            {tip[1]}
          </>
        )}
      </div>
    </div>
  );
}
