// Tideglass Vale — world data: landmarks, roads, river, buildings, scatter.
// Everything is procedural and deterministic (seeded), so the vale is the
// same on every visit and screenshots stage reliably.

export const WORLD_W = 3600;
export const WORLD_H = 2400;

export const LANDMARKS = [
  { id: 'embermill', name: 'Embermill', x: 620, y: 600, icon: 'mill', blurb: 'Flour, gossip and a very loud mill wheel.' },
  { id: 'market', name: 'Bramble Market', x: 1080, y: 1060, icon: 'market', blurb: 'Stalls, carts and every road in the vale.' },
  { id: 'farm', name: 'Sunpetal Farm', x: 880, y: 1860, icon: 'farm', blurb: 'Honey, hay bales and patient sheep.' },
  { id: 'bridge', name: 'Stonebridge', x: 1850, y: 1150, icon: 'bridge', blurb: 'The only dry crossing of the Glasswater.' },
  { id: 'tower', name: 'Old Watchtower', x: 2560, y: 640, icon: 'tower', blurb: 'Fen watches the whole vale from here.' },
  { id: 'grove', name: 'Mothwood Grove', x: 2480, y: 1780, icon: 'grove', blurb: 'Pale moths drift between glowing trees.' },
  { id: 'lighthouse', name: 'Tideglass Lighthouse', x: 3220, y: 460, icon: 'lighthouse', blurb: 'Its lamp is ground from tideglass shards.' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road graph nodes: landmarks plus junctions. Roads are drawn between them
// and the same graph routes the golden quest line, so the route on the map
// always follows real roads a vehicle can drive.
export const NODES = {
  embermill: [620, 600], market: [1080, 1060], farm: [880, 1860],
  bridgeW: [1680, 1150], bridge: [1850, 1150], bridgeE: [2030, 1150],
  tower: [2560, 640], grove: [2480, 1780], lighthouse: [3220, 460],
  northFork: [1400, 700], southFork: [1500, 1620], eastFork: [2320, 1180],
  lakeRoad: [2920, 760], millLane: [820, 820], farmLane: [980, 1500],
};

export const ROADS = [
  ['embermill', 'millLane'], ['millLane', 'market'],
  ['embermill', 'northFork'], ['northFork', 'bridgeW'],
  ['market', 'bridgeW'], ['bridgeW', 'bridge'], ['bridge', 'bridgeE'],
  ['bridgeE', 'eastFork'], ['eastFork', 'tower'], ['tower', 'lakeRoad'],
  ['lakeRoad', 'lighthouse'], ['eastFork', 'grove'],
  ['market', 'farmLane'], ['farmLane', 'farm'], ['farm', 'southFork'],
  ['southFork', 'bridgeW'], ['southFork', 'grove'], ['grove', 'lakeRoad'],
];

// The Glasswater river, north to south, crossed by Stonebridge.
export const RIVER = [
  [1900, -60], [1820, 320], [1930, 700], [1850, 1150],
  [1760, 1520], [1880, 1900], [1800, 2280], [1860, 2480],
];
export const RIVER_HALF = 88;
export const BRIDGE_RECT = { x: 1690, y: 1092, w: 330, h: 116 };
export const LAKE = { x: 3180, y: 980, rx: 330, ry: 300 };
// A stream links the lake's west shore back to the Glasswater, so the
// water system reads as one connected whole on the ground and the map.
// Like the river it blocks walkers and land vehicles; the two roads that
// cross it do so on plank bridges (below), and the boat can sail it.
export const STREAM = [
  [2872, 896], [2620, 828], [2380, 758], [2140, 714], [1952, 700],
];
export const STREAM_HALF = 24;
// Plank bridges where roads cross the stream: eastFork->tower and
// grove->lakeRoad. Angle follows the road, so the deck lies along it and
// the same rotated rectangle is what collision treats as dry.
export const PLANK_BRIDGES = [
  { x: 2493, y: 791, angle: Math.atan2(640 - 1180, 2560 - 2320), halfLen: 78, halfWid: 40 },
  { x: 2862, y: 893, angle: Math.atan2(760 - 1780, 2920 - 2480), halfLen: 78, halfWid: 40 },
];
// The lake dock: dry planks over the water, so Wren can walk out to the boat.
export const DOCK_RECT = { x: 2858, y: 1042, w: 208, h: 62 };

export const HOUSES = [
  // Embermill village
  { x: 470, y: 500, w: 130, h: 96, roof: '#b5502f', wall: '#f2dfc0', name: 'Mill cottage' },
  { x: 760, y: 470, w: 118, h: 90, roof: '#7a4a8c', wall: '#efe3cf', name: 'Baker house' },
  { x: 520, y: 760, w: 112, h: 86, roof: '#2f6f6a', wall: '#f5e8cd', name: 'Ferryman rest' },
  // Bramble Market town
  { x: 796, y: 964, w: 140, h: 104, roof: '#c0392b', wall: '#f7ead2', name: 'Bramble Inn' },
  { x: 1280, y: 900, w: 126, h: 96, roof: '#2456a6', wall: '#f1e4c8', name: 'Post house' },
  { x: 900, y: 1240, w: 124, h: 94, roof: '#d98a2b', wall: '#f6ecd6', name: 'Cartwright' },
  { x: 1300, y: 1260, w: 136, h: 100, roof: '#3d7a44', wall: '#f3e7cb', name: 'Herb shop' },
  { x: 700, y: 1080, w: 108, h: 84, roof: '#8c5a2b', wall: '#efe0c2', name: 'Stable' },
  // Sunpetal Farm
  { x: 720, y: 1720, w: 150, h: 108, roof: '#a63a2e', wall: '#e8b04b', name: 'Sunpetal barn' },
  { x: 1080, y: 1960, w: 116, h: 88, roof: '#5b7f3a', wall: '#f4e9d0', name: 'Farmhouse' },
  // East bank hamlets
  { x: 2220, y: 980, w: 118, h: 90, roof: '#6b4a9e', wall: '#f0e2c6', name: 'Toll cottage' },
  // South of the stream on dry grass, clear of the grove-lake road.
  { x: 2640, y: 940, w: 112, h: 86, roof: '#b5502f', wall: '#f5e8cd', name: 'Ranger lodge' },
  { x: 2280, y: 1620, w: 110, h: 84, roof: '#2f6f6a', wall: '#efe3cf', name: 'Moth keeper hut' },
  { x: 2960, y: 1500, w: 122, h: 92, roof: '#2456a6', wall: '#f1e4c8', name: 'Lake boathouse' },
  { x: 3060, y: 620, w: 108, h: 84, roof: '#c0392b', wall: '#f7ead2', name: 'Lamp keeper house' },
];

export const STALLS = [
  { x: 990, y: 960, color: '#c0392b', goods: '#e8b04b', label: 'Pies' },
  { x: 1140, y: 940, color: '#2456a6', goods: '#7fc46a', label: 'Herbs' },
  { x: 960, y: 1160, color: '#3d7a44', goods: '#e2703a', label: 'Fruit' },
  { x: 1180, y: 1170, color: '#7a4a8c', goods: '#f2d06b', label: 'Cloth' },
  { x: 1060, y: 850, color: '#d98a2b', goods: '#b5502f', label: 'Tools' },
];

export const FIELDS = [
  { x: 480, y: 1620, w: 380, h: 240, color: '#d9a83c', crop: '#b9832a', label: 'Wheat' },
  { x: 960, y: 1620, w: 340, h: 220, color: '#8fae4a', crop: '#6d8c33', label: 'Cabbages' },
  { x: 560, y: 1960, w: 420, h: 260, color: '#c96f3b', crop: '#a6532a', label: 'Pumpkins' },
  { x: 1080, y: 1960, w: 300, h: 200, color: '#e3c65a', crop: '#c2a33d', label: 'Sunpetals' },
  { x: 240, y: 980, w: 320, h: 220, color: '#9db85a', crop: '#7a9440', label: 'Barley' },
  { x: 2620, y: 1980, w: 420, h: 240, color: '#7fa653', crop: '#5f8439', label: 'Moth mint' },
];

export const FORESTS = [
  { x: 2480, y: 1780, r: 430 }, { x: 420, y: 330, r: 380 },
  { x: 1500, y: 380, r: 340 }, { x: 3050, y: 2050, r: 420 },
  { x: 300, y: 2150, r: 360 }, { x: 2250, y: 300, r: 300 },
];

// --- small geometry helpers -------------------------------------------------
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

export function distToRoad(x, y) {
  let best = Infinity;
  for (const [a, b] of ROADS) {
    const [ax, ay] = NODES[a], [bx, by] = NODES[b];
    best = Math.min(best, distToSegment(x, y, ax, ay, bx, by));
  }
  return best;
}

export function distToRiver(x, y) {
  let best = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    best = Math.min(best, distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  }
  return best;
}

export function distToStream(x, y) {
  let best = Infinity;
  for (let i = 0; i < STREAM.length - 1; i++) {
    best = Math.min(best, distToSegment(x, y, STREAM[i][0], STREAM[i][1], STREAM[i + 1][0], STREAM[i + 1][1]));
  }
  return best;
}

// Dry deck over the stream: point-in-rotated-rectangle per bridge.
export const onPlankBridge = (x, y) => PLANK_BRIDGES.some((b) => {
  const dx = x - b.x, dy = y - b.y;
  const cos = Math.cos(-b.angle), sin = Math.sin(-b.angle);
  return Math.abs(dx * cos - dy * sin) <= b.halfLen
    && Math.abs(dx * sin + dy * cos) <= b.halfWid;
});

export const onBridge = (x, y) =>
  x >= BRIDGE_RECT.x && x <= BRIDGE_RECT.x + BRIDGE_RECT.w &&
  y >= BRIDGE_RECT.y && y <= BRIDGE_RECT.y + BRIDGE_RECT.h;

export const inLake = (x, y) => {
  const nx = (x - LAKE.x) / LAKE.rx, ny = (y - LAKE.y) / LAKE.ry;
  return nx * nx + ny * ny < 1;
};

export const inWater = (x, y) =>
  !onBridge(x, y) && !onPlankBridge(x, y)
  && (distToRiver(x, y) < RIVER_HALF || inLake(x, y) || distToStream(x, y) < STREAM_HALF);

export const onDock = (x, y) =>
  x >= DOCK_RECT.x && x <= DOCK_RECT.x + DOCK_RECT.w &&
  y >= DOCK_RECT.y && y <= DOCK_RECT.y + DOCK_RECT.h;

// Route along the road graph (Dijkstra over ~15 nodes) for the golden line.
export function routeAlongRoads(fromX, fromY, toX, toY) {
  const names = Object.keys(NODES);
  const nearest = (x, y) => names.reduce((best, n) =>
    dist(x, y, NODES[n][0], NODES[n][1]) < dist(x, y, NODES[best][0], NODES[best][1]) ? n : best, names[0]);
  const start = nearest(fromX, fromY), goal = nearest(toX, toY);
  const prev = {}, seen = { [start]: 0 }, queue = [[0, start]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, node] = queue.shift();
    if (node === goal) break;
    for (const [a, b] of ROADS) {
      const next = a === node ? b : b === node ? a : null;
      if (!next) continue;
      const step = dist(NODES[node][0], NODES[node][1], NODES[next][0], NODES[next][1]);
      if (seen[next] === undefined || cost + step < seen[next]) {
        seen[next] = cost + step; prev[next] = node; queue.push([cost + step, next]);
      }
    }
  }
  const path = [];
  let node = goal;
  while (node) { path.unshift(NODES[node]); if (node === start) break; node = prev[node]; }
  return [[fromX, fromY], ...path, [toX, toY]];
}

// --- deterministic scatter ----------------------------------------------------
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clearOf(x, y, roadGap) {
  if (distToRoad(x, y) < roadGap) return false;
  if (inWater(x, y) || distToRiver(x, y) < RIVER_HALF + 26) return false;
  // Nothing stands in the stream either, canopy included.
  if (distToStream(x, y) < STREAM_HALF + 54) return false;
  // Keep a clearing around Embermill so the sails read against sky and
  // grass, not a tangle of canopies and rooftops.
  if (dist(x, y, 620, 600) < 196) return false;
  for (const h of HOUSES) if (Math.abs(x - h.x) < h.w / 2 + 46 && Math.abs(y - h.y) < h.h / 2 + 46) return false;
  for (const s of STALLS) if (dist(x, y, s.x, s.y) < 86) return false;
  for (const l of LANDMARKS) if (dist(x, y, l.x, l.y) < 92) return false;
  for (const f of FIELDS) if (x > f.x - 24 && x < f.x + f.w + 24 && y > f.y - 24 && y < f.y + f.h + 24) return false;
  return true;
}

export function buildScatter() {
  const rnd = seededRandom(20261224);
  const trees = [], rocks = [], bushes = [], flowers = [], tufts = [], patches = [], shards = [];
  for (const forest of FORESTS) {
    for (let i = 0; i < 120; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * forest.r;
      const x = forest.x + Math.cos(a) * r, y = forest.y + Math.sin(a) * r * 0.82;
      if (x > 60 && x < WORLD_W - 60 && y > 60 && y < WORLD_H - 60 && clearOf(x, y, 74)) {
        trees.push({ x, y, s: 0.8 + rnd() * 0.7, hue: rnd(), pine: rnd() < 0.42 });
      }
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = 70 + rnd() * (WORLD_W - 140), y = 70 + rnd() * (WORLD_H - 140);
    if (clearOf(x, y, 78)) trees.push({ x, y, s: 0.75 + rnd() * 0.65, hue: rnd(), pine: rnd() < 0.3 });
  }
  for (let i = 0; i < 130; i++) {
    const x = 60 + rnd() * (WORLD_W - 120), y = 60 + rnd() * (WORLD_H - 120);
    if (clearOf(x, y, 58)) rocks.push({ x, y, s: 0.6 + rnd() * 1.1, rot: rnd() * 6.28 });
  }
  for (let i = 0; i < 240; i++) {
    const x = 50 + rnd() * (WORLD_W - 100), y = 50 + rnd() * (WORLD_H - 100);
    if (!inWater(x, y) && distToStream(x, y) > 42 && distToRoad(x, y) > 44) bushes.push({ x, y, s: 0.7 + rnd() * 0.8, hue: rnd() });
  }
  const flowerColors = ['#f6d365', '#ef7aa0', '#ffffff', '#b18cff', '#ff9d5c'];
  for (let i = 0; i < 420; i++) {
    const x = 40 + rnd() * (WORLD_W - 80), y = 40 + rnd() * (WORLD_H - 80);
    if (!inWater(x, y) && distToStream(x, y) > 38 && distToRoad(x, y) > 40) {
      flowers.push({ x, y, c: flowerColors[(rnd() * flowerColors.length) | 0], s: 2.4 + rnd() * 2.4 });
    }
  }
  for (let i = 0; i < 1100; i++) {
    const x = 30 + rnd() * (WORLD_W - 60), y = 30 + rnd() * (WORLD_H - 60);
    if (!inWater(x, y) && distToStream(x, y) > 32) tufts.push({ x, y, s: 0.7 + rnd() * 0.9, lean: rnd() * 2 - 1 });
  }
  for (let i = 0; i < 190; i++) {
    patches.push({
      x: rnd() * WORLD_W, y: rnd() * WORLD_H,
      rx: 90 + rnd() * 260, ry: 50 + rnd() * 130,
      tone: rnd(), rot: rnd() * 3.14,
    });
  }
  // Tideglass shards: near roads and landmarks, worth detouring for.
  let guard = 0;
  while (shards.length < 36 && guard++ < 4000) {
    const near = LANDMARKS[(rnd() * LANDMARKS.length) | 0];
    const x = clamp(near.x + (rnd() - 0.5) * 980, 70, WORLD_W - 70);
    const y = clamp(near.y + (rnd() - 0.5) * 760, 70, WORLD_H - 70);
    if (clearOf(x, y, 46) && shards.every((s) => dist(x, y, s.x, s.y) > 150)) {
      shards.push({ x, y, taken: false, phase: rnd() * 6.28 });
    }
  }
  return { trees, rocks, bushes, flowers, tufts, patches, shards };
}

export const LAMPS = [
  [990, 1010], [1170, 1010], [990, 1130], [1170, 1130],
  [1736, 1084], [1964, 1084], [1736, 1216], [1964, 1216],
  [620, 520], [880, 1780], [2560, 560], [3220, 560], [2480, 1700],
];

export const CRATES = [
  [1030, 1000], [1052, 1018], [1210, 1100], [940, 1090], [700, 660],
  [800, 1800], [2140, 1060], [2900, 1440], [2700, 1120], [2400, 1860],
];
