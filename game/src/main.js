// Tideglass Vale — game state, input, quest flow and the main loop.
// ?shot=vale|drive|map|boat|title stages a real moment of the game (same code,
// same renderer) so screenshots are honest renders; any key or click
// unfreezes a staged shot into normal play.

import { buildScatter, clamp, dist, WORLD_W, WORLD_H } from './world.js';
import { QUESTS, WANDERERS, ANIMALS, currentObjective } from './quests.js';
import {
  makeVehicles, updatePlayer, updateVehicle, enterVehicle, exitVehicle,
  updateWanderers, nearestVehicle,
} from './player.js';
import { drawWorld } from './render.js';
import {
  drawHud, drawTitle, drawMapOverlay, drawPause, drawWin,
  MINIMAP, TITLE_PLAY, WIN_RESTART,
} from './hud.js';
import {
  initAudio, sfxPickup, sfxShard, sfxQuest, sfxTalk, sfxDoor, sfxWin,
  setEngine, ambienceTick,
} from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const shotParam = new URLSearchParams(location.search).get('shot');

function freshState() {
  return {
    mode: 'title', paused: false, mapOpen: false, shot: null,
    time: 20, clockMin: 580, elapsed: 0, distance: 0, shake: 0,
    scatter: buildScatter(),
    player: {
      x: 1038, y: 1118, angle: -0.4, walkPhase: 2.2, stamina: 100,
      moving: false, speedNow: 0, onRoad: true, tunic: '#177e70',
    },
    vehicles: makeVehicles(), vehicleId: null, nearVehicle: null,
    npcs: WANDERERS.map((n) => ({ ...n, angle: 0.6, moving: false, walkPhase: n.x * 0.01, pause: 1, tx: n.x, ty: n.y })),
    animals: ANIMALS.map((a) => ({ ...a, angle: 0.4, moving: false, walkPhase: a.x * 0.01, pause: 1, tx: a.x, ty: a.y })),
    questIdx: 0, phase: 'pickup', coins: 60, shards: 0, stars: 0,
    dialog: null, pendingWin: false, toast: null, prompt: null, waypoint: null,
    camera: { x: 1120, y: 1020, zoom: 0.84 }, userZoom: 1,
    keys: new Set(), mouse: { x: -99, y: -99 }, particles: [],
  };
}

let state = freshState();
window.__tideglass = state;

// The camera never leaves the vale: at any zoom the frame is clamped
// inside the world bounds, so no edge of any shot — staged, driving,
// sailing or zoomed right out — can show ground past the rim. (The rim
// itself is forested ridge, drawn in render.js, for the band that shows.)
function clampCamera() {
  const cam = state.camera;
  const viewW = W / cam.zoom, viewH = H / cam.zoom;
  cam.x = viewW >= WORLD_W ? WORLD_W / 2 : clamp(cam.x, viewW / 2, WORLD_W - viewW / 2);
  cam.y = viewH >= WORLD_H ? WORLD_H / 2 : clamp(cam.y, viewH / 2, WORLD_H - viewH / 2);
}

function burst(x, y, color, count = 22, power = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * power;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
      life: 0.7 + Math.random() * 0.7, color, size: 3 + Math.random() * 4.5,
    });
  }
}

