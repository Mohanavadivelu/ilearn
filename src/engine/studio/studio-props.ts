import { dims, ISO_U, phoneDims, type Pt } from '../iso-math';
import type { ColorTone, MemoryMap, NodeDef, PhoneOrientation, PhoneScreen } from '../types';
import { roundedDiamondPath, roundedPlinthGeometry, studioPill } from './studio-math';

const f = (n: number) => n.toFixed(1);

/**
 * Renders the 7-layer tactile molded isometric plinth (rounded corners, blurred warm contact shadow,
 * vertical gradient side body, right ambient shading wedge, top linear gradient, blurred specular cushion,
 * dual-bevel front V-lip, and single clean ink silhouette with NO center wireframe seam).
 */
function renderMoldedPlinth(
  a: number,
  b: number,
  h: number,
  tone: ColorTone,
  opts: { shadowDy?: number; includeActiveRing?: boolean; isSlab?: boolean } = {},
) {
  const g = roundedPlinthGeometry(a, b, h, opts.isSlab ? 0.11 : 0.17);
  const shDy = opts.shadowDy ?? (opts.isSlab ? 7 : 10);
  const shDx = opts.isSlab ? 3 : 5;
  const shOp = opts.isSlab ? 0.24 : 0.30;
  const aoOp = opts.isSlab ? 0.22 : 0.32;
  const strokeW = opts.isSlab ? 1.6 : 1.85;

  let s = '';
  if (opts.includeActiveRing) {
    s +=
      `<g class="active-rings">` +
      `<path class="spot-base" d="${g.activeRingPath}"/>` +
      `<path class="spot-wave" d="${g.activeRingPath}"/>` +
      `</g>`;
  }
  // Directional soft cast shadow + tight ambient-occlusion contact shadow so component sits firmly on the real surface
  s += `<path class="st-shadow" d="${g.baseFootprint}" transform="translate(${shDx} ${shDy})" opacity="${shOp}" filter="url(#st-blur-lg)"/>`;
  s += `<path class="st-shadow" d="${g.baseFootprint}" transform="translate(0 2.5)" opacity="${aoOp}" filter="url(#st-blur-sm)"/>`;
  s += `<path class="st-side" d="${g.sideBody}" fill="url(#st-side-${tone})"/>`;
  s += `<path d="${g.rightShade}" fill="#3a2a14" opacity=".10"/>`;
  s += `<path class="st-top" d="${g.topFace}" fill="url(#st-top-${tone})"/>`;
  s += `<path d="${g.topHighlight}" fill="#fff" opacity=".26" filter="url(#st-blur-sm)"/>`;
  s += `<path d="${g.frontLip}" fill="none" stroke="#fff" stroke-opacity=".82" stroke-width="1.65" stroke-linecap="round" transform="translate(0 1.2)"/>`;
  s += `<path d="${g.frontLip}" fill="none" stroke="#4a351c" stroke-opacity=".11" stroke-width="2.4" stroke-linecap="round" transform="translate(0 3.2)"/>`;
  s += `<path class="st-outline" d="${g.outerSilhouette}" fill="none" stroke="var(--ink)" stroke-width="${strokeW}" stroke-linejoin="round"/>`;

  return { s, g };
}

/**
 * Reusable glossy isometric cylinder vault (for ViewModel, Worker Job, PendingResult, CursorWindow).
 */
function renderGlossyCylinder(tone: ColorTone, rx = 18, ry = 9, cylH = 26, ledColor = '#208655'): string {
  let s = '';
  s += `<ellipse class="st-shadow" cx="0" cy="6" rx="${rx + 2}" ry="${ry + 1}" opacity=".24" filter="url(#st-blur-md)"/>`;
  s += `<path d="M${-rx} ${-cylH} V0 A${rx} ${ry} 0 0 0 ${rx} 0 V${-cylH} Z" fill="url(#st-side-${tone})"/>`;
  s += `<path d="M${-rx} ${-cylH} V0 A${rx} ${ry} 0 0 0 ${rx} 0 V${-cylH} Z" fill="url(#st-cyl-sheen)"/>`;
  s += `<ellipse cx="0" cy="${-cylH}" rx="${rx}" ry="${ry}" fill="url(#st-top-${tone})"/>`;
  s += `<ellipse cx="0" cy="${-cylH}" rx="${rx - 2}" ry="${ry - 1.5}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.3"/>`;
  s += `<path d="M${-rx} ${-cylH} V0 A${rx} ${ry} 0 0 0 ${rx} 0 V${-cylH}" fill="none" stroke="var(--ink)" stroke-width="1.75" stroke-linejoin="round"/>`;
  s += `<ellipse cx="0" cy="${-cylH}" rx="${rx}" ry="${ry}" fill="none" stroke="var(--ink)" stroke-width="1.75"/>`;
  s += `<circle class="led-blink" cx="8" cy="${-cylH / 2 + 2}" r="2.2" fill="${ledColor}" stroke="var(--ink)" stroke-width=".9"/>`;
  return s;
}

