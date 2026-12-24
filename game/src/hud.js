// HUD and overlays: quest tracker, compass strip, minimap, full map,
// speedometer, dialogue, title, pause and victory screens. Panels are
// deep-teal parchment with gold trim, sized to stay readable when a
// screenshot is shrunk to thumbnail width.

import {
  WORLD_W, WORLD_H, LANDMARKS, NODES, ROADS, RIVER, LAKE, FIELDS, FORESTS,
  dist, clamp, routeAlongRoads, distToRiver,
} from './world.js';
import { QUESTS, currentObjective } from './quests.js';
import { pill, wrapText } from './render.js';

export const MINIMAP = { x: 1012, y: 16, w: 252, h: 168 };
export const TITLE_PLAY = { x: 64, y: 462, w: 252, h: 64 };
export const WIN_RESTART = { x: 514, y: 548, w: 252, h: 58 };

const PANEL = 'rgba(13,44,42,0.88)';
const GOLD = '#f2c14e';
const CREAM = '#fff6e0';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.75)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,224,0.16)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, r - 4); ctx.stroke();
}

function text(ctx, str, x, y, size, color = CREAM, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function clockLabel(state) {
  const mins = Math.floor(state.clockMin) % (24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  const phase = mins < 330 ? 'Night' : mins < 450 ? 'Dawn' : mins < 1020 ? 'Daytime'
    : mins < 1140 ? 'Golden hour' : mins < 1230 ? 'Dusk' : 'Night';
  return `${hh}:${mm} · ${phase}`;
}

export function locationName(state) {
  const p = state.player;
  let best = null, bestD = 460;
  for (const lm of LANDMARKS) {
    const d = dist(p.x, p.y, lm.x, lm.y);
    if (d < bestD) { best = lm; bestD = d; }
  }
  if (best) return best.name;
  if (distToRiver(p.x, p.y) < 240) return 'Glasswater Banks';
  if (p.x > 2750 && p.y > 620 && p.y < 1400) return 'Tideglass Lake Shore';
  if (p.y < 620) return 'North Pinewood';
  if (p.y > 1750 && p.x < 1600) return 'Sunpetal Lowlands';
  if (p.x > 2200) return 'East Vale Hills';
  return 'The Open Vale';
}

const focusOf = (state) => state.vehicleId
  ? state.vehicles.find((v) => v.id === state.vehicleId)
  : state.player;

function drawQuestPanel(ctx, state) {
  const x = 16, y = 16, w = 376, h = 158;
  panel(ctx, x, y, w, h);
  const objective = currentObjective(state);
  // Progress segments for the six deliveries.
  for (let i = 0; i < QUESTS.length; i++) {
    ctx.fillStyle = i < state.questIdx ? GOLD : i === state.questIdx ? '#7fe7f2' : 'rgba(255,246,224,0.22)';
    ctx.beginPath(); ctx.roundRect(x + 252 + i * 19, y + 17, 15, 9, 4); ctx.fill();
  }
  if (!objective) {
    text(ctx, '★ VALE COMPLETE ★', x + 20, y + 32, 17, GOLD, 900);
    text(ctx, 'Every parcel delivered. Roam free,', x + 20, y + 70, 18);
    text(ctx, 'hunt the last tideglass shards!', x + 20, y + 96, 18);
  } else {
    const { quest } = objective;
    text(ctx, `QUEST ${state.questIdx + 1} / ${QUESTS.length}`, x + 20, y + 30, 16, GOLD, 900);
    text(ctx, quest.title, x + 20, y + 60, 23, CREAM, 900);
    ctx.font = '600 17.5px system-ui, sans-serif';
    const lines = wrapText(ctx, `${objective.verb} at ${objective.place}`, w - 40);
    lines.slice(0, 2).forEach((line, i) => text(ctx, line, x + 20, y + 90 + i * 23, 17.5, '#d9f2e4', 600));
    const focus = focusOf(state);
    const metres = Math.round(dist(focus.x, focus.y, objective.npc.x, objective.npc.y) / 10);
    const carrying = state.phase === 'deliver' ? `Carrying: ${quest.item}` : `Reward: ${quest.reward} coins`;
    text(ctx, `◆ ${metres} m   ·   ${carrying}`, x + 20, y + h - 20, 16, '#ffe9a8', 800);
  }
}

function drawCompass(ctx, state, W) {
  const w = 520, x = W / 2 - w / 2, y = 14, h = 40;
  panel(ctx, x, y, w, h, 20);
  const focus = focusOf(state);
  const heading = ((focus.angle * 180 / Math.PI) + 90 + 360) % 360;
  const pxPerDeg = w / 150;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 8, y + 4, w - 16, h - 8, 16); ctx.clip();
  for (let deg = Math.floor((heading - 78) / 15) * 15; deg <= heading + 78; deg += 15) {
    const rel = ((deg - heading + 540) % 360) - 180;
    const tx = W / 2 + rel * pxPerDeg;
    const norm = ((deg % 360) + 360) % 360;
    const cardinal = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[norm];
    if (cardinal) {
      text(ctx, cardinal, tx, y + h / 2, norm % 90 === 0 ? 21 : 15, norm === 0 ? '#ff8a7a' : CREAM, 900, 'center');
    } else {
      ctx.strokeStyle = 'rgba(255,246,224,0.55)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(tx, y + 13); ctx.lineTo(tx, y + 27); ctx.stroke();
    }
  }
  const marker = (tx, ty, color, glyph) => {
    const bearing = ((Math.atan2(ty - focus.y, tx - focus.x) * 180 / Math.PI) + 90 + 360) % 360;
    const rel = clamp(((bearing - heading + 540) % 360) - 180, -72, 72);
    const mx = W / 2 + rel * pxPerDeg;
    ctx.save(); ctx.translate(mx, y + h / 2); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = color; ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
    text(ctx, glyph, mx, y + h / 2 + 1, 14, '#3a2a00', 900, 'center');
  };
  const objective = currentObjective(state);
  if (objective) marker(objective.npc.x, objective.npc.y, GOLD, '!');
  if (state.waypoint) marker(state.waypoint.x, state.waypoint.y, '#40e0ff', '◆');
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(W / 2 - 8, y - 2); ctx.lineTo(W / 2 + 8, y - 2); ctx.lineTo(W / 2, y + 9); ctx.closePath(); ctx.fill();
}

function drawMapBase(ctx, x, y, w, h, detailed) {
  const sx = (wx) => x + (wx / WORLD_W) * w;
  const sy = (wy) => y + (wy / WORLD_H) * h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, detailed ? 14 : 12); ctx.clip();
  ctx.fillStyle = '#8fbf6a'; ctx.fillRect(x, y, w, h);
  for (const f of FORESTS) {
    ctx.fillStyle = 'rgba(70,140,80,0.55)';
    ctx.beginPath(); ctx.ellipse(sx(f.x), sy(f.y), (f.r / WORLD_W) * w, (f.r / WORLD_H) * h * 0.82, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(38,96,54,0.85)';
    const step = detailed ? 92 : 150;
    for (let gx = f.x - f.r; gx < f.x + f.r; gx += step) {
      for (let gy = f.y - f.r; gy < f.y + f.r; gy += step) {
        const jx = gx + ((gx * 13 + gy * 7) % 37), jy = gy + ((gx * 5 + gy * 11) % 31);
        if (dist(jx, jy, f.x, f.y) > f.r * 0.92) continue;
        const px2 = sx(jx), py2 = sy(jy), s = detailed ? 6.5 : 3.4;
        ctx.beginPath();
        ctx.moveTo(px2, py2 - s); ctx.lineTo(px2 - s * 0.75, py2 + s * 0.7); ctx.lineTo(px2 + s * 0.75, py2 + s * 0.7);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  for (const f of FIELDS) {
    ctx.fillStyle = f.color;
    ctx.fillRect(sx(f.x), sy(f.y), (f.w / WORLD_W) * w, (f.h / WORLD_H) * h);
  }
  ctx.fillStyle = '#e6cf96';
  ctx.beginPath(); ctx.ellipse(sx(LAKE.x), sy(LAKE.y), ((LAKE.rx + 40) / WORLD_W) * w, ((LAKE.ry + 36) / WORLD_H) * h, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4aa8c4';
  ctx.beginPath(); ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD_W) * w, (LAKE.ry / WORLD_H) * h, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#4aa8c4'; ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(4, w * 0.036);
  ctx.beginPath();
  RIVER.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
  ctx.stroke();
  ctx.strokeStyle = '#e8d3a0'; ctx.lineWidth = detailed ? 7 : 4.4;
  for (const [a, b] of ROADS) {
    ctx.beginPath();
    ctx.moveTo(sx(NODES[a][0]), sy(NODES[a][1]));
    ctx.lineTo(sx(NODES[b][0]), sy(NODES[b][1]));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(154,116,72,0.8)'; ctx.lineWidth = 1.6;
  for (const [a, b] of ROADS) {
    ctx.beginPath();
    ctx.moveTo(sx(NODES[a][0]), sy(NODES[a][1]));
    ctx.lineTo(sx(NODES[b][0]), sy(NODES[b][1]));
    ctx.stroke();
  }
  ctx.restore();
  return { sx, sy };
}

function drawMinimap(ctx, state) {
  const { x, y, w, h } = MINIMAP;
  panel(ctx, x - 6, y - 6, w + 12, h + 40, 16);
  const { sx, sy } = drawMapBase(ctx, x, y, w, h, false);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.clip();
  const focus = focusOf(state);
  const objective = currentObjective(state);
  if (objective) {
    const route = routeAlongRoads(focus.x, focus.y, objective.npc.x, objective.npc.y);
    ctx.strokeStyle = '#ffbe28'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -state.time * 22;
    ctx.beginPath();
    route.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#fff6e0'; ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 5.4, 0, 6.29); ctx.fill(); ctx.stroke();
  }
  for (const v of state.vehicles) {
    ctx.fillStyle = '#e2703a'; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 1.6;
    ctx.fillRect(sx(v.x) - 5, sy(v.y) - 5, 10, 10); ctx.strokeRect(sx(v.x) - 5, sy(v.y) - 5, 10, 10);
  }
  if (state.waypoint) {
    const wx = sx(state.waypoint.x), wy = sy(state.waypoint.y);
    ctx.strokeStyle = '#0899bb'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(wx - 7, wy - 7); ctx.lineTo(wx + 7, wy + 7);
    ctx.moveTo(wx + 7, wy - 7); ctx.lineTo(wx - 7, wy + 7);
    ctx.stroke();
  }
  if (objective) {
    const tx = sx(objective.npc.x), ty = sy(objective.npc.y);
    ctx.strokeStyle = '#ffbe28'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(tx, ty, 10 + Math.sin(state.time * 4) * 2.6, 0, 6.29); ctx.stroke();
    text(ctx, '!', tx, ty + 1, 17, '#7a4d00', 900, 'center');
  }
  // Player arrow.
  ctx.save(); ctx.translate(sx(focus.x), sy(focus.y)); ctx.rotate(focus.angle);
  ctx.fillStyle = '#0d5c52'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-4, 0); ctx.lineTo(-9, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  text(ctx, 'TIDEGLASS VALE', x + 4, y + h + 17, 14.5, GOLD, 900);
  text(ctx, 'N ↑   M = full map', x + w - 4, y + h + 17, 14, CREAM, 700, 'right');
}

function drawStatus(ctx, state, H) {
  const x = 16, y = H - 122, w = 308, h = 106;
  panel(ctx, x, y, w, h);
  text(ctx, `◉ ${state.coins} coins`, x + 18, y + 26, 19, '#ffe9a8', 900);
  text(ctx, `◆ ${state.shards} / 36 shards`, x + 168, y + 26, 17, '#a8ecf5', 800);
  const stars = '★★★★★★'.slice(0, state.stars) + '☆☆☆☆☆☆'.slice(0, 6 - state.stars);
  text(ctx, stars, x + 18, y + 56, 20, GOLD, 900);
  text(ctx, clockLabel(state), x + w - 18, y + 56, 16, '#d9f2e4', 700, 'right');
  text(ctx, 'Stamina', x + 18, y + 86, 14.5, '#bfe3cf', 700);
  ctx.fillStyle = 'rgba(255,246,224,0.2)';
  ctx.beginPath(); ctx.roundRect(x + 92, y + 78, w - 112, 15, 7); ctx.fill();
  const ratio = state.player.stamina / 100;
  ctx.fillStyle = ratio > 0.28 ? '#7fc46a' : '#e2703a';
  if (ratio > 0.01) {
    ctx.beginPath(); ctx.roundRect(x + 92, y + 78, (w - 112) * ratio, 15, 7); ctx.fill();
  }
}

function drawSpeedometer(ctx, state, W, H) {
  const v = state.vehicles.find((item) => item.id === state.vehicleId);
  if (!v) return;
  const cx = W - 104, cy = H - 112, r = 78;
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.85)'; ctx.lineWidth = 3; ctx.stroke();
  const ratio = clamp(Math.abs(v.speed) / v.maxSpeed, 0, 1);
  ctx.strokeStyle = 'rgba(255,246,224,0.25)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r - 17, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
  ctx.strokeStyle = ratio > 0.82 ? '#e2703a' : GOLD;
  ctx.beginPath(); ctx.arc(cx, cy, r - 17, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * ratio)); ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * (0.78 + (1.44 * i) / 6);
    text(ctx, String(i * 20), cx + Math.cos(a) * (r - 36), cy + Math.sin(a) * (r - 36), 12.5, '#d9f2e4', 700, 'center');
  }
  text(ctx, String(Math.round(Math.abs(v.speed) / 4.6)), cx, cy - 4, 42, CREAM, 900, 'center');
  text(ctx, 'km/h', cx, cy + 26, 15, '#bfe3cf', 700, 'center');
  text(ctx, v.speed < -4 ? 'R' : 'D', cx, cy + 48, 17, v.speed < -4 ? '#ff8a7a' : '#7fc46a', 900, 'center');
  pill(ctx, cx - 26, cy - r - 24, `${v.name}${v.onRoad ? ' · road bonus' : v.terrain === 'water' ? ' · open water' : ' · rough ground'}`, {
    size: 15, bg: PANEL, border: 'rgba(242,193,78,0.7)',
  });
}

function drawLocationCard(ctx, state, W, H) {
  if (state.vehicleId) return;
  const w = 292, h = 82, x = W - w - 16, y = H - h - 16;
  panel(ctx, x, y, w, h);
  text(ctx, '⌖ ' + locationName(state), x + 18, y + 27, 19, CREAM, 900);
  const near = state.nearVehicle;
  text(ctx, near ? `Press E to drive the ${near.name}` : 'Click the world to set a waypoint',
    x + 18, y + 56, 15.5, near ? '#ffe9a8' : '#bfe3cf', 700);
}

function drawDialog(ctx, state, W, H) {
  if (!state.dialog) return;
  const w = 900, h = 154, x = W / 2 - w / 2, y = H - h - 18;
  panel(ctx, x, y, w, h, 18);
  const d = state.dialog;
  ctx.fillStyle = d.color || '#c0392b';
  ctx.beginPath(); ctx.arc(x + 64, y + 64, 42, 0, 6.29); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.stroke();
  text(ctx, d.name[0], x + 64, y + 66, 42, '#fff6e0', 900, 'center');
  text(ctx, d.name, x + 126, y + 34, 24, GOLD, 900);
  text(ctx, d.role || '', x + 126 + ctx.measureText(d.name).width + 34, y + 36, 16, '#bfe3cf', 600);
  ctx.font = '600 19px system-ui, sans-serif';
  wrapText(ctx, d.text, w - 170).slice(0, 3).forEach((line, i) =>
    text(ctx, line, x + 126, y + 70 + i * 27, 19, CREAM, 600));
  pill(ctx, x + w - 96, y + h - 26, 'E / Click ▸', { size: 15, bg: 'rgba(122,77,0,0.95)', border: GOLD });
}

export function drawHud(ctx, state, W, H) {
  drawQuestPanel(ctx, state);
  drawCompass(ctx, state, W);
  drawMinimap(ctx, state);
  drawStatus(ctx, state, H);
  drawSpeedometer(ctx, state, W, H);
  drawLocationCard(ctx, state, W, H);
  if (state.toast && state.time < state.toast.until) {
    pill(ctx, W / 2, 82, state.toast.text, { size: 17, bg: 'rgba(90,58,10,0.92)', border: GOLD, padX: 18 });
  }
  if (state.prompt && !state.dialog) {
    pill(ctx, W / 2, H - 92, state.prompt, { size: 19, bg: 'rgba(13,92,82,0.94)', border: '#7fe7f2', padX: 20 });
  }
  if (!state.dialog) {
    const hint = state.vehicleId
      ? 'W/S throttle · A/D steer · Space brake · E exit · M map · Click waypoint · Wheel zoom · Esc pause'
      : 'WASD move · Shift sprint · E talk / drive · M map · Click waypoint · Wheel zoom · R restart';
    pill(ctx, W / 2, H - 28, hint, { size: 15, bg: 'rgba(10,32,30,0.78)', padX: 18 });
  }
  drawDialog(ctx, state, W, H);
}

export function drawMapOverlay(ctx, state, W, H) {
  ctx.fillStyle = 'rgba(6,22,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  const px = 56, py = 34, pw = W - 112, ph = H - 68;
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 20); ctx.fill();
  ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(140,90,43,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(px + 10, py + 10, pw - 20, ph - 20, 15); ctx.stroke();
  ctx.font = '900 34px Georgia, serif'; ctx.fillStyle = '#274d42';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Map of Tideglass Vale', px + 34, py + 44);
  text(ctx, 'Golden route follows real roads · M or Esc to close', px + pw - 34, py + 46, 16, '#6e5a38', 700, 'right');
  const mx = px + 34, my = py + 78, mw = 806, mh = ph - 118;
  const { sx, sy } = drawMapBase(ctx, mx, my, mw, mh, true);
  ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 14); ctx.stroke();
  const focus = focusOf(state);
  const objective = currentObjective(state);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 14); ctx.clip();
  if (objective) {
    const route = routeAlongRoads(focus.x, focus.y, objective.npc.x, objective.npc.y);
    ctx.strokeStyle = '#e8930c'; ctx.lineWidth = 6; ctx.setLineDash([13, 10]);
    ctx.lineDashOffset = -state.time * 30; ctx.lineCap = 'round';
    ctx.beginPath();
    route.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (state.waypoint) {
    ctx.strokeStyle = '#0899bb'; ctx.lineWidth = 4; ctx.setLineDash([9, 8]);
    ctx.beginPath(); ctx.moveTo(sx(focus.x), sy(focus.y)); ctx.lineTo(sx(state.waypoint.x), sy(state.waypoint.y)); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '⚑', sx(state.waypoint.x), sy(state.waypoint.y) - 10, 26, '#0899bb', 900, 'center');
  }
  for (const v of state.vehicles) {
    ctx.fillStyle = '#e2703a'; ctx.strokeStyle = '#7a3c14'; ctx.lineWidth = 2;
    ctx.fillRect(sx(v.x) - 7, sy(v.y) - 7, 14, 14); ctx.strokeRect(sx(v.x) - 7, sy(v.y) - 7, 14, 14);
  }
  ctx.restore();
  // Landmark pins and names.
  for (const lm of LANDMARKS) {
    const lx = sx(lm.x), ly = sy(lm.y);
    ctx.fillStyle = '#c0392b'; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 6.29); ctx.fill(); ctx.stroke();
    text(ctx, '◆', lx, ly + 1, 12, '#fff6e0', 900, 'center');
    const alignRight = lm.id === 'lighthouse' || lm.id === 'grove';
    const labelX = alignRight ? lx - 16 : lx + 16;
    ctx.font = '800 18px system-ui, sans-serif';
    const tw = ctx.measureText(lm.name).width;
    ctx.fillStyle = 'rgba(255,248,226,0.92)';
    ctx.beginPath();
    ctx.roundRect(alignRight ? labelX - tw - 14 : labelX - 7, ly - 15, tw + 14, 30, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,90,43,0.7)'; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, lm.name, labelX, ly + 1, 18, '#274d42', 800, alignRight ? 'right' : 'left');
  }
  if (objective) {
    const tx = sx(objective.npc.x), ty = sy(objective.npc.y);
    ctx.strokeStyle = '#e8930c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(tx, ty, 17 + Math.sin(state.time * 4) * 3, 0, 6.29); ctx.stroke();
    pill(ctx, tx + 38, ty + 48, `${objective.npc.name} · quest`, { size: 15, bg: 'rgba(122,77,0,0.95)', border: GOLD });
  }
  // Player marker.
  ctx.save(); ctx.translate(sx(focus.x), sy(focus.y)); ctx.rotate(focus.angle);
  ctx.fillStyle = '#0d5c52'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-12, -10); ctx.lineTo(-5, 0); ctx.lineTo(-12, 10); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  pill(ctx, sx(focus.x), sy(focus.y) + 30, 'Wren · you', { size: 15, bg: 'rgba(13,92,82,0.94)', border: '#7fe7f2' });
  // Legend column.
  const lx = mx + mw + 30;
  text(ctx, 'LEGEND', lx, my + 18, 17, '#8c5a2b', 900);
  const legend = [
    ['#c0392b', '◆ Landmark'], ['#e8930c', '— Quest route (roads)'],
    ['#e2703a', '■ Vehicle (buggy/cart/boat)'], ['#0d5c52', '➤ You'],
    ['#0899bb', '⚑ Your waypoint'], ['#4aa8c4', 'Glasswater river & lake'],
    ['#2e6e3e', 'Forest'], ['#d9a83c', 'Farm fields'],
  ];
  legend.forEach(([color, label], i) => {
    const yy = my + 56 + i * 36;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(lx, yy - 10, 20, 20, 5); ctx.fill();
    text(ctx, label, lx + 30, yy + 1, 15.5, '#3d4a3a', 700);
  });
  const quest = objective?.quest;
  const cardY = my + 56 + legend.length * 36 + 14;
  ctx.fillStyle = 'rgba(39,77,66,0.94)';
  ctx.beginPath(); ctx.roundRect(lx - 8, cardY, pw - mw - 86, 154, 14); ctx.fill();
  if (quest) {
    text(ctx, `QUEST ${state.questIdx + 1}/6`, lx + 8, cardY + 24, 14, GOLD, 900);
    ctx.font = '800 17px system-ui, sans-serif';
    wrapText(ctx, quest.title, pw - mw - 118).slice(0, 2).forEach((line, i) =>
      text(ctx, line, lx + 8, cardY + 52 + i * 22, 17, CREAM, 800));
    ctx.font = '700 15px system-ui, sans-serif';
    wrapText(ctx, `${objective.verb} at ${objective.place}`, pw - mw - 118).slice(0, 3).forEach((line, i) =>
      text(ctx, line, lx + 8, cardY + 94 + i * 20, 15, '#a8ecf5', 700));
  } else {
    text(ctx, 'All deliveries done!', lx + 8, cardY + 40, 18, GOLD, 900);
    text(ctx, `Shards ${state.shards}/36 · ${state.coins} coins`, lx + 8, cardY + 74, 15.5, CREAM, 700);
  }
  // Compass rose and scale bar.
  const roseX = mx + 54, roseY = my + 56;
  ctx.fillStyle = 'rgba(255,248,226,0.9)';
  ctx.beginPath(); ctx.arc(roseX, roseY, 40, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, 'N', roseX, roseY - 24, 19, '#c0392b', 900, 'center');
  text(ctx, 'S', roseX, roseY + 25, 15, '#274d42', 900, 'center');
  text(ctx, 'W', roseX - 25, roseY, 15, '#274d42', 900, 'center');
  text(ctx, 'E', roseX + 25, roseY, 15, '#274d42', 900, 'center');
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(roseX, roseY - 15); ctx.lineTo(roseX - 6, roseY + 4); ctx.lineTo(roseX + 6, roseY + 4); ctx.closePath(); ctx.fill();
  const barW = (1000 / WORLD_W) * mw;
  ctx.fillStyle = '#274d42'; ctx.fillRect(mx + 22, my + mh - 26, barW / 2, 8);
  ctx.fillStyle = '#fff6e0'; ctx.fillRect(mx + 22 + barW / 2, my + mh - 26, barW / 2, 8);
  ctx.strokeStyle = '#274d42'; ctx.lineWidth = 2; ctx.strokeRect(mx + 22, my + mh - 26, barW, 8);
  text(ctx, '0', mx + 22, my + mh - 42, 13, '#274d42', 800, 'center');
  text(ctx, '100 m', mx + 22 + barW, my + mh - 42, 13, '#274d42', 800, 'center');
}

