// Movement and collision for Wren on foot and in the vale's three vehicles:
// the dune buggy (fast, roads), the delivery cart (steady, carries crates)
// and the lake boat (water only). Roads are faster than rough ground, which
// is why the golden route follows them.

import {
  WORLD_W, WORLD_H, HOUSES, STALLS, clamp, dist, distToRoad, inWater, onDock,
} from './world.js';

export function makeVehicles() {
  return [
    { id: 'buggy', name: 'Dune Buggy', kind: 'buggy', x: 1306, y: 1152, angle: -0.35, speed: 0, color: '#e2703a', terrain: 'land', maxSpeed: 430, accel: 300 },
    { id: 'cart', name: 'Delivery Cart', kind: 'cart', x: 806, y: 1846, angle: 0.25, speed: 0, color: '#8c5a2b', terrain: 'land', maxSpeed: 265, accel: 190 },
    // Moored at the dock's east end, bow pointing out into the lake so
    // boarding and sailing away is one clean motion.
    { id: 'boat', name: 'Lake Boat', kind: 'boat', x: 3010, y: 1080, angle: -0.55, speed: 0, color: '#2456a6', terrain: 'water', maxSpeed: 300, accel: 170 },
    { id: 'buggy2', name: 'Mill Buggy', kind: 'buggy', x: 760, y: 720, angle: 2.8, speed: 0, color: '#2f6f6a', terrain: 'land', maxSpeed: 430, accel: 300 },
  ];
}

const SOLID_CIRCLES = [
  { x: 620, y: 600, r: 58 },   // Embermill tower
  { x: 2560, y: 640, r: 52 },  // watchtower
  { x: 3220, y: 460, r: 54 },  // lighthouse
  { x: 2480, y: 1780, r: 46 }, // great moth tree
];

export function blockedAt(state, x, y, radius, terrain) {
  if (x < 46 + radius || y < 46 + radius || x > WORLD_W - 46 - radius || y > WORLD_H - 46 - radius) return true;
  const water = inWater(x, y);
  if (terrain === 'water') { if (!water) return true; }
  // The dock is dry planks over the lake: walkable, and the way aboard.
  else if (water && !onDock(x, y)) return true;
  for (const h of HOUSES) {
    if (Math.abs(x - h.x) < h.w / 2 + radius * 0.72 && Math.abs(y - h.y) < h.h / 2 + radius * 0.72) return true;
  }
  for (const s of STALLS) {
    if (Math.abs(x - s.x) < 52 + radius * 0.6 && Math.abs(y - s.y) < 40 + radius * 0.6) return true;
  }
  for (const c of SOLID_CIRCLES) if (dist(x, y, c.x, c.y) < c.r + radius * 0.7) return true;
  if (terrain !== 'water') {
    for (const t of state.scatter.trees) {
      if (Math.abs(t.x - x) > 60 || Math.abs(t.y - y) > 60) continue;
      if (dist(x, y, t.x, t.y) < 13 * t.s + radius * 0.62) return true;
    }
    for (const r of state.scatter.rocks) {
      if (Math.abs(r.x - x) > 70 || Math.abs(r.y - y) > 70) continue;
      if (dist(x, y, r.x, r.y) < 20 * r.s + radius * 0.6) return true;
    }
  }
  return false;
}

// Slide along obstacles: try full move, then each axis on its own.
function tryMove(state, body, dx, dy, radius, terrain) {
  if (!blockedAt(state, body.x + dx, body.y + dy, radius, terrain)) {
    body.x += dx; body.y += dy; return true;
  }
  if (!blockedAt(state, body.x + dx, body.y, radius, terrain)) { body.x += dx; return true; }
  if (!blockedAt(state, body.x, body.y + dy, radius, terrain)) { body.y += dy; return true; }
  return false;
}

export function updatePlayer(state, dt, input) {
  const p = state.player;
  const onRoad = distToRoad(p.x, p.y) < 58;
  const sprinting = input.sprint && p.stamina > 1 && (input.x || input.y);
  const base = sprinting ? 305 : 196;
  const speed = base * (onRoad ? 1.12 : 0.88);
  p.moving = Boolean(input.x || input.y);
  if (p.moving) {
    const len = Math.hypot(input.x, input.y) || 1;
    const vx = (input.x / len) * speed, vy = (input.y / len) * speed;
    tryMove(state, p, vx * dt, vy * dt, 17, 'land');
    p.angle = Math.atan2(vy, vx);
    p.walkPhase += dt * (sprinting ? 13 : 9.5);
    p.speedNow = speed;
  } else {
    p.speedNow = 0;
  }
  p.stamina = clamp(p.stamina + (sprinting ? -26 * dt : 17 * dt), 0, 100);
  p.onRoad = onRoad;
}

