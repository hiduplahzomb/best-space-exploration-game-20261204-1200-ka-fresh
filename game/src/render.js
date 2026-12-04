// Everything the eye sees: nebula space, ringed planets, stations, the ship, and the dense
// survey HUD — fuel, hull, cargo, credits, sector, speed, discovery log, star map and the
// mission contract — plus title, pause and contract-complete screens.
import { FIELD, FONT, FONT_MONO, MINERALS, PALETTE, SHIP, WORLD } from './config.js';
import { MISSIONS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_CONTRACT = 'contract';

// Seeded background stars, fixed per page load.
function makeStars(rng, count, w, h) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({ x: rng() * w, y: rng() * h, r: 0.5 + rng() * 1.6, tw: rng() * Math.PI * 2, c: rng() });
  }
  return stars;
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEBULAE = [
  { x: 900, y: 700, r: 900, c: 'rgba(120, 60, 200, 0.20)' },
  { x: 3200, y: 2400, r: 1100, c: 'rgba(20, 140, 180, 0.18)' },
  { x: 5400, y: 900, r: 950, c: 'rgba(220, 90, 60, 0.14)' },
  { x: 2400, y: 3600, r: 1000, c: 'rgba(200, 60, 140, 0.15)' },
  { x: 4800, y: 3300, r: 800, c: 'rgba(60, 180, 120, 0.13)' },
  { x: 600, y: 3200, r: 850, c: 'rgba(80, 100, 255, 0.16)' },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rng = mulberry(20261204);
  const starsFar = makeStars(rng, 260, WORLD.width, WORLD.height);
  const starsNear = makeStars(rng, 140, WORLD.width, WORLD.height);
  let scale = 1;
  let shipScreen = null;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function camera(state) {
    const cx = Math.max(FIELD.width / 2, Math.min(WORLD.width - FIELD.width / 2, state.ship.x));
    const cy = Math.max(FIELD.height / 2, Math.min(WORLD.height - FIELD.height / 2, state.ship.y));
    return { x: cx - FIELD.width / 2, y: cy - FIELD.height / 2 };
  }

  function toScreen(cam, x, y) {
    return { x: (x - cam.x) * scale + offsetX, y: (y - cam.y) * scale + offsetY };
  }

  function panel(x, y, w, h, alpha) {
    ctx.fillStyle = PALETTE.panel;
    ctx.globalAlpha = alpha ?? 1;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function bar(x, y, w, h, frac, color, bg) {
    ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  }

  function text(str, x, y, size, color, align, font, weight) {
    ctx.font = `${weight || 400} ${size}px ${font || FONT}`;
    ctx.fillStyle = color || PALETTE.text;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  // World labels: clamped inside the canvas, hidden when they would sit under a
  // HUD panel, with a dark pill so they stay readable over bright art.
  function hudRects() {
    const r = (x, y, w, h) => ({ x: x * scale + offsetX, y: y * scale + offsetY, w: w * scale, h: h * scale });
    return [
      r(0, 0, FIELD.width, 46),
      r(14, 52, 236, 510),
      r(14, FIELD.height - 150, 474, 136),
      r(FIELD.width - 240, 52, 224, 234),
      r(0, FIELD.height - 26, FIELD.width, 26),
      r(140, 56, 1000, 68),
    ];
  }

  function label(str, x, y, size, color, align, font, weight) {
    const a = align || 'center';
    ctx.font = `${weight || 400} ${size}px ${font || FONT}`;
    const w = ctx.measureText(str).width;
    let lx = x;
    if (a === 'center') lx = Math.max(w / 2 + 7, Math.min(canvas.width - w / 2 - 7, x));
    else if (a === 'left') lx = Math.max(4, Math.min(canvas.width - w - 10, x));
    else lx = Math.max(w + 10, Math.min(canvas.width - 4, x));
    const ly = Math.max(size + 8, Math.min(canvas.height - 8, y));
    const bx0 = a === 'center' ? lx - w / 2 - 5 : a === 'right' ? lx - w - 5 : lx - 5;
    const bx1 = a === 'center' ? lx + w / 2 + 5 : a === 'right' ? lx + 5 : lx + w + 5;
    const by0 = ly - size - 4;
    const by1 = ly + 5;
    for (const r of hudRects()) {
      if (bx0 < r.x + r.w && bx1 > r.x && by0 < r.y + r.h && by1 > r.y) return false;
    }
    ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
    ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    text(str, lx, ly, size, color, a, font, weight);
    return true;
  }

  function drawBackground(cam, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, '#070b1a');
    g.addColorStop(0.55, '#05070f');
    g.addColorStop(1, '#0a0616');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const n of NEBULAE) {
      const p = toScreen(cam, n.x, n.y);
      const r = n.r * scale;
      if (p.x < -r || p.x > canvas.width + r || p.y < -r || p.y > canvas.height + r) continue;
      const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      rg.addColorStop(0, n.c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }
    for (const layer of [starsFar, starsNear]) {
      for (const s of layer) {
        const p = toScreen(cam, s.x, s.y);
        if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) continue;
        const tw = 0.55 + 0.45 * Math.sin(t * 1.5 + s.tw);
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.c < 0.7 ? '#ffffff' : s.c < 0.85 ? '#cfe4ff' : '#ffe9b0';
        ctx.beginPath();
        ctx.arc(p.x, p.y, s.r * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(sys, cam) {
    const p = toScreen(cam, sys.x, sys.y);
    const r = sys.starR * scale;
    if (p.x < -r - 80 || p.x > canvas.width + r + 80 || p.y < -r - 80 || p.y > canvas.height + r + 80) return;
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2);
    glow.addColorStop(0, sys.star);
    glow.addColorStop(0.35, 'rgba(255,200,100,0.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, '#fff6d8');
    body.addColorStop(0.5, sys.star);
    body.addColorStop(1, '#b06a1e');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    const nearShip = shipScreen && Math.hypot(p.x - shipScreen.x, p.y - shipScreen.y) < 130 * scale;
    if (!nearShip) {
      label(sys.name, p.x, p.y + r + 16, 12, '#ffd27a', 'center', FONT, 600);
      if (!sys.found) label('? belum dipetakan', p.x, p.y + r + 30, 10, PALETTE.muted, 'center');
    }
  }

  function drawPlanet(planet, cam, t) {
    const p = toScreen(cam, planet.x, planet.y);
    const r = planet.radius * scale;
    if (p.x < -r - 120 || p.x > canvas.width + r + 120 || p.y < -r - 120 || p.y > canvas.height + r + 120) return;
    // orbit ring
    const sys = { x: planet.x, y: planet.y };
    void sys;
    if (planet.ring) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(220, 200, 160, 0.55)';
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.9, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220, 200, 160, 0.25)';
      ctx.lineWidth = Math.max(1, r * 0.07);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.25, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, planet.colorA);
    body.addColorStop(0.75, planet.colorB);
    body.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    if (planet.kind === 'gas') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let i = -2; i <= 2; i += 1) {
        ctx.fillRect(p.x - r, p.y + i * r * 0.42 - r * 0.08, r * 2, r * 0.16);
      }
      ctx.fillStyle = 'rgba(180,60,40,0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x + r * 0.3, p.y + r * 0.25, r * 0.32, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (planet.kind === 'rock' || planet.kind === 'ice') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let i = 0; i < 4; i += 1) {
        const a = i * 1.7 + planet.orbitAngle;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * r * 0.5, p.y + Math.sin(a) * r * 0.45, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (planet.kind === 'ocean') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x - r * 0.25, p.y - r * 0.3, r * 0.45, r * 0.18, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // gravity well hint
    ctx.strokeStyle = 'rgba(79, 216, 255, 0.20)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const nearShip = shipScreen && Math.hypot(p.x - shipScreen.x, p.y - shipScreen.y) < 90 * scale;
    if (!nearShip) {
      label(planet.name, p.x, p.y - r - 8, 11, planet.found ? '#eaf2ff' : '#93a7c9', 'center', FONT, 600);
      if (!planet.found) label('belum disurvei', p.x, p.y - r - 22, 9, PALETTE.muted, 'center');
      else label(planet.minerals.map((m) => MINERALS.find((x) => x.id === m).name).join(' • '), p.x, p.y + r + 15, 10, '#7dff9a', 'center');
    }
  }

  function drawBelts(galaxy, cam) {
    for (const belt of galaxy.belts) {
      const c = toScreen(cam, belt.x, belt.y);
      for (const dr of [-70, 0, 70]) {
        const rr = Math.max(4, (belt.r + dr) * scale);
        if (c.x < -rr || c.x > canvas.width + rr || c.y < -rr || c.y > canvas.height + rr) continue;
        ctx.strokeStyle = 'rgba(154, 143, 125, 0.30)';
        ctx.lineWidth = Math.max(1, 1.4 * scale);
        ctx.beginPath();
        ctx.arc(c.x, c.y, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const rock of belt.rocks) {
        const p = toScreen(cam, rock.x, rock.y);
        if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) continue;
        ctx.fillStyle = '#9a8f7d';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rock.r * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.arc(p.x - rock.r * 0.3 * scale, p.y - rock.r * 0.3 * scale, rock.r * 0.4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawStation(station, cam, t) {
    const p = toScreen(cam, station.x, station.y);
    const s = scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = '#c8d6ea';
    ctx.lineWidth = 2 * s;
    ctx.fillStyle = '#2a3a55';
    ctx.beginPath();
    ctx.arc(0, 0, 26 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 12 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#4fd8ff';
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + 0.4;
      ctx.strokeStyle = '#8fa8c8';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 26 * s, Math.sin(a) * 26 * s);
      ctx.lineTo(Math.cos(a) * 52 * s, Math.sin(a) * 52 * s);
      ctx.stroke();
      ctx.fillStyle = '#1c2f4d';
      ctx.fillRect(Math.cos(a) * 52 * s - 8 * s, Math.sin(a) * 52 * s - 8 * s, 16 * s, 16 * s);
    }
    const blink = Math.sin(t * 4) > 0;
    ctx.fillStyle = blink ? '#ff5c5c' : '#7a2a2a';
    ctx.beginPath();
    ctx.arc(0, -26 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    label(station.name, p.x, p.y - 62 * s, 12, '#ffd75e', 'center', FONT, 700);
    const shipNearStation = shipScreen && Math.hypot(p.x - shipScreen.x, p.y - shipScreen.y) < 130 * scale;
    if (!shipNearStation) label('STASIUN • tekan R untuk docking', p.x, p.y + 66 * s, 10, PALETTE.muted, 'center');
  }

  function drawSites(galaxy, cam, t) {
    for (const site of galaxy.sites) {
      const p = toScreen(cam, site.x, site.y);
      if (p.x < -40 || p.x > canvas.width + 40 || p.y < -40 || p.y > canvas.height + 40) continue;
      const color = site.kind === 'derelict' ? '#c78bff' : site.kind === 'anomaly' ? '#4fd8ff' : site.kind === 'ruin' ? '#ffd75e' : site.kind === 'beacon' ? '#7dff9a' : '#ff8a5c';
      const pulse = 1 + 0.25 * Math.sin(t * 3 + site.x);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10 * scale * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      if (site.kind === 'derelict') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(0.6);
        ctx.fillStyle = '#8a6bb8';
        ctx.fillRect(-14 * scale, -3 * scale, 28 * scale, 6 * scale);
        ctx.fillRect(-6 * scale, -9 * scale, 12 * scale, 6 * scale);
        ctx.restore();
      }
      label(site.found ? site.name : `${site.kind.toUpperCase()} • ???`, p.x, p.y - 16 * scale, 10, site.found ? color : PALETTE.muted, 'center', FONT, 600);
    }
    for (const a of galaxy.anomalies) {
      const p = toScreen(cam, a.x + Math.cos(a.phase + a.drift * t * 10) * 40, a.y + Math.sin(a.phase + a.drift * t * 10) * 40);
      if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) continue;
      ctx.strokeStyle = a.color;
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2 + a.phase);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      label(a.name, p.x, p.y - 22 * scale, 10, a.color, 'center', FONT, 600);
    }
  }

  function drawShip(state, cam, t) {
    const ship = state.ship;
    const p = toScreen(cam, ship.x, ship.y);
    for (const tr of state.trail) {
      const tp = toScreen(cam, tr.x, tr.y);
      ctx.globalAlpha = Math.max(0, tr.life * 1.4);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ship.angle + Math.PI / 2);
    const s = scale * (state.shipScale || 1);
    if (ship.thrusting) {
      const flick = 14 + Math.sin(t * 40) * 5;
      const flame = ctx.createLinearGradient(0, 10 * s, 0, (10 + flick) * s);
      flame.addColorStop(0, '#fff3c4');
      flame.addColorStop(0.5, '#ffb347');
      flame.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-6 * s, 10 * s);
      ctx.lineTo(0, (10 + flick) * s);
      ctx.lineTo(6 * s, 10 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#dfe9f7';
    ctx.strokeStyle = '#4fd8ff';
    ctx.shadowColor = 'rgba(79, 216, 255, 0.85)';
    ctx.shadowBlur = 16 * s;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(0, -18 * s);
    ctx.lineTo(11 * s, 10 * s);
    ctx.lineTo(4 * s, 6 * s);
    ctx.lineTo(0, 10 * s);
    ctx.lineTo(-4 * s, 6 * s);
    ctx.lineTo(-11 * s, 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1c2f4d';
    ctx.beginPath();
    ctx.arc(0, -6 * s, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4fd8ff';
    ctx.beginPath();
    ctx.arc(0, -6 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // mining beam
    if (state.mining) {
      const target = state.mining;
      const tp = toScreen(cam, target.x, target.y);
      ctx.strokeStyle = 'rgba(125, 255, 154, 0.85)';
      ctx.lineWidth = 2.5 * scale;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tp.x, tp.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const prog = state.miningProgress;
      ctx.fillStyle = 'rgba(10,16,32,0.85)';
      ctx.fillRect(p.x - 40 * scale, p.y - 34 * scale, 80 * scale, 8 * scale);
      ctx.fillStyle = '#7dff9a';
      ctx.fillRect(p.x - 40 * scale, p.y - 34 * scale, 80 * scale * prog, 8 * scale);
      text(`MENAMBANG ${target.name}… ${Math.round(prog * 100)}%`, p.x, p.y - 40 * scale, 10, '#7dff9a', 'center', FONT, 700);
    }
    // nav marker to nearest undiscovered site
    if (!state.dockedAt) {
      label('KSV Cakrawala', p.x, p.y + 26 * scale, 10, '#eaf2ff', 'center', FONT, 600);
    }
  }

  function drawMinimap(galaxy, state) {
    const mx = FIELD.width - 238;
    const my = 54;
    const mw = 222;
    const mh = 146;
    panel(mx, my, mw, mh);
    text('PETA BINTANG — LUMEN REACH', mx + 10, my + 16, 11, '#ffd75e', 'left', FONT, 700);
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    const ox = mx;
    const oy = my + 22;
    const h = mh - 22;
    const kx = mw / WORLD.width;
    const ky = h / WORLD.height;
    for (const sys of galaxy.systems) {
      ctx.fillStyle = sys.found ? sys.star : 'rgba(147,167,201,0.6)';
      ctx.beginPath();
      ctx.arc(ox + sys.x * kx, oy + sys.y * ky, sys.found ? 3.4 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const site of galaxy.sites) {
      if (!site.found) continue;
      ctx.fillStyle = '#c78bff';
      ctx.fillRect(ox + site.x * kx - 1.5, oy + site.y * ky - 1.5, 3, 3);
    }
    const vx = FIELD.width / WORLD.width;
    const vy = FIELD.height / WORLD.height;
    ctx.strokeStyle = 'rgba(79,216,255,0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + (state.ship.x - FIELD.width / 2) * kx, oy + (state.ship.y - FIELD.height / 2) * ky, FIELD.width * kx, FIELD.height * ky);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ox + state.ship.x * kx, oy + state.ship.y * ky, 3.6, 0, Math.PI * 2);
    ctx.fill();
    void sx; void sy; void vx; void vy;
    text(`${galaxy.systems.filter((s) => s.found).length}/14 sistem • ${galaxy.planets.filter((p) => p.found).length}/61 planet`, mx + 10, my + mh - 8, 10, PALETTE.muted);
  }

  function drawHUD(world, galaxy, state, screen) {
    const t = state.time;
    // --- top bar ---
    panel(0, 0, FIELD.width, 44);
    text('CAKRAWALA DRIFT', 16, 28, 20, '#ffd75e', 'left', FONT, 800);
    text('14 SISTEM • 61 PLANET • 48 SITUS • 6 MINERAL', 240, 28, 12, PALETTE.muted, 'left', FONT, 600);
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    text(`KREDIT ${state.credits.toLocaleString('en-US')} cr`, FIELD.width - 330, 28, 14, '#ffd75e', 'left', FONT_MONO, 700);
    text(`WAKTU ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, FIELD.width - 130, 28, 13, PALETTE.text, 'left', FONT_MONO, 600);

    // --- left column: ship status ---
    panel(16, 54, 232, 168);
    text('KSV CAKRAWALA', 28, 74, 12, '#4fd8ff', 'left', FONT, 800);
    text('BAHAN BAKAR', 28, 96, 10, PALETTE.muted);
    bar(28, 102, 196, 12, state.fuel / 100, state.fuel < 25 ? '#ff6b6b' : '#ffb347');
    text(`${Math.round(state.fuel)}%`, 218, 113, 11, '#ffffff', 'right', FONT_MONO, 700);
    text('HULL', 28, 132, 10, PALETTE.muted);
    bar(28, 138, 196, 12, state.hull / 100, state.hull < 30 ? '#ff6b6b' : '#7dff9a');
    text(`${Math.round(state.hull)}%`, 218, 149, 11, '#ffffff', 'right', FONT_MONO, 700);
    text('KECEPATAN', 28, 168, 10, PALETTE.muted);
    text(`${Math.round(state.speed * 0.62)} km/s`, 28, 186, 16, PALETTE.text, 'left', FONT_MONO, 700);
    text(`SEKTOR: ${state.sector.toUpperCase()}`, 28, 208, 11, '#ffd75e', 'left', FONT, 700);

    // --- cargo ---
    panel(16, 232, 232, 170);
    text(`CARGO  ${state.cargoUsed}/120`, 28, 252, 12, '#7dff9a', 'left', FONT, 800);
    let cy = 272;
    for (const m of MINERALS) {
      const n = state.cargo[m.id];
      ctx.fillStyle = m.color;
      ctx.fillRect(28, cy - 9, 10, 10);
      text(m.name, 44, cy, 11, PALETTE.text, 'left', FONT, 600);
      text(`${n} u`, 236, cy, 11, n > 0 ? PALETTE.text : PALETTE.muted, 'right', FONT_MONO, 700);
      cy += 19;
    }
    text(`Nilai muatan: ${(MINERALS.reduce((s, m) => s + state.cargo[m.id] * m.price, 0)).toLocaleString('en-US')} cr`, 28, cy + 8, 10, PALETTE.muted);

    // --- missions ---
    panel(16, 412, 232, 148);
    text('KONTRAK SURVEI — 6 MISI', 28, 420, 12, '#c78bff', 'left', FONT, 800);
    let my = 442;
    for (const m of MISSIONS) {
      const prog = missionProgress(world, m);
      const done = prog >= m.goal;
      ctx.fillStyle = done ? '#7dff9a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(33, my - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      if (done) {
        ctx.strokeStyle = '#0a1020';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(30, my - 4);
        ctx.lineTo(32.5, my - 1);
        ctx.lineTo(36.5, my - 7);
        ctx.stroke();
      }
      text(m.text, 44, my, 11, done ? '#7dff9a' : PALETTE.text, 'left', FONT, done ? 700 : 400);
      text(`${prog}/${m.goal}`, 236, my, 11, PALETTE.muted, 'right', FONT_MONO);
      my += 19;
    }

    // --- minimap + slingshot record ---
    drawMinimap(galaxy, state);
    panel(FIELD.width - 238, 210, 222, 74);
    text('REKOR SLINGSHOT', FIELD.width - 228, 228, 11, '#4fd8ff', 'left', FONT, 800);
    if (state.slingshotBest) {
      text(`${state.slingshotBest.planet}`, FIELD.width - 228, 248, 12, PALETTE.text, 'left', FONT, 700);
      text(`${state.slingshotBest.km} km • +${state.slingshotBest.bonus} km/s`, FIELD.width - 228, 266, 11, '#4fd8ff', 'left', FONT_MONO);
    } else {
      text('belum ada — terbang dekat planet!', FIELD.width - 228, 248, 11, PALETTE.muted);
    }
    text(`Assist: ${state.slingshots}× • Hemat fuel: ${Math.round(state.fuelSaved)}%`, FIELD.width - 228, 276, 10, PALETTE.muted);

    // --- discovery log, bottom ---
    panel(16, FIELD.height - 148, 470, 132);
    text('LOG PENEMUAN', 28, FIELD.height - 128, 12, '#7dff9a', 'left', FONT, 800);
    let ly = FIELD.height - 108;
    const entries = state.log.slice(0, 5);
    if (entries.length === 0) text('Belum ada penemuan — terbang ke planet terdekat.', 28, ly, 11, PALETTE.muted);
    for (const e of entries) {
      const mm = String(Math.floor(e.t / 60)).padStart(2, '0');
      const ss = String(Math.floor(e.t % 60)).padStart(2, '0');
      text(`${mm}:${ss}`, 28, ly, 10, PALETTE.muted, 'left', FONT_MONO);
      text(e.text, 72, ly, 11, PALETTE.text);
      ly += 18;
    }

    // --- controls hint ---
    text('WASD / klik mouse: terbang  •  E: tambang  •  R: docking  •  Spasi: rem  •  P: jeda', FIELD.width / 2 + 120, FIELD.height - 18, 11, PALETTE.muted, 'center');

    // --- centre-top mechanic banner ---
    if (state.banner && t < state.bannerUntil) {
      const b = state.banner;
      ctx.font = `800 21px ${FONT}`;
      const w = Math.min(980, Math.ceil(ctx.measureText(b.text).width) + 56);
      const bx = (FIELD.width - w) / 2;
      const by = 58;
      ctx.fillStyle = 'rgba(5, 10, 24, 0.88)';
      ctx.fillRect(bx, by, w, 64);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, w - 2, 62);
      text(b.text, FIELD.width / 2, by + 30, 21, b.color, 'center', FONT, 800);
      if (b.sub) text(b.sub, FIELD.width / 2, by + 52, 12, PALETTE.text, 'center', FONT, 400);
    }

    // --- docked strip ---
    if (state.dockedAt) {
      panel(FIELD.width / 2 - 190, FIELD.height - 44, 380, 30);
      text(`DOCKED — ${state.dockedAt.name} • bahan bakar & hull terisi • muatan terjual otomatis`, FIELD.width / 2, FIELD.height - 24, 12, '#ffd75e', 'center', FONT, 700);
    }
  }

  function missionProgress(world, m) {
    const s = world.state;
    if (m.key === 'systems') return Math.min(s.systems, m.goal);
    if (m.key === 'sites') return Math.min(s.sites, m.goal);
    if (m.key === 'mined') return Math.min(s.mined, m.goal);
    if (m.key === 'slingshots') return Math.min(s.slingshots, m.goal);
    if (m.key === 'derelict') return s.derelict;
    if (m.key === 'docked') return s.contractDone ? 1 : 0;
    return 0;
  }

  function drawTitle(world, galaxy, state) {
    const cam = camera(state);
    shipScreen = toScreen(cam, state.ship.x, state.ship.y);
    drawBackground(cam, state.time);
    for (const sys of galaxy.systems) drawStar(sys, cam);
    for (const p of galaxy.planets) drawPlanet(p, cam, state.time);
    ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    text('CAKRAWALA', FIELD.width / 2, 190, 84, '#ffd75e', 'center', FONT, 900);
    text('DRIFT', FIELD.width / 2, 268, 84, '#4fd8ff', 'center', FONT, 900);
    text('SLINGSHOT SURVEY — TERBANG DEKAT PLANET, DAPAT DORONGAN GRATIS', FIELD.width / 2, 312, 17, PALETTE.text, 'center', FONT, 700);
    text('14 SISTEM BINTANG  •  61 PLANET  •  48 SITUS  •  6 MINERAL  •  6 MISI KONTRAK', FIELD.width / 2, 344, 15, '#7dff9a', 'center', FONT, 700);
    panel(FIELD.width / 2 - 330, 380, 660, 118);
    text('Kamu pilot kapal survei KSV Cakrawala. Petakan Lumen Reach, tambang Aurium,', FIELD.width / 2, 412, 14, PALETTE.text, 'center');
    text('Velacite, Zenthium dan tiga mineral lain, dan temukan bangkai legendaris', FIELD.width / 2, 436, 14, PALETTE.text, 'center');
    text('SS Layar Patah — lalu pulang dengan cargo penuh.', FIELD.width / 2, 460, 14, PALETTE.text, 'center');
    text('SLINGSHOT: makin dekat lintasanmu ke planet, makin besar bonus kecepatan', FIELD.width / 2, 484, 13, '#4fd8ff', 'center', FONT, 700);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    text('TEKAN ENTER / KLIK UNTUK BERANGKAT', FIELD.width / 2, 560, 18, '#ffffff', 'center', FONT, 800);
    ctx.globalAlpha = 1;
    text('WASD / klik mouse: terbang   •   E: tambang   •   R: docking   •   Spasi: rem   •   P: jeda', FIELD.width / 2, 600, 12, PALETTE.muted, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    text('JEDA', FIELD.width / 2, FIELD.height / 2 - 10, 48, PALETTE.text, 'center', FONT, 900);
    text('Tekan P / Enter untuk lanjut', FIELD.width / 2, FIELD.height / 2 + 30, 15, PALETTE.muted, 'center');
  }

  function drawEnd(world, galaxy, state, contract) {
    const cam = camera(state);
    shipScreen = toScreen(cam, state.ship.x, state.ship.y);
    drawBackground(cam, state.time);
    for (const sys of galaxy.systems) drawStar(sys, cam);
    for (const st of galaxy.stations) drawStation(st, cam, state.time);
    drawShip(state, cam, state.time);
    ctx.fillStyle = 'rgba(3, 5, 12, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const title = contract ? 'KONTRAK SELESAI!' : 'MISI BERAKHIR';
    const color = contract ? '#ffd75e' : '#ff6b6b';
    text(title, FIELD.width / 2, 150, 52, color, 'center', FONT, 900);
    text(contract ? 'Lumen Reach berhasil dipetakan — KSV Cakrawala pulang dengan bangga.' : 'KSV Cakrawala tidak bisa melanjutkan. Kontrak belum selesai.', FIELD.width / 2, 190, 15, PALETTE.text, 'center');
    panel(FIELD.width / 2 - 300, 220, 600, 240);
    const rows = [
      ['Sistem dipetakan', `${state.systems} / 14`],
      ['Planet disurvei', `${galaxy.planets.filter((p) => p.found).length} / 61`],
      ['Situs ditemukan', `${state.sites} / 48`],
      ['Mineral ditambang', `${state.mined} unit`],
      ['Slingshot', `${state.slingshots}× — hemat fuel ${Math.round(state.fuelSaved)}%`],
      ['Rekor terdekat', state.slingshotBest ? `${state.slingshotBest.km} km di ${state.slingshotBest.planet}` : '—'],
      ['Kredit akhir', `${state.credits.toLocaleString('en-US')} cr`],
    ];
    let y = 256;
    for (const [k, v] of rows) {
      text(k, FIELD.width / 2 - 280, y, 14, PALETTE.muted);
      text(v, FIELD.width / 2 + 280, y, 14, PALETTE.text, 'right', FONT_MONO, 700);
      y += 30;
    }
    text('LOG PENEMUAN TERAKHIR', FIELD.width / 2, 492, 12, '#7dff9a', 'center', FONT, 800);
    let ly = 518;
    for (const e of state.log.slice(0, 5)) {
      text(e.text, FIELD.width / 2, ly, 12, PALETTE.text, 'center');
      ly += 19;
    }
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    text('TEKAN ENTER UNTUK TERBANG LAGI', FIELD.width / 2, 636, 16, '#ffffff', 'center', FONT, 800);
    ctx.globalAlpha = 1;
  }

  function draw(world, screen, best) {
    const { galaxy, state } = world;
    const cam = camera(state);
    shipScreen = toScreen(cam, state.ship.x, state.ship.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(world, galaxy, state);
      return;
    }
    if (screen === SCREEN_CONTRACT || screen === SCREEN_OVER) {
      drawEnd(world, galaxy, state, screen === SCREEN_CONTRACT);
      return;
    }
    drawBackground(cam, state.time);
    for (const sys of galaxy.systems) drawStar(sys, cam);
    drawBelts(galaxy, cam);
    for (const p of galaxy.planets) drawPlanet(p, cam, state.time);
    for (const st of galaxy.stations) drawStation(st, cam, state.time);
    drawSites(galaxy, cam, state.time);
    drawShip(state, cam, state.time);
    drawHUD(world, galaxy, state, screen);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, camera, toScreen };
}
