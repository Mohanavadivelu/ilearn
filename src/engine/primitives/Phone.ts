import { ISO_U, phoneDims, poly, type Pt } from '../iso-math';
import type { PhoneOrientation, PhoneScreen } from '../types';

function renderScreen(screen: PhoneScreen, orient: PhoneOrientation): string {
  const d = phoneDims(orient);
  const w = d.PW;
  const h = d.PH;
  const isLand = orient !== 'p';
  let s = `<rect x="0" y="0" width="${w}" height="${h}" rx="14" fill="#2a2622"/>`;
  const X = 6;
  const Y = 6;
  const sw = w - 12;
  const sh = h - 12;
  const R = `x="${X}" y="${Y}" width="${sw}" height="${sh}" rx="9"`;

  const renderApp = () => {
    let t = `<rect ${R} fill="#fffaf2"/><rect x="${X}" y="${Y}" width="${sw}" height="22" rx="9" fill="#fcdbbd"/><rect x="${X}" y="${Y + 12}" width="${sw}" height="10" fill="#fcdbbd"/><text x="${X + 8}" y="${Y + 16}" style="font-size:10px;font-weight:800;fill:#1d1b18">Notes</text>`;
    const cols = isLand ? 2 : 1;
    const cw = (sw - 12 - (cols - 1) * 6) / cols;
    const rows = isLand ? 2 : 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = X + 6 + c * (cw + 6);
        const y = Y + 28 + r * (isLand ? 30 : 33);
        t += `<rect x="${x}" y="${y}" width="${cw}" height="${isLand ? 24 : 27}" rx="5" fill="#f1e9dd" stroke="#d9cdbb"/><rect x="${x + 6}" y="${y + 6}" width="${cw * 0.6}" height="4" rx="2" fill="#7a6f61"/><rect x="${x + 6}" y="${y + 14}" width="${cw * 0.8}" height="3" rx="1.5" fill="#c3b7a5"/>`;
      }
    }
    t += `<circle cx="${X + sw - 14}" cy="${Y + sh - 14}" r="9" fill="#208655" stroke="#1d1b18" stroke-width="1.5"/><path d="M${X + sw - 18} ${Y + sh - 14}h8M${X + sw - 14} ${Y + sh - 18}v8" stroke="#fff" stroke-width="2"/>`;
    return t;
  };

  if (screen === 'app') {
    s += renderApp();
  } else if (screen === 'dialog') {
    s += renderApp() + `<rect ${R} fill="rgba(20,15,10,.5)"/>`;
    const dw = sw * 0.78;
    const dx = X + (sw - dw) / 2;
    const dy = Y + sh / 2 - 30;
    s += `<rect x="${dx}" y="${dy}" width="${dw}" height="60" rx="8" fill="#fffaf2" stroke="#1d1b18"/><rect x="${dx + 8}" y="${dy + 10}" width="${dw * 0.7}" height="4" rx="2" fill="#7a6f61"/><rect x="${dx + 8}" y="${dy + 19}" width="${dw * 0.5}" height="3" rx="1.5" fill="#c3b7a5"/><rect x="${dx + 8}" y="${dy + 38}" width="${dw / 2 - 12}" height="13" rx="6" fill="#f1e9dd"/><rect x="${dx + dw / 2 + 4}" y="${dy + 38}" width="${dw / 2 - 12}" height="13" rx="6" fill="#208655"/>`;
  } else if (screen === 'home') {
    s += `<rect ${R} fill="#cddff5"/><rect x="${X}" y="${Y + sh * 0.55}" width="${sw}" height="${sh * 0.45}" rx="9" fill="#e4dbf6"/><text x="${X + sw / 2}" y="${Y + 28}" text-anchor="middle" style="font-size:16px;font-weight:800;fill:#1d1b18">10:24</text>`;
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
    s += `<rect ${R} fill="#cfe6b8"/><rect x="${w / 2 - 14}" y="${h / 2 - 14}" width="28" height="28" rx="7" fill="#208655" stroke="#1d1b18" stroke-width="1.5"/><path d="M${w / 2 - 6} ${h / 2 - 4}h12M${w / 2 - 6} ${h / 2 + 1}h12M${w / 2 - 6} ${h / 2 + 6}h8" stroke="#fff" stroke-width="2"/>`;
  } else if (screen === 'camera') {
    s += `<rect ${R} fill="#141210"/><rect x="${X + 8}" y="${Y + 14}" width="${sw - 16}" height="${sh * 0.62}" rx="4" fill="#4a5560"/><circle cx="${X + sw / 2}" cy="${Y + 14 + sh * 0.31}" r="${Math.min(sw, sh) * 0.16}" fill="none" stroke="#f8e3a3" stroke-width="1.5"/><circle cx="${X + sw / 2}" cy="${Y + sh - 18}" r="10" fill="#fff" stroke="#888" stroke-width="2"/>`;
  }
  return s;
}

export function renderPhone(screen: PhoneScreen, orient: PhoneOrientation): string {
  const d = phoneDims(orient);
  const wp = d.wp * ISO_U;
  const hp = d.hp * ISO_U;
  const t = 0.2 * ISO_U;
  const BL: Pt = [-wp / 2, -wp / 4];
  const TL: Pt = [BL[0], BL[1] - hp];
  const TR: Pt = [wp / 2, wp / 4 - hp];
  const BR: Pt = [wp / 2, wp / 4];
  const k: Pt = [t, -t / 2];
  const add = (p: Pt): Pt => [p[0] + k[0], p[1] + k[1]];

  let s = `<ellipse class="shadow" cx="${(ISO_U * 0.45).toFixed(1)}" cy="${(ISO_U * 0.1).toFixed(1)}" rx="${(wp * 0.72).toFixed(1)}" ry="${(wp * 0.28).toFixed(1)}"/>`;
  s += `<g style="--c:#3a342c">${poly([TR, add(TR), add(BR), BR], 'fr')}${poly([TL, add(TL), add(TR), TR], 'ft')}</g>`;
  s += `<g transform="matrix(${(wp / d.PW).toFixed(4)} ${(wp / 2 / d.PW).toFixed(4)} 0 ${(hp / d.PH).toFixed(4)} ${TL[0].toFixed(1)} ${TL[1].toFixed(1)})">${renderScreen(screen, orient)}</g>`;
  s += poly([TL, TR, BR, BL], '').replace(
    '<polygon class=""',
    '<polygon fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"',
  );
  return s;
}