/**
 * Illustrated isometric vector props sitting physically ON TOP of Module 01 plinths
 * (wrapped in `<g class="prop-bob">` so active bobbing preserves the outer translate).
 */
function renderStageProp(id: string, topY: number): string {
  const cy = topY - 2;
  const wrap = (inner: string) =>
    `<g transform="translate(0 ${f(cy)})" class="prop"><g class="prop-bob">${inner}</g></g>`;

  switch (id) {
    /* ---------- Lesson 1: Activity Lifecycle ---------- */
    case 'init':
      return wrap(
        `<ellipse cx="0" cy="2" rx="13" ry="6.5" fill="var(--ink)" opacity=".1"/>` +
          `<circle cx="0" cy="-5" r="7.5" fill="var(--sheet)" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="3 2.2"/>` +
          `<circle cx="0" cy="-5" r="2.6" fill="var(--mut)"/>`,
      );

    case 'created':
    case 'fCreated':
      return wrap(
        `<ellipse cx="0" cy="3" rx="16" ry="7.5" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-14 -20)">` +
          `<rect x="0" y="0" width="28" height="21" rx="4.5" fill="#faf5ed" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="0" y="0" width="28" height="6" rx="4" fill="#baa4ff" stroke="var(--ink)" stroke-width="1.4"/>` +
          `<rect x="4" y="9.5" width="12" height="3.2" rx="1.5" fill="#9a8bb8"/>` +
          `<rect x="4" y="14.5" width="20" height="3.2" rx="1.5" fill="#d5cbe8"/>` +
          `</g>`,
      );

    case 'started':
    case 'vCreated':
      return wrap(
        `<ellipse cx="0" cy="3" rx="16" ry="7.5" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-15 -22)">` +
          `<rect x="0" y="0" width="30" height="22" rx="5" fill="#eef6ff" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<path d="M5 11 Q15 3.5 25 11 Q15 18.5 5 11 Z" fill="#80b4ff" stroke="var(--ink)" stroke-width="1.4"/>` +
          `<circle cx="15" cy="11" r="3" fill="var(--ink)"/>` +
          `<circle cx="16.2" cy="9.8" r="1" fill="#fff"/>` +
          `</g>`,
      );

    case 'resumed':
      return wrap(
        `<ellipse cx="0" cy="4" rx="17" ry="8" fill="#4a351c" opacity=".2" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-16 -24)">` +
          `<rect x="0" y="0" width="32" height="23" rx="5.5" fill="#f3fbf5" stroke="var(--ink)" stroke-width="1.7"/>` +
          `<rect x="0" y="0" width="32" height="6.5" rx="4.5" fill="#66d89f" stroke="var(--ink)" stroke-width="1.5"/>` +
          `<circle class="led-blink" cx="26.5" cy="3.2" r="1.9" fill="#fff"/>` +
          `<circle cx="16" cy="14.5" r="5" fill="none" stroke="#208655" stroke-width="1.5" stroke-dasharray="2.5 2"/>` +
          `<circle cx="16" cy="14.5" r="2.5" fill="#208655"/>` +
          `</g>`,
      );

    case 'destroyed':
    case 'detached':
      return wrap(
        `<ellipse cx="0" cy="2" rx="13" ry="6" fill="#4a351c" opacity=".16" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-11 -16)">` +
          `<rect x="0" y="0" width="22" height="16" rx="4" fill="#fdecec" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 2"/>` +
          `<path d="M7 5 L15 11 M15 5 L7 11" stroke="var(--rose-d)" stroke-width="2" stroke-linecap="round"/>` +
          `</g>`,
      );

    case 'killed':
      return wrap(
        `<ellipse cx="0" cy="2" rx="13" ry="6" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<path d="M2 -20 L-6 -8 L0 -8 L-3 1 L7 -11 L1 -11 Z" fill="var(--rose-d)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>`,
      );

    case 'atms':
    case 'provider':
      return wrap(
        `<ellipse cx="0" cy="4" rx="18" ry="8.5" fill="#4a351c" opacity=".2" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-15 -26)">` +
          `<rect x="0" y="0" width="30" height="11" rx="3" fill="#fff7e2" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="4" y="4" width="12" height="3" rx="1.2" fill="#d9b452"/>` +
          `<circle class="led-blink" cx="23.5" cy="5.5" r="2" fill="#208655"/>` +
          `<rect x="0" y="13" width="30" height="11" rx="3" fill="#f7e3ab" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="4" y="17" width="12" height="3" rx="1.2" fill="#c99f35"/>` +
          `<circle cx="23.5" cy="18.5" r="2" fill="#cc641a"/>` +
          `</g>`,
      );

    case 'binder':
      return wrap(
        `<ellipse cx="0" cy="3" rx="15" ry="7" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-14 -19)">` +
          `<rect x="0" y="4" width="28" height="11" rx="5.5" fill="#fff2e4" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<path d="M8 9.5 H20 M16 6 L20.5 9.5 L16 13" fill="none" stroke="var(--peach-d)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
          `</g>`,
      );

    case 'looper':
      return wrap(
        `<g transform="translate(-24 -12)">` +
          `<rect x="0" y="2" width="13" height="9" rx="3" fill="#c6ead3" stroke="var(--ink)" stroke-width="1.4"/>` +
          `<rect x="17" y="-2" width="13" height="9" rx="3" fill="#fcdbbd" stroke="var(--ink)" stroke-width="1.4"/>` +
          `<rect x="34" y="-6" width="13" height="9" rx="3" fill="#e4dbf6" stroke="var(--ink)" stroke-width="1.4"/>` +
          `</g>`,
      );

    case 'exec':
      return wrap(
        `<ellipse cx="0" cy="3" rx="15" ry="7" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(0 -13)">` +
          `<circle cx="0" cy="0" r="10.5" fill="#f2ecff" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<path d="M-3 -4.5 L5.5 0 L-3 4.5 Z" fill="var(--lilac-d)" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>` +
          `</g>`,
      );

    case 'act':
    case 'client':
      return wrap(
        `<ellipse cx="0" cy="4" rx="16" ry="7.5" fill="#4a351c" opacity=".2" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-15 -23)">` +
          `<rect x="0" y="0" width="30" height="22" rx="5" fill="#f3fbf5" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="0" y="0" width="30" height="6.5" rx="4.5" fill="#66d89f" stroke="var(--ink)" stroke-width="1.4"/>` +
          `<circle class="led-blink" cx="24.5" cy="3.2" r="1.8" fill="#fff"/>` +
          `<rect x="4" y="10" width="14" height="3" rx="1.4" fill="#82b898"/>` +
          `<rect x="4" y="15" width="21" height="3" rx="1.4" fill="#c7e5d2"/>` +
          `</g>`,
      );

    case 'vsync':
      return wrap(
        `<circle cx="0" cy="-9" r="7.5" fill="#fff4e4" stroke="var(--ink)" stroke-width="1.5"/>` +
          `<path d="M-4 -9 L-1.5 -9 L0 -12.5 L2 -6 L3.5 -9 L5 -9" fill="none" stroke="var(--peach-d)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
      );

    case 'input':
      return wrap(
        `<circle cx="0" cy="-9" r="7.5" fill="#fff0ef" stroke="var(--ink)" stroke-width="1.5"/>` +
          `<circle cx="0" cy="-9" r="3" fill="var(--rose-d)"/>`,
      );

    /* ---------- Lesson 2: Fragment Lifecycle ---------- */
    case 'attached':
      return wrap(
        `<ellipse cx="0" cy="2" rx="13" ry="6" fill="#4a351c" opacity=".16" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-12 -14)">` +
          `<rect x="0" y="2" width="11" height="9" rx="4.5" fill="#faf5ed" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="13" y="2" width="11" height="9" rx="4.5" fill="#cfe6b8" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<path d="M8 6.5 H16" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>` +
          `</g>`,
      );

    /* ---------- Lesson 3: Services ---------- */
    case 'mainThr':
      return wrap(
        `<ellipse cx="0" cy="4" rx="17" ry="8" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-15 -22)">` +
          `<rect x="0" y="0" width="30" height="20" rx="5" fill="#fff5eb" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<path d="M5 10 H10 L13 5 L17 15 L20 10 H25" fill="none" stroke="var(--peach-d)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
          `</g>`,
      );

    case 'worker':
      return wrap(
        `<ellipse cx="0" cy="4" rx="17" ry="8" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-15 -23)">` +
          `<rect x="0" y="0" width="30" height="21" rx="5" fill="#f3fbf5" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="4" y="4.5" width="16" height="3" rx="1.5" fill="#208655"/>` +
          `<rect x="4" y="9.5" width="22" height="3" rx="1.5" fill="#66d89f"/>` +
          `<rect x="4" y="14.5" width="13" height="3" rx="1.5" fill="#80b4ff"/>` +
          `<circle class="led-blink" cx="24.5" cy="6" r="1.8" fill="#208655"/>` +
          `</g>`,
      );

    case 'stopped':
      return wrap(
        `<ellipse cx="0" cy="2" rx="14" ry="6.5" fill="#4a351c" opacity=".16" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(0 -12)">` +
          `<circle cx="0" cy="0" r="10" fill="#f4efe8" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="-4" y="-4" width="8" height="8" rx="1.5" fill="var(--mut)" stroke="var(--ink)" stroke-width="1.2"/>` +
          `</g>`,
      );

    case 'workMgr':
      return wrap(
        `<ellipse cx="0" cy="4" rx="16" ry="7.5" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-13 -24)">` +
          `<rect x="0" y="2" width="26" height="21" rx="5" fill="#f4eeff" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<rect x="0" y="2" width="26" height="6" rx="4" fill="#baa4ff" stroke="var(--ink)" stroke-width="1.4"/>` +
          `<path d="M8 14.5 L11.5 18 L18.5 11" fill="none" stroke="#208655" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
          `</g>`,
      );

    /* ---------- Lesson 4: Broadcast Receivers ---------- */
    case 'event':
      return wrap(
        `<ellipse cx="0" cy="3" rx="15" ry="7" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(0 -14)">` +
          `<path d="M-9 -4 A11 11 0 0 1 9 -4" fill="none" stroke="var(--butter-d)" stroke-width="1.8" stroke-linecap="round"/>` +
          `<path d="M-5.5 0 A6.5 6.5 0 0 1 5.5 0" fill="none" stroke="var(--butter-d)" stroke-width="1.8" stroke-linecap="round"/>` +
          `<circle class="led-blink" cx="0" cy="4.5" r="3" fill="var(--peach-d)" stroke="var(--ink)" stroke-width="1.3"/>` +
          `<path d="M0 7.5 V13" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round"/>` +
          `</g>`,
      );

    case 'amsQ':
      return wrap(
        `<ellipse cx="0" cy="4" rx="17" ry="8" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-16 -22)">` +
          `<rect x="0" y="0" width="32" height="20" rx="5" fill="#fff4e8" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<path d="M3 4 L16 12 L29 4" fill="none" stroke="var(--peach-d)" stroke-width="1.8" stroke-linejoin="round"/>` +
          `<circle class="led-blink" cx="26" cy="15" r="1.8" fill="#208655"/>` +
          `</g>`,
      );

    case 'recv':
      return wrap(
        `<ellipse cx="0" cy="4" rx="17" ry="8" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-15 -23)">` +
          `<rect x="0" y="0" width="30" height="21" rx="5" fill="#f3fbf5" stroke="var(--ink)" stroke-width="1.6"/>` +
          `<path d="M6 12 L15 5 L24 12" fill="none" stroke="#208655" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<circle class="led-blink" cx="15" cy="14" r="2.8" fill="#208655" stroke="var(--ink)" stroke-width="1"/>` +
          `</g>`,
      );

    case 'anr':
      return wrap(
        `<ellipse cx="0" cy="2" rx="13" ry="6" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(0 -12)">` +
          `<circle cx="0" cy="0" r="10.5" fill="#fdecec" stroke="var(--rose-d)" stroke-width="1.8"/>` +
          `<path d="M0 -5 V1 M0 4.2 V4.8" stroke="var(--rose-d)" stroke-width="2.3" stroke-linecap="round"/>` +
          `</g>`,
      );

    /* ---------- Lesson 5: Content Providers ---------- */
    case 'resolver':
      return wrap(
        `<ellipse cx="0" cy="3" rx="15" ry="7" fill="#4a351c" opacity=".18" filter="url(#st-blur-sm)"/>` +
          `<g transform="translate(-2 -14)">` +
          `<circle cx="0" cy="0" r="8.5" fill="#fff5eb" stroke="var(--ink)" stroke-width="1.8"/>` +
          `<circle cx="0" cy="0" r="4" fill="#fcdbbd"/>` +
          `<path d="M6.5 6.5 L12.5 12.5" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>` +
          `</g>`,
      );

    case 'storage':
      return wrap(
        `<g transform="translate(0 -4)">${renderGlossyCylinder('lilac', 15, 7, 20, '#6a4cc0')}</g>`,
      );

    default:
      return '';
  }
}