function stageShot(name) {
  state.shot = name;
  state.time = 20;
  // No toast in any staged shot: the quest panel already tells the story,
  // and a toast pill only ever covers world labels.
  state.toast = null;
  if (name === 'vale') {
    // Cover: Wren alone on the open mill lane, walking the golden route up
    // to Tomas under the windmill — no house, crate or stall crowding the
    // cape, ring and name tag. Cart whole on the grass, buggy whole on
    // the north road, Bramble Market's arch and stalls fully in frame
    // below, mill sails clear of trees and of the compass.
    state.mode = 'play';
    state.questIdx = 0; state.phase = 'deliver';
    state.player.x = 790; state.player.y = 787; state.player.angle = -2.33;
    state.player.moving = true; state.player.walkPhase = 3.4;
    state.coins = 125; state.shards = 7; state.clockMin = 580;
    state.camera = { x: 842, y: 722, zoom: 0.76 };
    const buggy = state.vehicles.find((v) => v.id === 'buggy');
    buggy.x = 1120; buggy.y = 664; buggy.angle = 0.13; buggy.speed = 0;
    const cart = state.vehicles.find((v) => v.id === 'cart');
    cart.x = 960; cart.y = 702; cart.angle = 0.12; cart.speed = 0;
    const millBuggy = state.vehicles.find((v) => v.id === 'buggy2');
    millBuggy.x = 742; millBuggy.y = 1286; millBuggy.angle = 1.2;
    const pip = state.npcs.find((n) => n.name === 'Pip');
    if (pip) { pip.x = 980; pip.y = 1060; pip.angle = 0.5; }
    const ada = state.npcs.find((n) => n.name === 'Ada');
    if (ada) { ada.x = 1080; ada.y = 1020; ada.angle = -0.8; }
    const rook = state.npcs.find((n) => n.name === 'Rook');
    if (rook) { rook.x = 500; rook.y = 620; rook.angle = 0.9; }
  } else if (name === 'drive') {
    state.mode = 'play';
    state.questIdx = 2; state.phase = 'deliver';
    state.coins = 285; state.shards = 14; state.stars = 2; state.clockMin = 1032;
    const buggy = state.vehicles.find((v) => v.id === 'buggy');
    // Centred on the deck, clear of the corner lamps, heading east.
    buggy.x = 1852; buggy.y = 1150; buggy.angle = 0.02; buggy.speed = 338; buggy.onRoad = true;
    state.vehicleId = 'buggy';
    state.player.x = buggy.x; state.player.y = buggy.y; state.player.angle = buggy.angle;
    // Silas waits on the east-bank grass south of the road, clear of the
    // deck, its rails and the Stonebridge plate.
    const silas = state.npcs.find((n) => n.name === 'Silas');
    if (silas) { silas.x = 2062; silas.y = 1248; silas.angle = -2.2; }
    state.camera = { x: 1906, y: 1118, zoom: 0.92 };
  } else if (name === 'map') {
    state.mode = 'play'; state.mapOpen = true;
    state.questIdx = 2; state.phase = 'deliver';
    state.coins = 340; state.shards = 16; state.stars = 2; state.clockMin = 665;
    // East of Sunpetal Farm so Wren's tag clears the farm plate and the
    // parked cart's icon; waypoint south-east of Mothwood, clear of its
    // label, so the flag and dashed line stay visible.
    state.player.x = 1024; state.player.y = 1962; state.player.angle = -0.7;
    state.waypoint = { x: 2700, y: 1920 };
    const mapBuggy = state.vehicles.find((v) => v.id === 'buggy');
    mapBuggy.x = 1500; mapBuggy.y = 1200; mapBuggy.angle = 0.16;
    state.camera = { x: 880, y: 1860, zoom: 0.9 };
  } else if (name === 'boat') {
    // On the lake mid-quest: Wren sailing the boat toward Lina, with the
    // Tideglass Lighthouse and Old Watchtower both in frame, the stream
    // joining lake to river, HUD quest + minimap route showing.
    state.mode = 'play';
    state.questIdx = 3; state.phase = 'deliver';
    state.coins = 430; state.shards = 21; state.stars = 3; state.clockMin = 945;
    const boat = state.vehicles.find((v) => v.id === 'boat');
    boat.x = 3020; boat.y = 880; boat.angle = -0.62; boat.speed = 215; boat.onRoad = false;
    state.vehicleId = 'boat';
    state.player.x = boat.x; state.player.y = boat.y; state.player.angle = boat.angle;
    const willa = state.npcs.find((n) => n.name === 'Willa');
    if (willa) { willa.x = 2960; willa.y = 600; willa.angle = 2.4; }
    // Zoomed in enough that the clamped frame ends exactly at the east
    // rim: lighthouse clear of compass and minimap, watchtower, stream
    // with its plank bridge, ranger lodge and lake all in one shot, and
    // not a pixel of ground past the world edge.
    state.camera = { x: 2838, y: 590, zoom: 0.84 };
  } else if (name === 'title') {
    state.mode = 'title';
    state.player.x = 1042; state.player.y = 1116; state.player.angle = -0.4;
    state.player.moving = true; state.player.walkPhase = 3.1;
    state.camera = { x: 1090, y: 1010, zoom: 0.84 };
    state.clockMin = 600;
  }
  clampCamera();
}