export function updateVehicle(state, dt, input) {
  const v = state.vehicles.find((item) => item.id === state.vehicleId);
  if (!v) return;
  const onRoad = v.terrain === 'land' && distToRoad(v.x, v.y) < 62;
  const surface = v.terrain === 'water' ? 1 : onRoad ? 1.14 : 0.62;
  const maxFwd = v.maxSpeed * surface;
  if (input.throttle > 0) v.speed += v.accel * surface * dt;
  else if (input.throttle < 0) v.speed -= (v.speed > 8 ? 420 : v.accel * 0.55) * dt;
  else v.speed -= v.speed * (onRoad || v.terrain === 'water' ? 0.55 : 1.15) * dt;
  if (input.brake) v.speed -= v.speed * 3.2 * dt;
  v.speed = clamp(v.speed, -120, maxFwd);
  if (Math.abs(v.speed) < 2 && !input.throttle) v.speed = 0;
  // Steering grows with speed, but throttle always grants some rudder /
  // wheel authority so a beached boat or a buggy nosed into a tree can
  // still turn itself free instead of being stranded.
  const steerAuthority = Math.max(clamp(Math.abs(v.speed) / 190, 0, 1), input.throttle ? 0.34 : 0);
  const steerPower = steerAuthority * (v.kind === 'boat' ? 1.45 : 1.85);
  v.angle += input.steer * steerPower * dt * (v.speed < 0 ? -1 : 1);
  const dx = Math.cos(v.angle) * v.speed * dt;
  const dy = Math.sin(v.angle) * v.speed * dt;
  const moved = tryMove(state, v, dx, dy, v.kind === 'cart' ? 34 : 30, v.terrain);
  if (!moved && Math.abs(v.speed) > 60) { v.speed *= -0.18; state.shake = Math.max(state.shake, 0.22); }
  else if (!moved) v.speed = 0;
  v.onRoad = onRoad;
  state.player.x = v.x; state.player.y = v.y; state.player.angle = v.angle;
}

export function enterVehicle(state, vehicle) {
  state.vehicleId = vehicle.id;
  vehicle.speed = 0;
  state.player.x = vehicle.x; state.player.y = vehicle.y;
  state.toast = { text: `Driving the ${vehicle.name} — W/S throttle, A/D steer, Space brake, E exit`, until: state.time + 4.2 };
}

export function exitVehicle(state) {
  const v = state.vehicles.find((item) => item.id === state.vehicleId);
  state.vehicleId = null;
  if (!v) return;
  v.speed = 0;
  // Step out sideways first (onto the dock or bank from a boat), then try
  // bow and stern, widening the reach until dry, unblocked ground is found.
  const headings = [v.angle + Math.PI / 2, v.angle - Math.PI / 2, v.angle, v.angle + Math.PI];
  for (const reach of [54, 74, 98, 126]) {
    for (const heading of headings) {
      const x = v.x + Math.cos(heading) * reach;
      const y = v.y + Math.sin(heading) * reach;
      if (!blockedAt(state, x, y, 17, 'land')) {
        state.player.x = x; state.player.y = y; return;
      }
    }
  }
  // Mid-lake with no bank in reach: stay aboard rather than strand Wren.
  if (v.terrain === 'water') { state.vehicleId = v.id; return; }
  state.player.x = v.x + 56; state.player.y = v.y;
}

export function updateWanderers(state, dt) {
  for (const npc of [...state.npcs, ...state.animals]) {
    npc.pause -= dt;
    if (npc.pause > 0) { npc.moving = false; continue; }
    if (!npc.tx || dist(npc.x, npc.y, npc.tx, npc.ty) < 14) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * npc.r;
      npc.tx = clamp(npc.home[0] + Math.cos(a) * r, 70, WORLD_W - 70);
      npc.ty = clamp(npc.home[1] + Math.sin(a) * r * 0.8, 70, WORLD_H - 70);
      if (inWater(npc.tx, npc.ty) && npc.kind !== 'duck') { npc.tx = npc.home[0]; npc.ty = npc.home[1]; }
      npc.pause = 0.6 + Math.random() * 2.6;
      continue;
    }
    const speed = npc.kind ? 34 : 62;
    const angle = Math.atan2(npc.ty - npc.y, npc.tx - npc.x);
    npc.x += Math.cos(angle) * speed * dt;
    npc.y += Math.sin(angle) * speed * dt;
    npc.angle = angle; npc.moving = true;
    npc.walkPhase = (npc.walkPhase || 0) + dt * 8;
  }
}

export function nearestVehicle(state, maxDist = 104) {
  let best = null, bestD = maxDist;
  for (const v of state.vehicles) {
    const d = dist(state.player.x, state.player.y, v.x, v.y);
    if (d < bestD) { best = v; bestD = d; }
  }
  return best;
}