/**
 * Renders grounded realistic 3D memory/IPC objects sitting on top of slabs across all 5 lessons.
 */
export function renderStudioObject(id: string, node: NodeDef, memory: MemoryMap): string {
  const [a, b, h] = dims(node);
  const tone = node.color ?? 'stone';
  let s = '';
  let isCyl = false;

  if (id === 'oVm' || id === 'oWork' || id === 'oPend' || id === 'oWin') {
    isCyl = true;
    const led = id === 'oWin' ? '#6a4cc0' : '#208655';
    s += renderGlossyCylinder(tone, 18, 9, 26, led);
  } else if (id === 'oBun' || id === 'oBack') {
    // Tied lilac Parcel Box (Bundle / BackStackRecord)
    const { s: plinthS, g } = renderMoldedPlinth(a, b, h, tone, { shadowDy: 5.5 });
    s += plinthS;
    s += `<path d="M${f(-a * ISO_U * 0.7)} ${f(-g.z - b * ISO_U * 0.35)} L${f(a * ISO_U * 0.7)} ${f(-g.z + b * ISO_U * 0.35)}" stroke="#6a4cc0" stroke-width="2.6" stroke-linecap="round"/>`;
    s += `<path d="M${f(a * ISO_U * 0.7)} ${f(-g.z - b * ISO_U * 0.35)} L${f(-a * ISO_U * 0.7)} ${f(-g.z + b * ISO_U * 0.35)}" stroke="#6a4cc0" stroke-width="2.6" stroke-linecap="round"/>`;
    s += `<circle cx="0" cy="${f(-g.z)}" r="3.4" fill="#fff" stroke="var(--ink)" stroke-width="1.3"/>`;
  } else if (id === 'oNotif' || id === 'oQueue' || id === 'oGrant') {
    // Molded peach badge object (Notification / Broadcast Intent / URI Grant ticket)
    const { s: plinthS, g } = renderMoldedPlinth(a, b, h, tone, { shadowDy: 5.5 });
    s += plinthS;
    s +=
      `<g transform="translate(-10 ${f(-g.z - 13)})">` +
      `<rect x="0" y="0" width="20" height="13" rx="3.2" fill="#fff8ef" stroke="var(--ink)" stroke-width="1.4"/>` +
      `<rect x="3" y="4" width="14" height="2.4" rx="1.2" fill="#cc641a"/>` +
      `<rect x="3" y="8" width="9" height="2" rx="1" fill="#e6b083"/>` +
      `</g>`;
  } else {
    // oAct, oFrag, oView, oSvc, oDyn, oProv: Molded plinth + mini component window card
    const { s: plinthS, g } = renderMoldedPlinth(a, b, h, tone, { shadowDy: 5.5 });
    s += plinthS;
    const hdrColor = tone === 'peach' ? '#cc641a' : '#208655';
    s +=
      `<g transform="translate(-10 ${f(-g.z - 14)})">` +
      `<rect x="0" y="0" width="20" height="14" rx="3.2" fill="#f7fcf8" stroke="var(--ink)" stroke-width="1.4"/>` +
      `<rect x="0" y="0" width="20" height="4.5" rx="2.8" fill="${hdrColor}" stroke="var(--ink)" stroke-width="1.1"/>` +
      `<rect x="3" y="7" width="9" height="2" rx="1" fill="#82b898"/>` +
      `<rect x="3" y="10.2" width="13" height="1.8" rx=".9" fill="#c7e5d2"/>` +
      `</g>`;
  }

  if (node.memKey) {
    const { key, prefix } = node.memKey;
    const [val, status] = memory[key] ?? ['—', 'none'];
    const base = prefix.replace(/\s*·\s*$/, '').trim();
    const text = status === 'lost' ? `${base} · gone` : `${prefix}${val}`;
    const pillY = isCyl ? -48 : -h * ISO_U - ((a + b) * ISO_U) / 2 - 16;
    s += studioPill(text, 0, pillY, status === 'lost' ? 'ghost' : '');
  }
  return s;
}