function startGame() {
  initAudio();
  state.mode = 'play';
  state.toast = { text: 'Quest 1: talk to Mira at Bramble Market — follow the golden beacon', until: state.time + 5 };
  sfxTalk();
}

function restart(toPlay = true) {
  const keepShot = null;
  state = freshState();
  state.shot = keepShot;
  window.__tideglass = state;
  if (toPlay) startGame();
}

function openQuestDialog() {
  const objective = currentObjective(state);
  if (!objective) return;
  const { quest, npc } = objective;
  state.dialog = {
    name: npc.name, role: npc.role, color: npc.tunic,
    text: state.phase === 'pickup' ? quest.pickupLine : quest.deliverLine,
  };
  sfxTalk();
}

function closeDialog() {
  const objective = currentObjective(state);
  state.dialog = null;
  if (!objective) return;
  const { quest, npc } = objective;
  if (state.phase === 'pickup') {
    state.phase = 'deliver';
    state.toast = {
      text: `Picked up: ${quest.item} — deliver to ${quest.toPlace}`,
      until: state.time + 4.4,
    };
    sfxPickup();
    burst(npc.x, npc.y - 30, '#f2c14e', 16, 90);
  } else {
    state.coins += quest.reward;
    state.stars += 1;
    state.questIdx += 1;
    state.phase = 'pickup';
    burst(state.player.x, state.player.y - 34, '#ffbe28', 34, 170);
    burst(state.player.x, state.player.y - 34, '#7fe7f2', 20, 130);
    if (state.questIdx >= QUESTS.length) {
      state.mode = 'win';
      sfxWin();
      burst(state.player.x, state.player.y - 60, '#ef7aa0', 40, 220);
    } else {
      const next = QUESTS[state.questIdx];
      state.toast = {
        text: `Delivered! +${quest.reward} coins ★  Next: ${next.title} — see ${next.fromPlace}`,
        until: state.time + 5.2,
      };
      sfxQuest();
    }
  }
}

function interact() {
  initAudio();
  if (state.dialog) { closeDialog(); return; }
  if (state.mode !== 'play' || state.mapOpen || state.paused) return;
  if (state.vehicleId) {
    exitVehicle(state);
    sfxDoor();
    state.toast = state.vehicleId
      ? { text: 'No bank in reach — sail closer to shore or the dock to step off', until: state.time + 3 }
      : { text: 'On foot again — E near a vehicle to drive', until: state.time + 2.6 };
    return;
  }
  const objective = currentObjective(state);
  if (objective && dist(state.player.x, state.player.y, objective.npc.x, objective.npc.y) < 96) {
    openQuestDialog();
    return;
  }
  const vehicle = nearestVehicle(state);
  if (vehicle) { enterVehicle(state, vehicle); sfxDoor(); }
}

function updatePrompt() {
  state.nearVehicle = state.vehicleId ? null : nearestVehicle(state);
  state.prompt = null;
  if (state.mode !== 'play' || state.dialog || state.mapOpen) return;
  const objective = currentObjective(state);
  const focus = state.vehicleId
    ? state.vehicles.find((v) => v.id === state.vehicleId)
    : state.player;
  if (objective && dist(focus.x, focus.y, objective.npc.x, objective.npc.y) < 104) {
    state.prompt = state.vehicleId
      ? `E — exit, then talk to ${objective.npc.name}`
      : state.phase === 'pickup'
        ? `E — Talk to ${objective.npc.name} (${objective.quest.item})`
        : `E — Deliver the ${objective.quest.item.toLowerCase()} to ${objective.npc.name}`;
  } else if (!state.vehicleId && state.nearVehicle) {
    state.prompt = `E — Drive the ${state.nearVehicle.name}`;
  }
}