export function drawTitle(ctx, state, W, H) {
  const grad = ctx.createLinearGradient(0, 0, 640, 0);
  grad.addColorStop(0, 'rgba(8,34,32,0.94)');
  grad.addColorStop(0.78, 'rgba(8,34,32,0.86)');
  grad.addColorStop(1, 'rgba(8,34,32,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 680, H);
  text(ctx, 'AN ORIGINAL OPEN-WORLD DELIVERY ADVENTURE', 64, 66, 14.5, '#a8ecf5', 900);
  ctx.font = '900 76px Georgia, serif'; ctx.fillStyle = CREAM;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 4;
  ctx.fillText('Tideglass', 60, 128);
  ctx.fillStyle = GOLD;
  ctx.fillText('Vale', 60, 202);
  ctx.shadowOffsetY = 0;
  ctx.font = '600 19px system-ui, sans-serif';
  wrapText(ctx, 'You are Wren, the vale\'s courier. Carry six parcels between seven named landmarks — on foot, by dune buggy, cart and boat — over Stonebridge, through Mothwood, out to the lighthouse.', 470)
    .forEach((line, i) => text(ctx, line, 64, 262 + i * 27, 19, '#e6f2df', 600));
  const chips = ['7 landmarks', '6 delivery quests', 'Buggy · cart · boat', '36 tideglass shards'];
  let chipX = 64;
  chips.forEach((chip, i) => {
    ctx.font = '800 15px system-ui, sans-serif';
    const w = ctx.measureText(chip).width + 28;
    if (i === 2) { chipX = 64; }
    const cy = i < 2 ? 392 : 434;
    ctx.fillStyle = 'rgba(255,246,224,0.13)';
    ctx.beginPath(); ctx.roundRect(chipX, cy - 17, w, 34, 17); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.65)'; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, chip, chipX + w / 2, cy + 1, 15, '#ffe9a8', 800, 'center');
    chipX += w + 12;
  });
  const hover = state.mouse.x >= TITLE_PLAY.x && state.mouse.x <= TITLE_PLAY.x + TITLE_PLAY.w
    && state.mouse.y >= TITLE_PLAY.y && state.mouse.y <= TITLE_PLAY.y + TITLE_PLAY.h;
  ctx.fillStyle = hover ? '#ffc94d' : GOLD;
  ctx.beginPath(); ctx.roundRect(TITLE_PLAY.x, TITLE_PLAY.y, TITLE_PLAY.w, TITLE_PLAY.h, 16); ctx.fill();
  ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '▶  Start delivering', TITLE_PLAY.x + TITLE_PLAY.w / 2, TITLE_PLAY.y + TITLE_PLAY.h / 2 + 1, 24, '#3a2a00', 900, 'center');
  const controls = [
    ['WASD / arrows', 'Walk & steer'], ['E', 'Talk · enter / exit vehicle'],
    ['Shift', 'Sprint'], ['M', 'Full map'], ['Click', 'Set waypoint'],
    ['Wheel', 'Camera zoom'], ['Esc / P', 'Pause'], ['R', 'Restart'],
  ];
  controls.forEach(([key, what], i) => {
    const cx = 64 + (i % 2) * 252, cy = 566 + Math.floor(i / 2) * 36;
    ctx.fillStyle = 'rgba(255,246,224,0.16)';
    ctx.beginPath(); ctx.roundRect(cx, cy - 14, 108, 28, 7); ctx.fill();
    text(ctx, key, cx + 54, cy + 1, 14, '#ffe9a8', 900, 'center');
    text(ctx, what, cx + 118, cy + 1, 14.5, '#e6f2df', 600);
  });
  // First-delivery card over the living world, bottom right.
  const cardX = W - 392, cardY = H - 196;
  panel(ctx, cardX, cardY, 368, 172, 18);
  text(ctx, 'FIRST DELIVERY', cardX + 24, cardY + 32, 15, GOLD, 900);
  text(ctx, 'A Letter for the Miller', cardX + 24, cardY + 64, 23, CREAM, 900);
  text(ctx, 'Mira at Bramble Market → Tomas', cardX + 24, cardY + 96, 17, '#d9f2e4', 600);
  text(ctx, 'at Embermill · reward 40 coins', cardX + 24, cardY + 120, 17, '#d9f2e4', 600);
  text(ctx, 'Golden route = real roads, faster driving.', cardX + 24, cardY + 146, 15.5, '#a8ecf5', 700);
}