export function renderStudioBlock(id: string, node: NodeDef): string {
  const [a, b, h] = dims(node);
  const tone = node.color ?? 'stone';
  const { s: plinthS, g } = renderMoldedPlinth(a, b, h, tone, {
    includeActiveRing: true,
  });

  let s = plinthS;
  s += renderStageProp(id, -g.z);

  if (node.label) {
    if (!node.tag) s += studioPill(node.label, g.S[0], g.S[1] + 9, 'state');
    else if (node.tag === 'top') s += studioPill(node.label, 0, -g.z - ((a + b) * ISO_U) / 2 - 20, 'state');
    else if (node.tag === 'bot') s += studioPill(node.label, g.S[0], g.S[1] + 18, 'state');
    else if (node.tag === 'right') s += studioPill(node.label, g.E[0] + 68, -g.z * 0.45, 'state');
  }
  return s;
}

export function renderStudioSlab(id: string, node: NodeDef, memory: MemoryMap): string {
  const [a, b, h] = dims(node);
  const tone = node.color ?? 'sky';
  const { s: plinthS, g } = renderMoldedPlinth(a, b, h, tone, { isSlab: true });

  const innerMat = roundedDiamondPath(a * 0.87, b * 0.84, -g.z, 0.1);
  let s = plinthS;
  s += `<path d="${innerMat}" fill="var(--sheet)" fill-opacity=".35" stroke="var(--ink)" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="5 4"/>`;

  let label = node.label ?? '';
  let isGhost = false;
  if (node.memKey) {
    const [val, status] = memory[node.memKey.key] ?? ['', 'kept'];
    isGhost = status === 'lost';
    label = isGhost ? `${node.memKey.prefix.trim()} · killed` : `${node.memKey.prefix}${val}`;
  } else if (id === 'app') {
    const [val, status] = memory.pid ?? ['12034', 'kept'];
    isGhost = status === 'lost';
    label = isGhost ? 'process killed' : `app process · pid ${val}`;
  } else if (id === 'sys' && !label) {
    label = 'system_server';
  }

  const isSouth = node.labelPos === 's';
  const isSW = node.labelPos === 'sw';
  const mx =
    id === 'app'
      ? g.E[0] - 6
      : isSouth
        ? g.S[0]
        : isSW
          ? (g.W[0] + g.S[0]) / 2 - 14
          : (g.W[0] + g.S[0]) / 2 - 22;
  const my =
    id === 'app'
      ? g.E[1] + 12
      : isSouth
        ? g.S[1] + 18
        : isSW
          ? (g.W[1] + g.S[1]) / 2 + 19
          : (g.W[1] + g.S[1]) / 2 + 17;
  if (label) s += studioPill(label, mx, my, isGhost ? 'ghost' : '');
  return s;
}