function update(dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 1.6);
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 190 * dt; pt.life -= dt * 0.9;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  if (state.mode === 'title') {
    updateWanderers(state, dt);
    state.clockMin += dt * 0.5;
    state.camera.x = 1090 + Math.sin(state.time * 0.07) * 90;
    state.camera.y = 1010 + Math.cos(state.time * 0.055) * 46;
    state.camera.zoom = 0.84;
    clampCamera();
    return;
  }
  if (state.mode !== 'play' || state.paused || state.mapOpen) {
    setEngine(false, 0);
    return;
  }
  state.elapsed += dt;
  state.clockMin += dt * 0.85;
  if (state.clockMin >= 24 * 60) state.clockMin -= 24 * 60;
  updateWanderers(state, dt);

  const keys = state.keys;
  const beforeX = state.player.x, beforeY = state.player.y;
  if (!state.dialog) {
    if (state.vehicleId) {
      updateVehicle(state, dt, {
        throttle: (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0),
        steer: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0),
        brake: keys.has(' '),
      });
      const v = state.vehicles.find((item) => item.id === state.vehicleId);
      setEngine(true, v.speed / v.maxSpeed);
      if (Math.abs(v.speed) > 150 && Math.random() < 0.55) {
        state.particles.push({
          x: v.x - Math.cos(v.angle) * 42, y: v.y - Math.sin(v.angle) * 42 + 14,
          vx: -Math.cos(v.angle) * 40 + (Math.random() - 0.5) * 30, vy: -24 - Math.random() * 22,
          life: 0.55, color: v.terrain === 'water' ? '#cdeef5' : '#d9c49a', size: 4 + Math.random() * 5,
        });
      }
    } else {
      setEngine(false, 0);
      updatePlayer(state, dt, {
        x: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0),
        y: (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0),
        sprint: keys.has('shift'),
      });
    }
  } else {
    setEngine(false, 0);
    state.player.moving = false;
  }
  state.distance += dist(beforeX, beforeY, state.player.x, state.player.y);
  ambienceTick(dt, Boolean(state.vehicleId));

  // Tideglass shard pickups, on foot or rolling past.
  for (const shard of state.scatter.shards) {
    if (!shard.taken && dist(state.player.x, state.player.y, shard.x, shard.y) < 42) {
      shard.taken = true;
      state.shards += 1;
      state.coins += 15;
      burst(shard.x, shard.y - 18, '#7fe7f2', 18, 110);
      state.toast = { text: `Tideglass shard ${state.shards}/36 · +15 coins`, until: state.time + 2.8 };
      sfxShard();
    }
  }
  if (state.waypoint && dist(state.player.x, state.player.y, state.waypoint.x, state.waypoint.y) < 46) {
    state.waypoint = null;
    state.toast = { text: 'Waypoint reached', until: state.time + 2.4 };
    sfxPickup();
  }
  updatePrompt();

  // Camera follows with look-ahead; driving pulls back a little.
  const focus = state.vehicleId
    ? state.vehicles.find((v) => v.id === state.vehicleId)
    : state.player;
  const look = state.vehicleId ? clamp(focus.speed * 0.34, -130, 150) : 26;
  const targetX = focus.x + Math.cos(focus.angle) * look;
  const targetY = focus.y + Math.sin(focus.angle) * look;
  const ease = 1 - Math.pow(0.0018, dt);
  state.camera.x += (targetX - state.camera.x) * ease;
  state.camera.y += (targetY - state.camera.y) * ease;
  const targetZoom = state.userZoom * (state.vehicleId ? 0.88 : 1);
  state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 3.2);
  // Clamp after zoom is applied, every frame, in every mode.
  clampCamera();
}

function render() {
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, state, W, H);
  if (state.mode === 'title') {
    drawTitle(ctx, state, W, H);
    return;
  }
  drawHud(ctx, state, W, H);
  if (state.mapOpen) drawMapOverlay(ctx, state, W, H);
  if (state.paused) drawPause(ctx, W, H);
  if (state.mode === 'win') drawWin(ctx, state, W, H);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!state.shot) update(dt);
  else updatePrompt();
  render();
  requestAnimationFrame(frame);
}

