import { clamp } from './iso-math';
import type { FlowDef, LinkKind } from './types';

const NS = 'http://www.w3.org/2000/svg';

export interface LinkElements {
  g: SVGGElement;
  p: SVGPathElement;
  shadow?: SVGPathElement | null;
  flow?: SVGPathElement | null;
  halo?: SVGPathElement | null;
  t: SVGGElement | null;
}

interface PendingTimer {
  at: number;
  resolve: () => void;
}

interface ActiveTravel {
  o: LinkElements;
  rev: boolean;
  cls: LinkKind | 'bun';
  t0: number;
  dur: number;
  el: SVGGElement;
  trails: SVGCircleElement[];
  resolve: () => void;
}

interface ActivePacket {
  o: LinkElements;
  el: SVGCircleElement;
  d: number;
  rev: boolean;
  speed: number;
}

export class StageClock {
  public time = 0;
  public paused = false;
  public speed = 1;
  private rafId: number | null = null;
  private lastT = 0;
  private timers: PendingTimer[] = [];
  private travels: ActiveTravel[] = [];
  private packets: ActivePacket[] = [];
  private flows: Array<FlowDef & { acc: number }> = [];
  private reducedMotion = false;

  constructor(
    private getParticlesLayer: () => SVGGElement | null,
    private getLinkElement: (id: string) => LinkElements | undefined,
    private onArrive?: (x: number, y: number, cls: LinkKind | 'bun') => void,
  ) {}

  public start(reducedMotion: boolean) {
    this.reducedMotion = reducedMotion;
    this.lastT = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - this.lastT);
      this.lastT = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cancelAll();
  }

  public sleep(ms: number): Promise<void> {
    if (this.reducedMotion) return Promise.resolve();
    return new Promise((resolve) => {
      this.timers.push({ at: this.time + ms / this.speed, resolve });
    });
  }

  public travel(linkId: string, rev: boolean, cls: LinkKind | 'bun'): Promise<void> {
    if (this.reducedMotion) return Promise.resolve();
    const o = this.getLinkElement(linkId);
    const layer = this.getParticlesLayer();
    if (!o || !layer) return Promise.resolve();

    return new Promise((resolve) => {
      const len = o.p.getTotalLength();
      o.g.classList.add('hot');
      const trails: SVGCircleElement[] = [];
      for (let ti = 0; ti < 3; ti++) {
        const tr = document.createElementNS(NS, 'circle');
        tr.setAttribute('class', `tok-trail ${cls}`);
        tr.setAttribute('r', String(4.6 - ti * 1.1));
        tr.setAttribute('opacity', '0');
        layer.appendChild(tr);
        trails.push(tr);
      }
      const el = document.createElementNS(NS, 'g');
      el.setAttribute('class', `tok ${cls}`);
      el.innerHTML =
        cls === 'bun'
          ? '<circle class="halo" r="14"/><rect x="-7" y="-7" width="14" height="14" rx="3.5" transform="rotate(45)"/>'
          : '<circle class="halo" r="14.5"/><circle class="core" r="6.8"/><circle class="spark" r="2.4"/>';
      layer.appendChild(el);
      this.travels.push({
        o,
        rev,
        cls,
        t0: this.time,
        dur: clamp(len * 4.8, 640, 1280) / this.speed,
        el,
        trails,
        resolve,
      });
    });
  }

  public setFlows(defs: FlowDef[]) {
    this.flows = this.reducedMotion ? [] : defs.map((f) => ({ ...f, acc: 0.6 }));
  }

  public cancelAll() {
    this.timers.splice(0).forEach((t) => t.resolve());
    this.travels.splice(0).forEach((t) => {
      t.el.remove();
      t.trails.forEach((tr) => tr.remove());
      t.o.g.classList.remove('hot');
      t.resolve();
    });
    this.packets.splice(0).forEach((p) => p.el.remove());
  }

  private step(dt: number) {
    this.time += dt;

    for (let i = this.timers.length - 1; i >= 0; i--) {
      if (this.time >= this.timers[i].at) {
        const t = this.timers[i];
        this.timers.splice(i, 1);
        t.resolve();
      }
    }

    for (let i = this.travels.length - 1; i >= 0; i--) {
      const tv = this.travels[i];
      const t = Math.min(1, (this.time - tv.t0) / tv.dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
      const len = tv.o.p.getTotalLength();
      const frac = tv.rev ? 1 - e : e;
      const q = tv.o.p.getPointAtLength(frac * len);
      tv.el.setAttribute('transform', `translate(${q.x.toFixed(1)},${q.y.toFixed(1)})`);
      for (let ti = 0; ti < tv.trails.length; ti++) {
        const lag = (ti + 1) * 0.048;
        const te = Math.max(0, e - lag);
        const tr = tv.trails[ti];
        if (te <= 0.01) {
          tr.setAttribute('opacity', '0');
        } else {
          const tf = tv.rev ? 1 - te : te;
          const tq = tv.o.p.getPointAtLength(tf * len);
          tr.setAttribute('cx', tq.x.toFixed(1));
          tr.setAttribute('cy', tq.y.toFixed(1));
          tr.setAttribute('opacity', String((0.55 - ti * 0.16) * (1 - t * 0.35)));
        }
      }
      if (t >= 1) {
        this.travels.splice(i, 1);
        tv.el.remove();
        tv.trails.forEach((tr) => tr.remove());
        tv.o.g.classList.add('done');
        this.onArrive?.(q.x, q.y, tv.cls);
        const g = tv.o.g;
        setTimeout(() => g.classList.remove('hot'), 420);
        tv.resolve();
      }
    }

    const layer = this.getParticlesLayer();
    if (layer) {
      for (const f of this.flows) {
        f.acc += (dt / 1000) * f.rate * this.speed;
        while (f.acc >= 1) {
          f.acc -= 1;
          const o = this.getLinkElement(f.linkId);
          if (!o) continue;
          const len = o.p.getTotalLength();
          const startPt = o.p.getPointAtLength(f.rev ? len : 0);
          const el = document.createElementNS(NS, 'circle');
          el.setAttribute('r', '4.5');
          el.setAttribute('cx', startPt.x.toFixed(1));
          el.setAttribute('cy', startPt.y.toFixed(1));
          el.setAttribute('class', `pk ${f.cls}`);
          layer.insertBefore(el, layer.firstChild);
          this.packets.push({
            o,
            el,
            d: 0,
            rev: Boolean(f.rev),
            speed: f.speed,
          });
        }
      }
    }

    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];
      const len = p.o.p.getTotalLength();
      p.d += (p.speed * this.speed * dt) / 1000;
      if (p.d >= len || !p.o.g.isConnected) {
        p.el.remove();
        this.packets.splice(i, 1);
        continue;
      }
      const q = p.o.p.getPointAtLength(p.rev ? len - p.d : p.d);
      p.el.setAttribute('cx', q.x.toFixed(1));
      p.el.setAttribute('cy', q.y.toFixed(1));
    }
  }
}