function renderStudioScreen(screen: PhoneScreen, orient: PhoneOrientation): string {
  const d = phoneDims(orient);
  const w = d.PW;
  const h = d.PH;
  const isLand = orient !== 'p';
  let s = `<rect x="0" y="0" width="${w}" height="${h}" rx="15" fill="#23201c"/>`;
  if (!isLand) {
    s += `<rect x="${w / 2 - 14}" y="2.5" width="28" height="3.2" rx="1.6" fill="#3a352f"/>`;
  }
  const X = 6;
  const Y = 7;
  const sw = w - 12;
  const sh = h - 14;
  const R = `x="${X}" y="${Y}" width="${sw}" height="${sh}" rx="9"`;

  const renderApp = () => {
    let t =
      `<rect ${R} fill="#fffaf2"/>` +
      `<rect x="${X}" y="${Y}" width="${sw}" height="24" rx="9" fill="#fcdbbd"/>` +
      `<rect x="${X}" y="${Y + 13}" width="${sw}" height="11" fill="#fcdbbd"/>` +
      `<text x="${X + 8}" y="${Y + 17}" style="font-size:10px;font-weight:800;fill:#1d1b18">Notes</text>` +
      `<text x="${X + sw - 26}" y="${Y + 11}" style="font-size:6.5px;font-weight:700;fill:#6c6358">10:24</text>`;
    const cols = isLand ? 2 : 1;
    const cw = (sw - 12 - (cols - 1) * 6) / cols;
    const rows = isLand ? 2 : 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = X + 6 + c * (cw + 6);
        const y = Y + 30 + r * (isLand ? 30 : 32);
        t +=
          `<rect x="${x}" y="${y}" width="${cw}" height="${isLand ? 24 : 26}" rx="5" fill="#f3ebe0" stroke="#d9cdbb"/>` +
          `<rect x="${x + 6}" y="${y + 6}" width="${cw * 0.6}" height="4" rx="2" fill="#7a6f61"/>` +
          `<rect x="${x + 6}" y="${y + 14}" width="${cw * 0.8}" height="3" rx="1.5" fill="#c3b7a5"/>`;
      }
    }
    t +=
      `<circle cx="${X + sw - 14}" cy="${Y + sh - 14}" r="9.5" fill="#208655" stroke="#1d1b18" stroke-width="1.5"/>` +
      `<path d="M${X + sw - 18} ${Y + sh - 14}h8M${X + sw - 14} ${Y + sh - 18}v8" stroke="#fff" stroke-width="2"/>`;
    return t;
  };

  if (screen === 'app') {
    s += renderApp();
  } else if (screen === 'dialog') {
    s += renderApp() + `<rect ${R} fill="rgba(20,15,10,.5)"/>`;
    const dw = sw * 0.8;
    const dx = X + (sw - dw) / 2;
    const dy = Y + sh / 2 - 31;
    s +=
      `<rect x="${dx}" y="${dy}" width="${dw}" height="62" rx="9" fill="#fffaf2" stroke="#1d1b18" stroke-width="1.3"/>` +
      `<rect x="${dx + 8}" y="${dy + 10}" width="${dw * 0.72}" height="4" rx="2" fill="#7a6f61"/>` +
      `<rect x="${dx + 8}" y="${dy + 19}" width="${dw * 0.52}" height="3" rx="1.5" fill="#c3b7a5"/>` +
      `<rect x="${dx + 8}" y="${dy + 39}" width="${dw / 2 - 12}" height="14" rx="7" fill="#f1e9dd"/>` +
      `<rect x="${dx + dw / 2 + 4}" y="${dy + 39}" width="${dw / 2 - 12}" height="14" rx="7" fill="#208655"/>`;
  } else if (screen === 'home') {
    s +=
      `<rect ${R} fill="#cddff5"/>` +
      `<rect x="${X}" y="${Y + sh * 0.55}" width="${sw}" height="${sh * 0.45}" rx="9" fill="#e4dbf6"/>` +
      `<text x="${X + sw / 2}" y="${Y + 28}" text-anchor="middle" style="font-size:16px;font-weight:800;fill:#1d1b18">10:24</text>`;
    const cols = isLand ? 6 : 4;
    const rows = isLand ? 2 : 3;
    const g = (sw - 12) / cols;
    const cs = ['#fcdbbd', '#cfe6b8', '#f7d0ce', '#f8e3a3', '#e4dbf6', '#ffffff'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ours = r === rows - 1 && c === 1;
        s += `<rect x="${X + 6 + c * g + 3}" y="${Y + (isLand ? 40 : 48) + r * g}" width="${g - 6}" height="${g - 6}" rx="5" fill="${ours ? '#208655' : cs[(r * cols + c) % 6]}" stroke="#1d1b18" stroke-width="${ours ? 2 : 1}"/>`;
      }
    }
  } else if (screen === 'splash') {
    s +=
      `<rect ${R} fill="#cfe6b8"/>` +
      `<rect x="${w / 2 - 14}" y="${h / 2 - 14}" width="28" height="28" rx="7.5" fill="#208655" stroke="#1d1b18" stroke-width="1.5"/>` +
      `<path d="M${w / 2 - 6} ${h / 2 - 4}h12M${w / 2 - 6} ${h / 2 + 1}h12M${w / 2 - 6} ${h / 2 + 6}h8" stroke="#fff" stroke-width="2"/>`;
  } else if (screen === 'camera') {
    s +=
      `<rect ${R} fill="#141210"/>` +
      `<rect x="${X + 8}" y="${Y + 14}" width="${sw - 16}" height="${sh * 0.62}" rx="4" fill="#4a5560"/>` +
      `<circle cx="${X + sw / 2}" cy="${Y + 14 + sh * 0.31}" r="${Math.min(sw, sh) * 0.16}" fill="none" stroke="#f8e3a3" stroke-width="1.5"/>` +
      `<circle cx="${X + sw / 2}" cy="${Y + sh - 18}" r="10" fill="#fff" stroke="#888" stroke-width="2"/>`;
  }
  s += `<rect ${R} fill="url(#st-glass)" pointer-events="none"/>`;
  return s;
}