function unfreezeShot() {
  if (state.shot) { state.shot = null; state.toast = null; }
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  unfreezeShot();
  initAudio();
  if (!event.repeat) {
    if (key === 'e') interact();
    else if (key === 'enter') {
      if (state.mode === 'title') startGame();
      else if (state.dialog) closeDialog();
      else if (state.mode === 'win') restart(true);
    } else if (key === 'm' && state.mode === 'play') {
      state.mapOpen = !state.mapOpen;
      state.paused = false;
    } else if (key === 'escape' || key === 'p') {
      if (state.mapOpen) state.mapOpen = false;
      else if (state.mode === 'play') state.paused = !state.paused;
    } else if (key === 'r' && (state.mode === 'play' || state.mode === 'win')) {
      restart(true);
    }
  }
  state.keys.add(key);
});
window.addEventListener('keyup', (event) => state.keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => state.keys.clear());

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('mousemove', (event) => { state.mouse = canvasPoint(event); });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  unfreezeShot();
  state.userZoom = clamp(state.userZoom * Math.exp(-event.deltaY * 0.0011), 0.62, 1.45);
}, { passive: false });

canvas.addEventListener('click', (event) => {
  const point = canvasPoint(event);
  state.mouse = point;
  unfreezeShot();
  initAudio();
  if (state.mode === 'title') {
    if (point.x >= TITLE_PLAY.x && point.x <= TITLE_PLAY.x + TITLE_PLAY.w
      && point.y >= TITLE_PLAY.y && point.y <= TITLE_PLAY.y + TITLE_PLAY.h) startGame();
    return;
  }
  if (state.mode === 'win') {
    if (point.x >= WIN_RESTART.x && point.x <= WIN_RESTART.x + WIN_RESTART.w
      && point.y >= WIN_RESTART.y && point.y <= WIN_RESTART.y + WIN_RESTART.h) restart(true);
    return;
  }
  if (state.dialog) { closeDialog(); return; }
  if (state.paused) { state.paused = false; return; }
  if (state.mapOpen) {
    // Clicking the parchment map drops a waypoint there and closes it.
    const mx = 90, my = 112, mw = 806, mh = 534;
    if (point.x >= mx && point.x <= mx + mw && point.y >= my && point.y <= my + mh) {
      state.waypoint = {
        x: clamp(((point.x - mx) / mw) * 3600, 60, 3540),
        y: clamp(((point.y - my) / mh) * 2400, 60, 2340),
      };
      state.toast = { text: 'Waypoint set from the map — cyan flag on your compass', until: state.time + 3 };
    }
    state.mapOpen = false;
    return;
  }
  if (point.x >= MINIMAP.x && point.x <= MINIMAP.x + MINIMAP.w
    && point.y >= MINIMAP.y && point.y <= MINIMAP.y + MINIMAP.h) {
    state.waypoint = {
      x: clamp(((point.x - MINIMAP.x) / MINIMAP.w) * 3600, 60, 3540),
      y: clamp(((point.y - MINIMAP.y) / MINIMAP.h) * 2400, 60, 2340),
    };
    state.toast = { text: 'Waypoint set from the minimap', until: state.time + 2.6 };
    return;
  }
  // Ignore clicks on HUD panels; elsewhere set a world waypoint.
  if ((point.x < 404 && point.y < 190) || (point.y < 66 && point.x > 360 && point.x < 920)
    || (point.x < 340 && point.y > H - 140) || (point.x > W - 330 && point.y > H - 220)) return;
  const wx = state.camera.x + (point.x - W / 2) / state.camera.zoom;
  const wy = state.camera.y + (point.y - H / 2) / state.camera.zoom;
  state.waypoint = { x: clamp(wx, 60, 3540), y: clamp(wy, 60, 2340) };
  const metres = Math.round(dist(state.player.x, state.player.y, wx, wy) / 10);
  state.toast = { text: `Waypoint set · ${metres} m — follow the cyan flag`, until: state.time + 2.6 };
  sfxPickup();
});

if (shotParam && ['vale', 'drive', 'map', 'boat', 'title'].includes(shotParam)) stageShot(shotParam);
updatePrompt();
requestAnimationFrame(frame);
