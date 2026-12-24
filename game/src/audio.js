// Procedural WebAudio: soft chimes for pickups and quests, a low engine hum
// while driving, and gentle birdsong-ish plucks. Starts only after the first
// user gesture, as browsers require; every call is safe before that.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let birdTimer = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
}

function tone(freq, start, dur, type = 'sine', vol = 0.12) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

export const sfxPickup = () => { tone(880, 0, 0.16, 'sine', 0.1); tone(1318, 0.07, 0.22, 'sine', 0.09); };
export const sfxShard = () => { tone(1568, 0, 0.2, 'triangle', 0.1); tone(2093, 0.08, 0.3, 'triangle', 0.08); };
export const sfxQuest = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.34, 'triangle', 0.11));
export const sfxTalk = () => { tone(440, 0, 0.1, 'triangle', 0.06); tone(554, 0.08, 0.12, 'triangle', 0.06); };
export const sfxDoor = () => { tone(196, 0, 0.14, 'square', 0.045); tone(147, 0.09, 0.16, 'square', 0.04); };
export const sfxWin = () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.12));

export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engineOsc) {
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  }
  if (engineOsc) {
    const target = on ? 0.018 + Math.abs(speedRatio) * 0.035 : 0;
    engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.09);
    engineOsc.frequency.setTargetAtTime(52 + Math.abs(speedRatio) * 95, ctx.currentTime, 0.09);
    if (!on && engineGain.gain.value < 0.002) {
      try { engineOsc.stop(); } catch { /* already stopped */ }
      engineOsc = null; engineGain = null;
    }
  }
}

export function ambienceTick(dt, driving) {
  if (!ctx || driving) return;
  birdTimer -= dt;
  if (birdTimer <= 0) {
    birdTimer = 2.6 + Math.random() * 4.5;
    const base = 1900 + Math.random() * 900;
    tone(base, 0, 0.09, 'sine', 0.022);
    tone(base * 1.18, 0.12, 0.08, 'sine', 0.018);
  }
}