export function renderStudioPhone(screen: PhoneScreen, orient: PhoneOrientation): string {
  const d = phoneDims(orient);
  const wp = d.wp * ISO_U;
  const hp = d.hp * ISO_U;
  const t = 0.24 * ISO_U;

  // Molded warm stone dock centered cleanly underneath the phone base
  const padA = orient === 'p' ? 1.15 : 1.85;
  const padB = orient === 'p' ? 0.92 : 1.08;
  const padG = roundedPlinthGeometry(padA, padB, 0.22, 0.18);
  let s = '';
  s += `<g transform="translate(6 12)">`;
  s += `<path class="st-shadow" d="${padG.baseFootprint}" transform="translate(5 9)" opacity=".30" filter="url(#st-blur-lg)"/>`;
  s += `<path class="st-shadow" d="${padG.baseFootprint}" transform="translate(0 2.5)" opacity=".28" filter="url(#st-blur-sm)"/>`;
  s += `<path d="${padG.sideBody}" fill="url(#st-pad-side)"/>`;
  s += `<path d="${padG.rightShade}" fill="#3a2a14" opacity=".09"/>`;
  s += `<path d="${padG.topFace}" fill="url(#st-pad-top)"/>`;
  s += `<path d="${padG.topHighlight}" fill="#fff" opacity=".28" filter="url(#st-blur-sm)"/>`;
  s += `<path d="${padG.frontLip}" fill="none" stroke="#fff" stroke-opacity=".82" stroke-width="1.5" stroke-linecap="round" transform="translate(0 1.2)"/>`;
  s += `<path d="${padG.outerSilhouette}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>`;
  // Recessed dock groove where the phone sits physically seated
  s += `<ellipse cx="0" cy="-7" rx="${f(wp * 0.44)}" ry="${f(wp * 0.14)}" fill="#4a351c" opacity=".16"/>`;
  s += `</g>`;

  // Contact shadow of phone chassis on dock surface
  s += `<ellipse class="st-shadow" cx="${f(ISO_U * 0.14)}" cy="${f(ISO_U * 0.08)}" rx="${f(wp * 0.56)}" ry="${f(wp * 0.18)}" opacity=".34" filter="url(#st-blur-sm)"/>`;

  const BL: Pt = [-wp / 2, -wp / 4];
  const TL: Pt = [BL[0], BL[1] - hp];
  const TR: Pt = [wp / 2, wp / 4 - hp];
  const BR: Pt = [wp / 2, wp / 4];
  const k: Pt = [t, -t / 2];
  const add = (p: Pt): Pt => [p[0] + k[0], p[1] + k[1]];

  // Sleek dark slate 3D phone chassis
  s += `<polygon points="${f(TR[0])},${f(TR[1])} ${f(add(TR)[0])},${f(add(TR)[1])} ${f(add(BR)[0])},${f(add(BR)[1])} ${f(BR[0])},${f(BR[1])}" fill="#1d222b" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>`;
  s += `<polygon points="${f(TL[0])},${f(TL[1])} ${f(add(TL)[0])},${f(add(TL)[1])} ${f(add(TR)[0])},${f(add(TR)[1])} ${f(TR[0])},${f(TR[1])}" fill="#4a5263" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>`;
  // Live skewed display screen
  s += `<g transform="matrix(${(wp / d.PW).toFixed(4)} ${(wp / 2 / d.PW).toFixed(4)} 0 ${(hp / d.PH).toFixed(4)} ${f(TL[0])} ${f(TL[1])})">${renderStudioScreen(screen, orient)}</g>`;
  // Crisp outer front bezel frame
  s += `<polygon points="${f(TL[0])},${f(TL[1])} ${f(TR[0])},${f(TR[1])} ${f(BR[0])},${f(BR[1])} ${f(BL[0])},${f(BL[1])}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>`;
  // Grounded pill label below dock
  s += studioPill(orient === 'p' ? 'Device' : 'Device · landscape', 6, padG.S[1] + 24, '');
  return s;
}