export function drawPause(ctx, W, H) {
  ctx.fillStyle = 'rgba(6,22,20,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 230, H / 2 - 130, 460, 260, 20);
  ctx.font = '900 44px Georgia, serif'; ctx.fillStyle = CREAM;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Paused', W / 2, H / 2 - 72);
  text(ctx, 'The vale waits for you, Wren.', W / 2, H / 2 - 26, 18, '#d9f2e4', 600, 'center');
  text(ctx, 'Esc / P — resume', W / 2, H / 2 + 22, 18, '#ffe9a8', 800, 'center');
  text(ctx, 'M — map      R — restart run', W / 2, H / 2 + 56, 18, '#ffe9a8', 800, 'center');
}

export function drawWin(ctx, state, W, H) {
  ctx.fillStyle = 'rgba(6,22,20,0.5)'; ctx.fillRect(0, 0, W, H);
  const w = 640, h = 520, x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 24);
  text(ctx, '★ ★ ★', W / 2, y + 52, 30, GOLD, 900, 'center');
  ctx.font = '900 52px Georgia, serif'; ctx.fillStyle = CREAM;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('The Vale Is Yours!', W / 2, y + 112);
  ctx.font = '600 18px system-ui, sans-serif';
  wrapText(ctx, 'Six parcels, seven landmarks, one courier. Mira rings the market bell as the star-map comes home.', 520)
    .forEach((line, i) => text(ctx, line, W / 2, y + 162 + i * 26, 18, '#d9f2e4', 600, 'center'));
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  const stats = [
    ['Deliveries', `${state.questIdx} / 6`],
    ['Coins earned', `${state.coins}`],
    ['Tideglass shards', `${state.shards} / 36`],
    ['Stars', `${state.stars} / 6`],
    ['Time on the road', `${mins}:${String(secs).padStart(2, '0')}`],
    ['Distance travelled', `${(state.distance / 1000).toFixed(1)} km`],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 70 + (i % 2) * 270, sy = y + 248 + Math.floor(i / 2) * 62;
    ctx.fillStyle = 'rgba(255,246,224,0.1)';
    ctx.beginPath(); ctx.roundRect(sx, sy - 24, 240, 50, 12); ctx.fill();
    text(ctx, label, sx + 18, sy - 8, 14, '#bfe3cf', 700);
    text(ctx, value, sx + 18, sy + 14, 21, '#ffe9a8', 900);
  });
  const hover = state.mouse.x >= WIN_RESTART.x && state.mouse.x <= WIN_RESTART.x + WIN_RESTART.w
    && state.mouse.y >= WIN_RESTART.y && state.mouse.y <= WIN_RESTART.y + WIN_RESTART.h;
  ctx.fillStyle = hover ? '#ffc94d' : GOLD;
  ctx.beginPath(); ctx.roundRect(WIN_RESTART.x, WIN_RESTART.y, WIN_RESTART.w, WIN_RESTART.h, 15); ctx.fill();
  ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '↻  Deliver again (R)', W / 2, WIN_RESTART.y + WIN_RESTART.h / 2 + 1, 21, '#3a2a00', 900, 'center');
}
