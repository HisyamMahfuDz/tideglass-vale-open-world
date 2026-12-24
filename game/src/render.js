// Rendering Tideglass Vale: layered procedural canvas art — biomes, roads,
// the Glasswater river and Stonebridge, villages, market stalls, forests,
// landmark structures, characters, animals and vehicles, all sorted by
// depth so trees and roofs overlap walkers naturally.

import {
  WORLD_W, WORLD_H, LANDMARKS, NODES, ROADS, RIVER, STREAM, LAKE, HOUSES, STALLS,
  FIELDS, FORESTS, LAMPS, CRATES, BRIDGE_RECT, DOCK_RECT, PLANK_BRIDGES,
  dist, clamp, routeAlongRoads,
} from './world.js';
import { QUEST_NPCS, currentObjective } from './quests.js';

export function pill(ctx, x, y, text, opts = {}) {
  const size = opts.size || 15;
  ctx.font = `${opts.weight || 700} ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + (opts.padX || 12) * 2;
  const h = size + 13;
  ctx.fillStyle = opts.bg || 'rgba(16,42,38,0.82)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  if (opts.border) { ctx.strokeStyle = opts.border; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.fillStyle = opts.fg || '#fff8e7';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  return w;
}

export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

const shadow = (ctx, x, y, rx, ry) => {
  ctx.fillStyle = 'rgba(24,48,32,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
};

function strokePath(ctx, points, width, color, dash) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawGround(ctx, state, view) {
  ctx.fillStyle = '#74b356';
  ctx.fillRect(view.x - 80, view.y - 80, view.w + 160, view.h + 160);
  for (const p of state.scatter.patches) {
    if (p.x < view.x - 340 || p.x > view.x + view.w + 340 || p.y < view.y - 240 || p.y > view.y + view.h + 240) continue;
    ctx.fillStyle = p.tone < 0.5 ? 'rgba(94,158,72,0.5)' : 'rgba(140,196,96,0.45)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, 6.29); ctx.fill();
  }
  // Forest floors and the sandy lake shore.
  for (const f of FORESTS) {
    ctx.fillStyle = 'rgba(52,110,62,0.55)';
    ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * 0.82, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(38,92,52,0.4)';
    ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * 0.66, f.r * 0.54, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#e6cf96';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 46, LAKE.ry + 42, 0, 0, 6.29); ctx.fill();
  // Farm fields with crop rows.
  for (const f of FIELDS) {
    if (f.x > view.x + view.w || f.x + f.w < view.x || f.y > view.y + view.h || f.y + f.h < view.y) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath(); ctx.roundRect(f.x, f.y, f.w, f.h, 18); ctx.fill();
    ctx.strokeStyle = f.crop; ctx.lineWidth = 5; ctx.globalAlpha = 0.65;
    for (let y = f.y + 22; y < f.y + f.h - 8; y += 26) {
      ctx.beginPath(); ctx.moveTo(f.x + 14, y);
      for (let x = f.x + 14; x <= f.x + f.w - 14; x += 34) ctx.lineTo(x, y + Math.sin(x * 0.05) * 3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(f.x, f.y, f.w, f.h, 18); ctx.stroke();
    // Field name plates only when Wren is near enough to read the sign.
    const focus = state.vehicleId
      ? state.vehicles.find((v) => v.id === state.vehicleId) : state.player;
    if (dist(focus.x, focus.y, f.x + 64, f.y + 24) < 460) {
      pill(ctx, f.x + 64, f.y + 24, f.label, { size: 14, bg: 'rgba(90,58,28,0.85)' });
    }
  }
  // Market plaza cobbles.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(1080, 1060, 300, 228, 0, 0, 6.29); ctx.clip();
  ctx.fillStyle = '#c9b18c';
  ctx.fillRect(760, 820, 640, 480);
  ctx.fillStyle = 'rgba(150,124,88,0.55)';
  for (let y = 842; y < 1290; y += 34) {
    for (let x = 782 + ((y / 34 | 0) % 2) * 20; x < 1390; x += 42) {
      ctx.beginPath(); ctx.ellipse(x, y, 17, 12, 0, 0, 6.29); ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#a5835a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(1080, 1060, 300, 228, 0, 0, 6.29); ctx.stroke();
  // Grass tufts and flowers.
  ctx.strokeStyle = 'rgba(46,110,52,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const t of state.scatter.tufts) {
    if (t.x < view.x || t.x > view.x + view.w || t.y < view.y || t.y > view.y + view.h) continue;
    const s = 9 * t.s;
    ctx.beginPath();
    ctx.moveTo(t.x - 4, t.y); ctx.lineTo(t.x - 6 + t.lean * 3, t.y - s);
    ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + t.lean * 4, t.y - s - 3);
    ctx.moveTo(t.x + 4, t.y); ctx.lineTo(t.x + 6 + t.lean * 3, t.y - s);
    ctx.stroke();
  }
  for (const f of state.scatter.flowers) {
    if (f.x < view.x || f.x > view.x + view.w || f.y < view.y || f.y > view.y + view.h) continue;
    ctx.fillStyle = f.c;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.29;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * f.s, f.y + Math.sin(a) * f.s, f.s * 0.72, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#f6b93b';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s * 0.62, 0, 6.29); ctx.fill();
  }
  // Vale rim: a pine-and-cliff border band, inside the world edge and
  // continuing past it, so any frame that reaches the edge shows forest
  // ridge — never a flat slab. Rows are culled to the view; positions are
  // hashed from their index so the ridge is identical every frame.
  ctx.fillStyle = '#56705f';
  ctx.fillRect(-520, -520, WORLD_W + 1040, 566);
  ctx.fillRect(-520, WORLD_H - 46, WORLD_W + 1040, 566);
  ctx.fillRect(-520, -520, 566, WORLD_H + 1040);
  ctx.fillRect(WORLD_W - 46, -520, 566, WORLD_H + 1040);
  const hash = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const ridgePine = (x, y, s, tone) => {
    if (x < view.x - 90 || x > view.x + view.w + 90 || y < view.y - 130 || y > view.y + view.h + 60) return;
    ctx.fillStyle = '#4c3a26';
    ctx.fillRect(x - 3.4 * s, y - 6 * s, 6.8 * s, 16 * s);
    const greens = ['#24513c', '#2c6247', '#357552', '#1f4734'];
    for (let i = 0; i < 3; i++) {
      const w = (56 - i * 13) * s, baseY = y - (8 + i * 24) * s;
      ctx.fillStyle = greens[(tone + i) % greens.length];
      ctx.beginPath();
      ctx.moveTo(x - w / 2, baseY); ctx.lineTo(x, baseY - 42 * s); ctx.lineTo(x + w / 2, baseY);
      ctx.closePath(); ctx.fill();
    }
  };
  const cliffRock = (x, y, s, tone) => {
    if (x < view.x - 90 || x > view.x + view.w + 90 || y < view.y - 90 || y > view.y + view.h + 90) return;
    ctx.fillStyle = tone % 2 ? '#71857a' : '#667c70';
    ctx.beginPath();
    ctx.moveTo(x - 34 * s, y + 16 * s);
    ctx.lineTo(x - 12 * s, y - 26 * s);
    ctx.lineTo(x + 16 * s, y - 18 * s);
    ctx.lineTo(x + 36 * s, y + 16 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,248,240,0.35)';
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 26 * s); ctx.lineTo(x + 4 * s, y - 20 * s); ctx.lineTo(x - 4 * s, y - 4 * s);
    ctx.closePath(); ctx.fill();
  };
  // Three staggered rows per edge: one inside the playable rim, two past
  // it, so zoom-out, shake and corner views all stay forested.
  let n = 0;
  for (let x = -180; x <= WORLD_W + 180; x += 57, n++) {
    ridgePine(x + hash(n) * 26, 30 + hash(n + 500) * 14, 0.95 + hash(n + 900) * 0.5, n);
    ridgePine(x + 28 + hash(n + 1300) * 26, -46 - hash(n + 1700) * 22, 1.1 + hash(n + 2100) * 0.55, n + 2);
    ridgePine(x + hash(n + 2500) * 30, -138 - hash(n + 2900) * 30, 1.25 + hash(n + 3300) * 0.6, n + 1);
    ridgePine(x + hash(n + 3700) * 26, WORLD_H + 20 - hash(n + 4100) * 14, 0.95 + hash(n + 4500) * 0.5, n + 3);
    ridgePine(x + 28 + hash(n + 4900) * 26, WORLD_H + 62 + hash(n + 5300) * 22, 1.1 + hash(n + 5700) * 0.55, n);
    if (n % 3 === 0) cliffRock(x + 44, 40, 0.9 + hash(n + 6100) * 0.5, n);
    if (n % 3 === 1) cliffRock(x + 20, WORLD_H - 26, 0.9 + hash(n + 6500) * 0.5, n + 1);
  }
  for (let y = -120; y <= WORLD_H + 120; y += 57, n++) {
    ridgePine(30 + hash(n) * 14, y + hash(n + 500) * 26, 0.95 + hash(n + 900) * 0.5, n + 1);
    ridgePine(-46 - hash(n + 1300) * 22, y + 28 + hash(n + 1700) * 26, 1.1 + hash(n + 2100) * 0.55, n + 3);
    ridgePine(-138 - hash(n + 2500) * 30, y + hash(n + 2900) * 30, 1.25 + hash(n + 3300) * 0.6, n);
    ridgePine(WORLD_W - 30 + hash(n + 3700) * 14, y + hash(n + 4100) * 26, 0.95 + hash(n + 4500) * 0.5, n + 2);
    ridgePine(WORLD_W + 62 + hash(n + 4900) * 22, y + 28 + hash(n + 5300) * 26, 1.1 + hash(n + 5700) * 0.55, n + 1);
    if (n % 3 === 2) cliffRock(40, y + 44, 0.9 + hash(n + 6100) * 0.5, n);
    if (n % 3 === 0) cliffRock(WORLD_W - 26, y + 20, 0.9 + hash(n + 6500) * 0.5, n + 1);
  }
}

function drawRoadsAndWater(ctx, state) {
  // Water in strict layers, same discipline as the roads: every sand bank
  // first (stream, river, lake shore), then every fill (stream, river,
  // lake), so each junction is swallowed by the bigger water — no rounded
  // end cap or sand border ever sits on top of a neighbour like a sticker.
  strokePath(ctx, STREAM, 66, '#e6cf96');
  strokePath(ctx, RIVER, 224, '#e6cf96');
  ctx.fillStyle = '#e6cf96';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 46, LAKE.ry + 42, 0, 0, 6.29); ctx.fill();
  strokePath(ctx, STREAM, 48, '#3d9dbd');
  strokePath(ctx, STREAM, 30, '#5db9d2');
  strokePath(ctx, RIVER, 182, '#3d9dbd');
  strokePath(ctx, RIVER, 128, '#5db9d2');
  ctx.fillStyle = '#3d9dbd';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5db9d2';
  ctx.beginPath(); ctx.ellipse(LAKE.x - 26, LAKE.y - 18, LAKE.rx * 0.78, LAKE.ry * 0.76, 0, 0, 6.29); ctx.fill();
  // Flow highlights last, over every fill.
  ctx.save();
  ctx.globalAlpha = 0.5;
  strokePath(ctx, RIVER.map(([x, y]) => [x - 26, y]), 7, '#cdeef5', [46, 70]);
  ctx.lineDashOffset = -state.time * 36;
  strokePath(ctx, RIVER.map(([x, y]) => [x + 30, y]), 5, '#e8f8fb', [30, 86]);
  ctx.globalAlpha = 0.55;
  ctx.lineDashOffset = -state.time * 30;
  strokePath(ctx, STREAM.map(([x, y]) => [x, y - 8]), 5, '#e8f8fb', [34, 64]);
  ctx.restore();
  ctx.strokeStyle = 'rgba(230,248,251,0.65)'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    const x = LAKE.x - 210 + i * 68, y = LAKE.y - 130 + ((i * 53) % 240);
    ctx.beginPath(); ctx.arc(x, y, 24 + (i % 3) * 9, 0.25, 2.2); ctx.stroke();
  }
  // Roads in strict layers — every dark border first, then every dirt
  // fill, then every pale crown — so junctions never show one segment's
  // outline looped across its neighbour's fill.
  for (const [width, color] of [[70, '#9a7448'], [58, '#d9b77c'], [44, '#e2c48d']]) {
    for (const [a, b] of ROADS) strokePath(ctx, [NODES[a], NODES[b]], width, color);
  }
  for (const [a, b] of ROADS) {
    const [ax, ay] = NODES[a], [bx, by] = NODES[b];
    const ang = Math.atan2(by - ay, bx - ax), px = Math.cos(ang + 1.57), py = Math.sin(ang + 1.57);
    strokePath(ctx, [[ax + px * 15, ay + py * 15], [bx + px * 15, by + py * 15]], 5, 'rgba(154,116,72,0.5)');
    strokePath(ctx, [[ax - px * 15, ay - py * 15], [bx - px * 15, by - py * 15]], 5, 'rgba(154,116,72,0.5)');
    strokePath(ctx, [[ax, ay], [bx, by]], 4, '#f7e8bd', [20, 26]);
  }
  // Plank bridges where roads cross the stream: deck along the road,
  // rails and posts at the edges, seams across the planks. The rectangle
  // drawn here is exactly the dry rectangle collision uses.
  for (const b of PLANK_BRIDGES) {
    ctx.save();
    ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.fillStyle = 'rgba(24,48,32,0.3)';
    ctx.beginPath(); ctx.roundRect(-b.halfLen + 5, -b.halfWid + 9, b.halfLen * 2, b.halfWid * 2, 9); ctx.fill();
    ctx.fillStyle = '#a9763f';
    ctx.beginPath(); ctx.roundRect(-b.halfLen, -b.halfWid, b.halfLen * 2, b.halfWid * 2, 8); ctx.fill();
    ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(110,69,32,0.75)'; ctx.lineWidth = 3;
    for (let x = -b.halfLen + 17; x < b.halfLen - 4; x += 18) {
      ctx.beginPath(); ctx.moveTo(x, -b.halfWid + 4); ctx.lineTo(x, b.halfWid - 4); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-b.halfLen + 6, 0); ctx.lineTo(b.halfLen - 6, 0); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#7a4a2b';
      ctx.beginPath(); ctx.roundRect(-b.halfLen, side * b.halfWid - 5, b.halfLen * 2, 10, 5); ctx.fill();
      ctx.fillStyle = '#5d3c1c';
      for (const px of [-b.halfLen + 10, -b.halfLen / 2, 0, b.halfLen / 2, b.halfLen - 10]) {
        ctx.beginPath(); ctx.arc(px, side * b.halfWid, 6.5, 0, 6.29); ctx.fill();
      }
    }
    ctx.restore();
  }
  // Stonebridge deck over the Glasswater.
  const br = BRIDGE_RECT;
  shadow(ctx, br.x + br.w / 2, br.y + br.h + 16, br.w / 2, 20);
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath(); ctx.roundRect(br.x - 8, br.y - 8, br.w + 16, br.h + 16, 14); ctx.fill();
  ctx.fillStyle = '#b7a582';
  ctx.beginPath(); ctx.roundRect(br.x, br.y, br.w, br.h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(120,96,62,0.7)'; ctx.lineWidth = 3;
  for (let x = br.x + 18; x < br.x + br.w; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, br.y + 5); ctx.lineTo(x, br.y + br.h - 5); ctx.stroke();
  }
  ctx.fillStyle = '#6e7c8a';
  ctx.fillRect(br.x - 6, br.y - 14, br.w + 12, 14);
  ctx.fillRect(br.x - 6, br.y + br.h, br.w + 12, 14);
  ctx.fillStyle = '#93a5b5';
  for (let x = br.x + 8; x < br.x + br.w; x += 44) {
    ctx.beginPath(); ctx.roundRect(x, br.y - 22, 16, 22, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x, br.y + br.h, 16, 22, 4); ctx.fill();
  }
  // Lake dock: the same rectangle the collision treats as dry planks.
  const dk = DOCK_RECT;
  shadow(ctx, dk.x + dk.w / 2, dk.y + dk.h + 12, dk.w / 2, 13);
  ctx.fillStyle = '#8c5a2b';
  ctx.beginPath(); ctx.roundRect(dk.x, dk.y, dk.w, dk.h, 7); ctx.fill();
  ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 3;
  for (let x = dk.x + 16; x < dk.x + dk.w - 6; x += 26) {
    ctx.beginPath(); ctx.moveTo(x, dk.y + 3); ctx.lineTo(x, dk.y + dk.h - 3); ctx.stroke();
  }
  ctx.strokeStyle = '#a9763f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(dk.x + 4, dk.y + dk.h / 2); ctx.lineTo(dk.x + dk.w - 4, dk.y + dk.h / 2); ctx.stroke();
  ctx.fillStyle = '#5d3c1c';
  for (const x of [dk.x + 26, dk.x + 106, dk.x + 184]) {
    ctx.beginPath(); ctx.arc(x, dk.y - 5, 8, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x, dk.y + dk.h + 5, 8, 0, 6.29); ctx.fill();
  }
}

function drawRouteAndBeacon(ctx, state) {
  const objective = currentObjective(state);
  const focus = state.vehicleId
    ? state.vehicles.find((v) => v.id === state.vehicleId)
    : state.player;
  if (objective && state.mode === 'play') {
    const route = routeAlongRoads(focus.x, focus.y, objective.npc.x, objective.npc.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(90,58,10,0.85)'; ctx.lineWidth = 12;
    ctx.lineCap = 'round'; ctx.setLineDash([2, 24]); ctx.lineDashOffset = -state.time * 46;
    ctx.beginPath();
    route.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,190,40,0.95)'; ctx.lineWidth = 7;
    ctx.lineCap = 'round'; ctx.setLineDash([2, 24]); ctx.lineDashOffset = -state.time * 46;
    ctx.beginPath();
    route.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
    // Beacon column over the objective.
    const { x, y } = objective.npc;
    const grad = ctx.createLinearGradient(x, y - 260, x, y);
    grad.addColorStop(0, 'rgba(255,205,60,0)');
    grad.addColorStop(1, 'rgba(255,205,60,0.5)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 34, y); ctx.lineTo(x - 10, y - 260); ctx.lineTo(x + 10, y - 260); ctx.lineTo(x + 34, y);
    ctx.closePath(); ctx.fill();
    const pulse = 30 + Math.sin(state.time * 3.4) * 7;
    ctx.strokeStyle = '#ffbe28'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y + 8, pulse + 16, (pulse + 16) * 0.42, 0, 0, 6.29); ctx.stroke();
    // The floating diamond marker is drawn last (drawBeaconMarker) so
    // roofs and canopies never hide the objective.
  }
  if (state.waypoint) {
    const { x, y } = state.waypoint;
    ctx.strokeStyle = 'rgba(64,224,255,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([12, 14]);
    ctx.beginPath(); ctx.moveTo(focus.x, focus.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#40e0ff';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 64); ctx.lineTo(x + 40, y - 50); ctx.lineTo(x, y - 36); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 66); ctx.stroke();
    pill(ctx, x + 6, y - 84, 'Waypoint', { size: 14, bg: 'rgba(8,80,100,0.88)' });
  }
}


// Floating objective diamond, drawn above buildings and labels.
function drawBeaconMarker(ctx, state) {
  const objective = currentObjective(state);
  if (!objective || state.mode !== 'play') return;
  const { x, y } = objective.npc;
  const bob = Math.sin(state.time * 3) * 7;
  ctx.save(); ctx.translate(x, y - 112 + bob); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffbe28'; ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.roundRect(-20, -20, 40, 40, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#5d3c00'; ctx.font = '900 31px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y - 111 + bob);
}

function drawTree(ctx, t, time) {
  shadow(ctx, t.x + 8, t.y + 12, 30 * t.s, 12 * t.s);
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(t.x - 5 * t.s, t.y - 8 * t.s, 10 * t.s, 24 * t.s);
  const greens = ['#2e7d46', '#37965a', '#46a35e', '#2f6f4f'];
  const base = greens[(t.hue * greens.length) | 0];
  if (t.pine) {
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 12) * t.s, y = t.y - (18 + i * 26) * t.s;
      ctx.fillStyle = i ? '#2f7a52' : '#276844';
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2, y); ctx.lineTo(t.x, y - 44 * t.s); ctx.lineTo(t.x + w / 2, y);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const blobs = [[0, -46, 34], [-26, -30, 25], [26, -30, 25], [0, -24, 28]];
    for (const [dx, dy, r] of blobs) {
      ctx.fillStyle = base;
      ctx.beginPath(); ctx.arc(t.x + dx * t.s, t.y + dy * t.s, r * t.s, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,220,0.2)';
    ctx.beginPath(); ctx.arc(t.x - 12 * t.s, t.y - 54 * t.s, 17 * t.s, 0, 6.29); ctx.fill();
    if (t.hue > 0.78) {
      ctx.fillStyle = '#e2703a';
      for (let i = 0; i < 6; i++) {
        const a = t.hue * 20 + i * 1.7;
        ctx.beginPath(); ctx.arc(t.x + Math.cos(a) * 26 * t.s, t.y - 38 * t.s + Math.sin(a) * 18 * t.s, 4.4 * t.s, 0, 6.29); ctx.fill();
      }
    }
  }
  // Mothwood glow motes near the grove.
  if (dist(t.x, t.y, 2480, 1780) < 460) {
    ctx.fillStyle = 'rgba(190,240,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const a = time * 0.9 + t.hue * 30 + i * 2.1;
      ctx.beginPath();
      ctx.arc(t.x + Math.cos(a) * 30 * t.s, t.y - 44 * t.s + Math.sin(a * 1.3) * 14, 3.2, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawHouse(ctx, h) {
  shadow(ctx, h.x + 10, h.y + h.h / 2 + 8, h.w * 0.58, 16);
  ctx.fillStyle = h.wall;
  ctx.beginPath(); ctx.roundRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,55,0.65)'; ctx.lineWidth = 3; ctx.stroke();
  // Timber beams.
  ctx.strokeStyle = 'rgba(140,100,60,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 + 6, h.y); ctx.lineTo(h.x + h.w / 2 - 6, h.y);
  ctx.moveTo(h.x - h.w / 4, h.y - h.h / 2 + 4); ctx.lineTo(h.x - h.w / 4, h.y + h.h / 2 - 4);
  ctx.moveTo(h.x + h.w / 4, h.y - h.h / 2 + 4); ctx.lineTo(h.x + h.w / 4, h.y + h.h / 2 - 4);
  ctx.stroke();
  // Roof with ridge, shingles and chimney.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 16, h.y - h.h / 2 + 12);
  ctx.lineTo(h.x - h.w * 0.3, h.y - h.h / 2 - 42);
  ctx.lineTo(h.x + h.w * 0.3, h.y - h.h / 2 - 42);
  ctx.lineTo(h.x + h.w / 2 + 16, h.y - h.h / 2 + 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const y = h.y - h.h / 2 + 12 - i * 13;
    ctx.beginPath(); ctx.moveTo(h.x - h.w / 2 - 12 + i * 9, y); ctx.lineTo(h.x + h.w / 2 + 12 - i * 9, y); ctx.stroke();
  }
  ctx.fillStyle = '#8d99a6';
  ctx.fillRect(h.x + h.w * 0.22, h.y - h.h / 2 - 62, 18, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(h.x + h.w * 0.22 + 9, h.y - h.h / 2 - 74, 8, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(h.x + h.w * 0.22 + 18, h.y - h.h / 2 - 88, 11, 0, 6.29); ctx.fill();
  // Door and lit windows with flower boxes.
  ctx.fillStyle = '#6e4520';
  ctx.beginPath(); ctx.roundRect(h.x - 15, h.y + h.h / 2 - 48, 30, 48, 12); ctx.fill();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath(); ctx.arc(h.x + 8, h.y + h.h / 2 - 24, 3.4, 0, 6.29); ctx.fill();
  for (const dx of [-h.w * 0.32, h.w * 0.32]) {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.roundRect(h.x + dx - 15, h.y - 8, 30, 32, 5); ctx.fill();
    ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(h.x + dx, h.y - 8); ctx.lineTo(h.x + dx, h.y + 24);
    ctx.moveTo(h.x + dx - 15, h.y + 8); ctx.lineTo(h.x + dx + 15, h.y + 8);
    ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(h.x + dx - 17, h.y + 24, 34, 8);
    ctx.fillStyle = '#ef7aa0';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(h.x + dx - 12 + i * 8, h.y + 24, 3.6, 0, 6.29); ctx.fill(); }
  }
}

function drawStall(ctx, s, showLabel) {
  shadow(ctx, s.x + 6, s.y + 40, 58, 13);
  ctx.fillStyle = '#8c5a2b';
  ctx.beginPath(); ctx.roundRect(s.x - 50, s.y - 6, 100, 44, 6); ctx.fill();
  ctx.fillStyle = s.goods;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(s.x - 38 + i * 13, s.y + 8 + (i % 2) * 12, 8, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(s.x - 54, s.y - 52, 7, 52); ctx.fillRect(s.x + 47, s.y - 52, 7, 52);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e0' : s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - 62 + i * 21, s.y - 34);
    ctx.lineTo(s.x - 52 + i * 21, s.y - 62);
    ctx.lineTo(s.x - 31 + i * 21, s.y - 62);
    ctx.lineTo(s.x - 41 + i * 21, s.y - 34);
    ctx.closePath(); ctx.fill();
  }
  // Stall signs are for shoppers standing at the counter, not billboards:
  // they appear only when Wren is close, keeping the plaza readable.
  if (showLabel) pill(ctx, s.x, s.y - 76, s.label, { size: 14, bg: 'rgba(90,58,28,0.88)' });
}

function drawLandmarkStructure(ctx, lm, time) {
  const { x, y } = lm;
  // Landmarks are the vale's skyline: mill, lighthouse and watchtower are
  // drawn well above house scale so each silhouette is unmistakable even
  // in a zoomed-out shot across the lake.
  const scale = { mill: 1.22, lighthouse: 1.25, tower: 1.22, grove: 1.12 }[lm.icon] || 1;
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale); ctx.translate(-x, -y);
  if (lm.icon === 'mill') {
    shadow(ctx, x + 12, y + 62, 66, 16);
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(x - 44, y + 62); ctx.lineTo(x - 30, y - 74); ctx.lineTo(x + 30, y - 74); ctx.lineTo(x + 44, y + 62);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,55,0.7)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#b5502f';
    ctx.beginPath(); ctx.moveTo(x - 40, y - 72); ctx.lineTo(x, y - 118); ctx.lineTo(x + 40, y - 72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6e4520';
    ctx.beginPath(); ctx.roundRect(x - 15, y + 14, 30, 48, 12); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 11, y - 52, 22, 24);
    // Phase offset keeps the sails diagonal at rest moments, so the tower
    // shows between them instead of hiding behind a vertical cross.
    ctx.save(); ctx.translate(x, y - 84); ctx.rotate(time * 0.55 + 0.62);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#f3e6c8'; ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(8, -12, 88, 24, 8); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(92, 0); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#5d3c1c'; ctx.beginPath(); ctx.arc(x, y - 84, 11, 0, 6.29); ctx.fill();
  } else if (lm.icon === 'lighthouse') {
    const beam = ctx.createLinearGradient(x, y - 150, x - 430, y - 60);
    beam.addColorStop(0, 'rgba(255,240,170,0.5)'); beam.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(x, y - 150); ctx.lineTo(x - 440, y - 150); ctx.lineTo(x - 440, y + 6); ctx.closePath(); ctx.fill();
    shadow(ctx, x + 12, y + 66, 58, 15);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f7ead2' : '#c0392b';
      const wTop = 30 + i * 4, wBot = 34 + i * 4, top = y - 128 + i * 40;
      ctx.beginPath();
      ctx.moveTo(x - wTop, top); ctx.lineTo(x + wTop, top);
      ctx.lineTo(x + wBot, top + 40); ctx.lineTo(x - wBot, top + 40);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#33414f'; ctx.fillRect(x - 38, y - 146, 76, 18);
    ctx.fillStyle = '#ffe98a'; ctx.fillRect(x - 24, y - 176, 48, 32);
    ctx.strokeStyle = '#33414f'; ctx.lineWidth = 4; ctx.strokeRect(x - 24, y - 176, 48, 32);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(x - 34, y - 176); ctx.lineTo(x, y - 212); ctx.lineTo(x + 34, y - 176); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6e4520';
    ctx.beginPath(); ctx.roundRect(x - 14, y + 24, 28, 44, 11); ctx.fill();
  } else if (lm.icon === 'tower') {
    shadow(ctx, x + 12, y + 64, 62, 15);
    ctx.fillStyle = '#93a5b5';
    ctx.beginPath();
    ctx.moveTo(x - 46, y + 64); ctx.lineTo(x - 36, y - 96); ctx.lineTo(x + 36, y - 96); ctx.lineTo(x + 46, y + 64);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,88,104,0.8)'; ctx.lineWidth = 3;
    for (let yy = y - 70; yy < y + 60; yy += 26) { ctx.beginPath(); ctx.moveTo(x - 42, yy); ctx.lineTo(x + 42, yy); ctx.stroke(); }
    ctx.fillStyle = '#71857a';
    for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 19 - 8, y - 122, 16, 28);
    ctx.fillRect(x - 50, y - 100, 100, 14);
    ctx.strokeStyle = '#5d3c1c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y - 100); ctx.lineTo(x, y - 176); ctx.stroke();
    ctx.fillStyle = '#2456a6';
    ctx.beginPath();
    ctx.moveTo(x, y - 176); ctx.lineTo(x + 52 + Math.sin(time * 4) * 5, y - 162); ctx.lineTo(x, y - 146);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 11, y - 66, 22, 30);
    ctx.fillStyle = '#4a3826';
    ctx.beginPath(); ctx.roundRect(x - 15, y + 18, 30, 46, 12); ctx.fill();
  } else if (lm.icon === 'grove') {
    shadow(ctx, x + 14, y + 66, 92, 20);
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 62); ctx.quadraticCurveTo(x - 14, y - 20, x + 6, y - 84); ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.quadraticCurveTo(x - 66, y - 76, x - 96, y - 118); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4, y - 58); ctx.quadraticCurveTo(x + 70, y - 84, x + 100, y - 126); ctx.stroke();
    for (const [dx, dy, r, c] of [[-84, -128, 58, '#3d8a5f'], [88, -136, 62, '#357a54'], [0, -164, 74, '#46a35e'], [-30, -104, 50, '#2f7a52'], [38, -100, 52, '#3d8a5f']]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,240,255,0.95)';
    for (let i = 0; i < 16; i++) {
      const a = time * 0.8 + i * 1.37;
      const mx = x + Math.cos(a) * (56 + (i % 4) * 26), my = y - 118 + Math.sin(a * 1.4) * 46;
      ctx.beginPath(); ctx.ellipse(mx - 5, my, 6, 3.4, -0.6, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(mx + 5, my, 6, 3.4, 0.6, 0, 6.29); ctx.fill();
    }
  } else if (lm.icon === 'farm') {
    // Hay bales and a scarecrow by the barn.
    for (const [dx, dy] of [[150, 40], [196, 76], [-170, 60]]) {
      shadow(ctx, x + dx, y + dy + 18, 30, 9);
      ctx.fillStyle = '#e3c65a'; ctx.beginPath(); ctx.arc(x + dx, y + dy, 27, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#c2a33d'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 17, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 8, 0, 6.29); ctx.stroke();
    }
    ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 90, y - 30); ctx.lineTo(x + 90, y + 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 52, y - 6); ctx.lineTo(x + 128, y - 14); ctx.stroke();
    ctx.fillStyle = '#d98a2b'; ctx.fillRect(x + 70, y - 26, 40, 48);
    ctx.fillStyle = '#f2d06b'; ctx.beginPath(); ctx.arc(x + 90, y - 42, 16, 0, 6.29); ctx.fill();
    ctx.fillRect(x + 64, y - 58, 52, 9);
  } else if (lm.icon === 'market') {
    // Market bell arch over the plaza centre.
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(x - 86, y - 118, 13, 118); ctx.fillRect(x + 73, y - 118, 13, 118);
    ctx.fillRect(x - 98, y - 134, 196, 17);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(x - 104, y - 134); ctx.lineTo(x, y - 176); ctx.lineTo(x + 104, y - 134); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5d3c1c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y - 117); ctx.lineTo(x, y - 96); ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.moveTo(x - 17, y - 66); ctx.quadraticCurveTo(x - 15, y - 96, x, y - 98);
    ctx.quadraticCurveTo(x + 15, y - 96, x + 17, y - 66); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 62, 6, 0, 6.29); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const bx = x - 84 + i * 21, by = y - 112 + Math.sin(i * 0.8) * 5;
      ctx.fillStyle = ['#c0392b', '#f2d06b', '#2456a6', '#3d7a44'][i % 4];
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 17, by); ctx.lineTo(bx + 8, by + 20); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCharacter(ctx, c, opts = {}) {
  const scale = opts.scale || 1;
  const bob = c.moving ? Math.abs(Math.sin(c.walkPhase || 0)) * 4 : Math.sin((c.walkPhase || 0) + c.x * 0.01) * 0.8;
  const x = c.x, y = c.y - bob;
  shadow(ctx, c.x, c.y + 20 * scale, 17 * scale, 6.5 * scale);
  const swing = c.moving ? Math.sin(c.walkPhase || 0) * 9 : 0;
  const flip = Math.cos(c.angle || 0) < -0.25 ? -1 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale * flip, scale);
  // Legs and boots.
  ctx.strokeStyle = opts.trousers || '#4a4a68'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-5 + swing * 0.7, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 8); ctx.lineTo(6 - swing * 0.7, 20); ctx.stroke();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.ellipse(-5 + swing * 0.7 + 3, 21, 6, 3.6, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6 - swing * 0.7 + 3, 21, 6, 3.6, 0, 0, 6.29); ctx.fill();
  // Backpack behind the body.
  if (opts.backpack) {
    ctx.fillStyle = '#b5502f';
    ctx.beginPath(); ctx.roundRect(-19, -16, 15, 27, 6); ctx.fill();
    ctx.fillStyle = '#e8b04b'; ctx.fillRect(-19, -6, 15, 6);
    ctx.fillStyle = '#f7ead2';
    ctx.beginPath(); ctx.roundRect(-17, -24, 12, 9, 4); ctx.fill();
  }
  // Wren's coral cloak flares behind the tunic so the courier reads at a
  // glance against every muted neighbour, even shrunk to thumbnail size.
  if (opts.cloak) {
    ctx.fillStyle = opts.cloak;
    ctx.beginPath();
    ctx.moveTo(-8, -19);
    ctx.quadraticCurveTo(-24 - swing * 0.35, 2, -19 - swing * 0.5, 19);
    ctx.quadraticCurveTo(-6, 14, 2, 17);
    ctx.quadraticCurveTo(10, 8, 8, -14);
    ctx.quadraticCurveTo(0, -21, -8, -19);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(-8, -18); ctx.quadraticCurveTo(-18, 0, -15, 15);
    ctx.quadraticCurveTo(-9, 6, -6, -12); ctx.closePath(); ctx.fill();
  }
  // Tunic body, belt, arms.
  ctx.fillStyle = c.tunic || '#2f6f6a';
  ctx.beginPath();
  ctx.moveTo(-12, 12); ctx.quadraticCurveTo(-14, -14, -7, -20);
  ctx.lineTo(9, -20); ctx.quadraticCurveTo(15, -12, 13, 12);
  ctx.quadraticCurveTo(0, 17, -12, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-11, -19, 7, 29);
  ctx.fillStyle = '#5d3c1c'; ctx.fillRect(-12, 3, 25, 6);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-3, 3.5, 7, 5);
  if (opts.satchel) {
    // Bright mail satchel on the hip — Wren's second unmistakable mark.
    ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -17); ctx.lineTo(11, 4); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a86e00'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(4, 2, 17, 15, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e4572e'; ctx.fillRect(4, 2, 17, 6);
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.roundRect(9, 9, 8, 6, 1.5); ctx.fill();
  }
  ctx.strokeStyle = c.tunic || '#2f6f6a'; ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(16 + swing * 0.55, 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-15 - swing * 0.55, 3); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(16 + swing * 0.55, 4, 4.4, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(-15 - swing * 0.55, 4, 4.4, 0, 6.29); ctx.fill();
  if (opts.parcel) {
    ctx.fillStyle = '#d9b77c'; ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(8, -8, 20, 16, 3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(18, 8); ctx.moveTo(8, 0); ctx.lineTo(28, 0); ctx.stroke();
  }
  // Head, hair or hat, face.
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(1, -31, 12.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = opts.hair || '#5d3c1c';
  ctx.beginPath(); ctx.arc(0, -35, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (c.hat) {
    ctx.fillStyle = c.hat;
    ctx.beginPath(); ctx.ellipse(1, -39, 17, 5.5, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-9, -52, 20, 14, 6); ctx.fill();
  }
  if (opts.scarf) {
    ctx.fillStyle = '#e2703a';
    ctx.beginPath(); ctx.roundRect(-10, -22, 23, 8, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, -16); ctx.lineTo(-20 - swing * 0.3, -2); ctx.lineTo(-7, -4); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2c2c34';
  ctx.beginPath(); ctx.arc(6, -31, 1.9, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(11.5, -31, 1.9, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a85f3d'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(8.5, -26, 3.6, 0.25, 2.4); ctx.stroke();
  ctx.fillStyle = 'rgba(239,122,160,0.55)';
  ctx.beginPath(); ctx.arc(3, -26, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawAnimal(ctx, a) {
  const flip = Math.cos(a.angle || 0) < 0 ? -1 : 1;
  const bob = a.moving ? Math.abs(Math.sin(a.walkPhase || 0)) * 2.4 : 0;
  shadow(ctx, a.x, a.y + 13, 19, 6);
  ctx.save(); ctx.translate(a.x, a.y - bob); ctx.scale(flip, 1);
  if (a.kind === 'sheep' || a.kind === 'goat') {
    ctx.strokeStyle = '#5d4a38'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    for (const dx of [-11, 10]) { ctx.beginPath(); ctx.moveTo(dx, 6); ctx.lineTo(dx, 15); ctx.stroke(); }
    ctx.fillStyle = a.kind === 'sheep' ? '#f7f2e4' : '#c9b18c';
    for (const [dx, dy, r] of [[-13, -3, 13], [0, -8, 16], [13, -3, 13], [0, 2, 15]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#4a3a2c';
    ctx.beginPath(); ctx.ellipse(24, -6, 9, 7.5, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(27, -8, 2.2, 0, 6.29); ctx.fill();
    if (a.kind === 'goat') {
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(20, -15, 7, 3.4, 5.6); ctx.stroke();
    }
  } else if (a.kind === 'duck') {
    ctx.fillStyle = '#f7f2e4';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 11, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2f8a6a';
    ctx.beginPath(); ctx.arc(15, -9, 8, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2b33d';
    ctx.beginPath(); ctx.moveTo(21, -10); ctx.lineTo(32, -7); ctx.lineTo(21, -4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,150,160,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(-22, 8, 15, 5, 0, 0, 6.29); ctx.stroke();
  } else if (a.kind === 'chicken') {
    ctx.strokeStyle = '#d98a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-3, 7); ctx.lineTo(-3, 14); ctx.moveTo(4, 7); ctx.lineTo(4, 14); ctx.stroke();
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, -0.25, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -10, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(10, -17, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(15, -17, 3.6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2b33d';
    ctx.beginPath(); ctx.moveTo(18, -11); ctx.lineTo(26, -8); ctx.lineTo(18, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-24, -14); ctx.lineTo(-20, 2); ctx.closePath(); ctx.fill();
  } else { // cat
    ctx.strokeStyle = '#e2703a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(-26, -12, -22, -24); ctx.stroke();
    ctx.fillStyle = '#e88a4a';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(15, -7, 8.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, -13); ctx.lineTo(11, -21); ctx.lineTo(15, -14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(20, -21); ctx.lineTo(22, -13); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c45f28'; ctx.lineWidth = 3;
    for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(dx, -9); ctx.lineTo(dx, 2); ctx.stroke(); }
  }
  ctx.restore();
}

function drawVehicle(ctx, v, occupied, time, showLabel) {
  // Vehicles are drawn large enough to read as machines, not toys: the
  // buggy especially, at roughly 1.35x its first-pass size.
  const scale = v.kind === 'buggy' ? 1.35 : v.kind === 'boat' ? 1.16 : 1.14;
  shadow(ctx, v.x + 6, v.y + 30 * scale, (v.kind === 'cart' ? 58 : 54) * scale, 15 * scale);
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle); ctx.scale(scale, scale);
  if (v.kind === 'boat') {
    if (Math.abs(v.speed) > 20) {
      ctx.strokeStyle = 'rgba(230,248,251,0.8)'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
      const wake = Math.abs(v.speed) * 0.36;
      ctx.beginPath(); ctx.moveTo(-44, -10); ctx.lineTo(-44 - wake, -30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-44, 10); ctx.lineTo(-44 - wake, 30); ctx.stroke();
      ctx.strokeStyle = 'rgba(230,248,251,0.45)';
      ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-46 - wake * 0.8, 0); ctx.stroke();
    }
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(58, 0); ctx.quadraticCurveTo(30, -27, -38, -24);
    ctx.quadraticCurveTo(-54, 0, -38, 24); ctx.quadraticCurveTo(30, 27, 58, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.moveTo(50, 0); ctx.quadraticCurveTo(26, -20, -32, -18);
    ctx.quadraticCurveTo(-44, 0, -32, 18); ctx.quadraticCurveTo(26, 20, 50, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9b77c';
    ctx.fillRect(-26, -16, 12, 32); ctx.fillRect(8, -17, 12, 34);
    ctx.strokeStyle = '#5d3c1c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, -58); ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.moveTo(-2, -56); ctx.lineTo(-2, -6); ctx.lineTo(34, -8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(-4, -58); ctx.lineTo(18, -52); ctx.lineTo(-4, -45); ctx.closePath(); ctx.fill();
  } else if (v.kind === 'cart') {
    ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(34, -13); ctx.lineTo(78, -20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, 13); ctx.lineTo(78, 20); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(-6, side * 33);
      ctx.fillStyle = '#4a3220'; ctx.beginPath(); ctx.arc(0, 0, 21, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#d9b77c'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 3.4;
      for (let i = 0; i < 4; i++) {
        const a = v.x * 0.02 + i * 1.57;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#a9763f';
    ctx.beginPath(); ctx.roundRect(-48, -27, 92, 54, 8); ctx.fill();
    ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(110,69,32,0.65)'; ctx.lineWidth = 3;
    for (let x = -34; x < 42; x += 16) { ctx.beginPath(); ctx.moveTo(x, -25); ctx.lineTo(x, 25); ctx.stroke(); }
    ctx.fillStyle = '#c98d4b'; ctx.strokeStyle = '#8c5a2b';
    ctx.beginPath(); ctx.roundRect(-40, -20, 34, 30, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.ellipse(14, -9, 19, 14, 0.2, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(20, 13, 16, 12, -0.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(46, -24, 6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(46, 24, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3d7a44';
    ctx.beginPath(); ctx.roundRect(-44, -30, 88, 9, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-44, 21, 88, 9, 4); ctx.fill();
  } else {
    // Dune buggy, top-down with roll cage and big rear tyres.
    for (const [wx, wy, wr] of [[34, -27, 14], [34, 27, 14], [-34, -29, 17], [-34, 29, 17]]) {
      ctx.fillStyle = '#26262e';
      ctx.beginPath(); ctx.roundRect(wx - wr, wy - 9, wr * 2, 18, 8); ctx.fill();
      ctx.fillStyle = '#4a4a58';
      ctx.beginPath(); ctx.roundRect(wx - wr + 5, wy - 5, wr * 2 - 10, 10, 5); ctx.fill();
      ctx.fillStyle = '#c9d2da';
      ctx.beginPath(); ctx.arc(wx, wy, 5.5, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.moveTo(56, 0); ctx.quadraticCurveTo(52, -22, 26, -25);
    ctx.lineTo(-40, -24); ctx.quadraticCurveTo(-54, 0, -40, 24);
    ctx.lineTo(26, 25); ctx.quadraticCurveTo(52, 22, 56, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.roundRect(18, -18, 30, 12, 6); ctx.fill();
    ctx.fillStyle = '#33414f';
    ctx.beginPath(); ctx.roundRect(-24, -19, 40, 38, 9); ctx.fill();
    ctx.fillStyle = '#5b7f9e';
    ctx.beginPath(); ctx.roundRect(12, -17, 12, 34, 5); ctx.fill();
    ctx.strokeStyle = '#26262e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(-26, -21, 44, 42, 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, -21); ctx.lineTo(18, 21); ctx.moveTo(-26, 21); ctx.lineTo(18, -21); ctx.stroke();
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(52, -14, 6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(52, 14, 6, 0, 6.29); ctx.fill();
    if (Math.abs(v.speed) > 30) {
      ctx.fillStyle = 'rgba(255,240,170,0.2)';
      ctx.beginPath(); ctx.moveTo(56, -16); ctx.lineTo(150, -38); ctx.lineTo(150, 38); ctx.lineTo(56, 16); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#fff3d6';
    ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('7', 34, 1);
  }
  if (occupied) {
    // Wren at the controls: coral cloak, bright teal shoulders, scarf —
    // the same marks as on foot, so the driver is never anonymous.
    const seatX = v.kind === 'boat' ? -20 : -7;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.ellipse(seatX - 7, 0, 13, 17, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#12a594';
    ctx.beginPath(); ctx.arc(seatX, 0, 14.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(seatX - 3, 11, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f0c297';
    ctx.beginPath(); ctx.arc(seatX + 2, 0, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath(); ctx.arc(seatX, 0, 11, 1.15, 5.15); ctx.fill();
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.arc(seatX + 1, 0, 12.6, 2.35, 3.95); ctx.stroke();
  }
  ctx.restore();
  if (occupied) {
    pill(ctx, v.x, v.y - 66 * scale, `Wren · ${v.name}`, {
      size: 15, bg: 'rgba(13,92,82,0.94)', border: '#7fe7f2',
    });
  } else if (showLabel) {
    pill(ctx, v.x, v.y - 60 * scale, `${v.name} · E`, { size: 14, bg: 'rgba(30,48,64,0.85)', border: 'rgba(255,220,130,0.8)' });
  }
}

function drawShard(ctx, s, time) {
  const bob = Math.sin(time * 2.6 + s.phase) * 5;
  const glow = ctx.createRadialGradient(s.x, s.y - 16 + bob, 2, s.x, s.y - 16 + bob, 42);
  glow.addColorStop(0, 'rgba(110,240,255,0.75)'); glow.addColorStop(1, 'rgba(110,240,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(s.x, s.y - 16 + bob, 42, 0, 6.29); ctx.fill();
  ctx.save(); ctx.translate(s.x, s.y - 16 + bob); ctx.rotate(Math.sin(time * 1.8 + s.phase) * 0.24);
  ctx.fillStyle = '#7fe7f2'; ctx.strokeStyle = '#1b7f96'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -21); ctx.lineTo(12, -4); ctx.lineTo(6, 18); ctx.lineTo(-7, 18); ctx.lineTo(-13, -4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(6, -3); ctx.lineTo(-2, 12); ctx.lineTo(-7, -4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(127,231,242,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 8, 19 + Math.sin(time * 3 + s.phase) * 3, 7, 0, 0, 6.29); ctx.stroke();
}

export function drawWorld(ctx, state, W, H) {
  const cam = state.camera;
  const view = {
    x: cam.x - W / 2 / cam.zoom, y: cam.y - H / 2 / cam.zoom,
    w: W / cam.zoom, h: H / cam.zoom,
  };
  ctx.save();
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
  ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  drawGround(ctx, state, view);
  drawRoadsAndWater(ctx, state);
  drawRouteAndBeacon(ctx, state);

  for (const s of state.scatter.shards) {
    if (!s.taken && s.x > view.x - 60 && s.x < view.x + view.w + 60 && s.y > view.y - 60 && s.y < view.y + view.h + 60) {
      drawShard(ctx, s, state.time);
    }
  }

  // Depth-sorted drawables.
  const drawables = [];
  const inView = (x, y, pad = 190) => x > view.x - pad && x < view.x + view.w + pad && y > view.y - pad && y < view.y + view.h + pad;
  for (const t of state.scatter.trees) if (inView(t.x, t.y)) drawables.push({ y: t.y + 14, fn: () => drawTree(ctx, t, state.time) });
  for (const r of state.scatter.rocks) if (inView(r.x, r.y, 90)) drawables.push({
    y: r.y + 8,
    fn: () => {
      shadow(ctx, r.x + 5, r.y + 10, 24 * r.s, 8 * r.s);
      ctx.fillStyle = '#8d99a6';
      ctx.beginPath();
      ctx.moveTo(r.x - 24 * r.s, r.y + 10 * r.s);
      ctx.lineTo(r.x - 12 * r.s, r.y - 18 * r.s);
      ctx.lineTo(r.x + 10 * r.s, r.y - 24 * r.s);
      ctx.lineTo(r.x + 25 * r.s, r.y + 8 * r.s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#aebbc7';
      ctx.beginPath();
      ctx.moveTo(r.x - 12 * r.s, r.y - 18 * r.s);
      ctx.lineTo(r.x + 10 * r.s, r.y - 24 * r.s);
      ctx.lineTo(r.x + 4 * r.s, r.y - 2 * r.s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(90,150,80,0.8)';
      ctx.beginPath(); ctx.ellipse(r.x - 4 * r.s, r.y - 16 * r.s, 11 * r.s, 5 * r.s, -0.4, 0, 6.29); ctx.fill();
    },
  });
  for (const b of state.scatter.bushes) if (inView(b.x, b.y, 80)) drawables.push({
    y: b.y + 8,
    fn: () => {
      shadow(ctx, b.x + 4, b.y + 9, 22 * b.s, 7 * b.s);
      ctx.fillStyle = b.hue > 0.5 ? '#3d8a4a' : '#357a44';
      for (const [dx, dy, r] of [[-14, 0, 15], [0, -9, 18], [14, 0, 15]]) {
        ctx.beginPath(); ctx.arc(b.x + dx * b.s, b.y + dy * b.s, r * b.s, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#ef7aa0';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(b.x + Math.cos(b.hue * 20 + i * 1.8) * 15 * b.s, b.y - 8 * b.s + Math.sin(i * 2.2) * 7, 3.2, 0, 6.29); ctx.fill();
      }
    },
  });
  // Name plates are proximity signs, not billboards: ambient neighbours,
  // stalls and parked vehicles label themselves only near Wren, while the
  // quest target always does. This keeps crowded scenes readable.
  const focus = state.vehicleId
    ? state.vehicles.find((v) => v.id === state.vehicleId) : state.player;
  const nearFocus = (x, y, range) => dist(focus.x, focus.y, x, y) < range;
  for (const h of HOUSES) if (inView(h.x, h.y, 260)) drawables.push({ y: h.y + h.h / 2, fn: () => drawHouse(ctx, h) });
  for (const s of STALLS) if (inView(s.x, s.y)) {
    const show = nearFocus(s.x, s.y, 132);
    drawables.push({ y: s.y + 40, fn: () => drawStall(ctx, s, show) });
  }
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y, 340)) drawables.push({ y: lm.y + 66, fn: () => drawLandmarkStructure(ctx, lm, state.time) });
  for (const [x, y] of CRATES) if (inView(x, y, 90)) drawables.push({
    y: y + 18,
    fn: () => {
      shadow(ctx, x + 4, y + 18, 26, 8);
      ctx.fillStyle = '#c98d4b'; ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x - 20, y - 16, 40, 34, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 20, y - 16); ctx.lineTo(x + 20, y + 18); ctx.moveTo(x + 20, y - 16); ctx.lineTo(x - 20, y + 18); ctx.stroke();
      ctx.fillStyle = '#a9763f';
      ctx.beginPath(); ctx.ellipse(x + 30, y + 8, 13, 17, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#8c5a2b'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 18, y - 2); ctx.lineTo(x + 42, y - 2); ctx.stroke();
    },
  });
  for (const [x, y] of LAMPS) if (inView(x, y, 110)) drawables.push({
    y: y + 6,
    fn: () => {
      const glow = ctx.createRadialGradient(x, y - 58, 2, x, y - 58, 62);
      glow.addColorStop(0, 'rgba(255,226,140,0.55)'); glow.addColorStop(1, 'rgba(255,226,140,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 58, 62, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#33414f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 56); ctx.stroke();
      ctx.fillStyle = '#ffe98a'; ctx.strokeStyle = '#33414f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x - 10, y - 72, 20, 24, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#33414f';
      ctx.beginPath(); ctx.moveTo(x - 14, y - 72); ctx.lineTo(x, y - 86); ctx.lineTo(x + 14, y - 72); ctx.closePath(); ctx.fill();
    },
  });
  for (const a of state.animals) if (inView(a.x, a.y, 90)) drawables.push({ y: a.y + 14, fn: () => drawAnimal(ctx, a) });
  for (const npc of state.npcs) if (inView(npc.x, npc.y, 110)) {
    const show = nearFocus(npc.x, npc.y, 155);
    drawables.push({
      y: npc.y + 20,
      fn: () => {
        drawCharacter(ctx, npc, { scale: 0.96 });
        if (show) pill(ctx, npc.x, npc.y - 66, npc.name, { size: 13.5, bg: 'rgba(24,44,40,0.78)' });
      },
    });
  }
  for (const [key, npc] of Object.entries(QUEST_NPCS)) if (inView(npc.x, npc.y, 120)) drawables.push({
    y: npc.y + 20,
    fn: () => {
      const objective = currentObjective(state);
      const isTarget = objective && objective.npcKey === key && state.mode === 'play';
      drawCharacter(ctx, { ...npc, angle: 0.4, moving: false, walkPhase: state.time * 1.4 }, { scale: 1.04, parcel: isTarget && state.phase === 'pickup' });
      if (isTarget || nearFocus(npc.x, npc.y, 175)) {
        pill(ctx, npc.x, npc.y - 72, `${npc.name} · ${npc.role}`, {
          size: 14.5, bg: isTarget ? 'rgba(122,77,0,0.92)' : 'rgba(24,44,40,0.82)',
          border: isTarget ? '#ffbe28' : undefined,
        });
      }
    },
  });
  for (const v of state.vehicles) if (inView(v.x, v.y, 190)) {
    const show = nearFocus(v.x, v.y, 430);
    drawables.push({
      y: v.y + 26, fn: () => drawVehicle(ctx, v, state.vehicleId === v.id, state.time, show),
    });
  }
  if (!state.vehicleId) drawables.push({
    y: state.player.y + 22,
    fn: () => {
      const p = state.player;
      // Double ground ring — gold outside, white inside, gently pulsing —
      // so Wren is findable in any crowd or at thumbnail size.
      const pulse = 1 + Math.sin(state.time * 3.2) * 0.07;
      ctx.strokeStyle = 'rgba(255,190,40,0.95)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 23, 33 * pulse, 12.5 * pulse, 0, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.98)'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 23, 26 * pulse, 9.6 * pulse, 0, 0, 6.29); ctx.stroke();
      drawCharacter(ctx, { ...p, tunic: '#12a594' }, {
        scale: 1.25, backpack: true, scarf: true, hair: '#3a2a1c',
        cloak: '#e4572e', satchel: true,
        parcel: state.phase === 'deliver' && state.questIdx < 6 && state.mode === 'play',
      });
      pill(ctx, p.x, p.y - 92, 'Wren · you', { size: 16, bg: 'rgba(13,92,82,0.94)', border: '#7fe7f2' });
    },
  });
  // Dust / splash / sparkle particles.
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life, 0, 1) * 0.8;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.fn());

  // Floating landmark name plates, always readable over the art. Each
  // plate is offset to clear its own silhouette: the lighthouse plate
  // sits west of the lamp, the watchtower's east of its flag, so neither
  // is clipped by the compass or minimap in a zoomed-out frame.
  const plateOffset = {
    mill: [0, -252], lighthouse: [-228, -152], tower: [178, -218],
    grove: [0, -256], market: [0, -206], bridge: [0, -132], farm: [0, -132],
  };
  for (const lm of LANDMARKS) {
    if (!inView(lm.x, lm.y, 160)) continue;
    const [dx, dy] = plateOffset[lm.icon] || [0, -140];
    pill(ctx, lm.x + dx, lm.y + dy, `◆ ${lm.name}`, {
      size: 19, weight: 800, padX: 16,
      bg: 'rgba(14,52,48,0.88)', border: 'rgba(242,209,107,0.9)', fg: '#fff3d6',
    });
  }
  drawBeaconMarker(ctx, state);
  ctx.restore();

  // Time-of-day tint and vignette (screen space).
  const hour = state.clockMin / 60;
  let tint = null;
  if (hour > 16.4 && hour < 19.4) tint = `rgba(255,138,54,${0.05 + (hour - 16.4) * 0.045})`;
  else if (hour >= 19.4 || hour < 5.6) tint = 'rgba(18,28,74,0.34)';
  else if (hour < 7.4) tint = 'rgba(255,170,120,0.1)';
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(8,24,20,0.3)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}
