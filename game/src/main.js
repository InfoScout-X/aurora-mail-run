// Aurora Mail Run — game loop, mission flow and screenshot presets.
import { newFlight, startFlight, stepFlight, dropCrate, selfTest } from './flight.js';
import { drawWorld } from './render.js';
import { drawHud, drawCockpit, drawOverlay } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();
let state = newFlight(0);
let lastScore = 0;

function chooseMission(id) { const cam = state.camera; state = newFlight(id); state.camera = cam; }
const input = createInput(canvas, {
  onKey(key) {
    audio.ensure();
    if (key === '1' || key === '2' || key === '3') chooseMission(Number(key) - 1);
    else if (key === 'Enter') { startFlight(state); }
    else if (key === ' ') { if (dropCrate(state)) audio.chime(true); }
    else if (key.toLowerCase() === 'c') state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
    else if (key.toLowerCase() === 'p') {
      if (state.mode === 'flying') state.mode = 'paused';
      else if (state.mode === 'paused') state.mode = 'flying';
    } else if (key.toLowerCase() === 'm') audio.toggle();
  },
});

// Screenshot presets (?shot=1..4 or window.__SHOT): real game states, posed.
function applyShot(n) {
  if (n === 1) { chooseMission(0); startFlight(state); Object.assign(state, { dist: 1150, x: -30, y: 128, speed: 86, bank: 0.22, score: 640, ringIndex: 1 }); state.world.rings[0].done = true; state.message = 'Beacon threaded +460 — crate barge ahead'; state.messageT = 9; }
  if (n === 2) { chooseMission(1); startFlight(state); Object.assign(state, { dist: 2300, x: 40, y: 150, speed: 92, bank: -0.3, score: 1480, ringIndex: 3 }); state.world.rings.slice(0, 3).forEach((r) => { r.done = true; }); state.message = 'Aurora overhead — gust from port'; state.messageT = 9; }
  if (n === 3) { chooseMission(0); startFlight(state); Object.assign(state, { dist: state.world.stripDist - 780, x: 8, y: 58, speed: 66, bank: 0.05, throttle: 0.34, score: 2260, ringIndex: state.world.rings.length }); state.world.rings.forEach((r) => { r.done = true; }); state.world.barges.forEach((b) => { b.hit = true; }); state.message = 'Final approach — slow, flat, between the buoys'; state.messageT = 9; }
  if (n === 4) { chooseMission(1); startFlight(state); state.camera = 'cockpit'; Object.assign(state, { dist: 1500, x: -12, y: 132, speed: 88, bank: 0.14, score: 940, ringIndex: 2 }); state.world.rings.slice(0, 2).forEach((r) => { r.done = true; }); state.message = 'Cockpit — next beacon lit ahead'; state.messageT = 9; }
}
const shotParam = new URLSearchParams(location.search).get('shot');
const shot = Number(window.__SHOT || shotParam || 0);
if (shot >= 1 && shot <= 4) applyShot(shot);

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  if (!shot) stepFlight(state, input.poll(), dt);
  if (state.score !== lastScore) { audio.chime(state.score > lastScore); lastScore = state.score; }
  audio.engine(state.throttle, state.mode === 'flying');
  drawWorld(ctx, state);
  if (state.camera === 'cockpit') drawCockpit(ctx, state);
  drawHud(ctx, state);
  drawOverlay(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__aurora = { get state() { return state; }, selfTest };

// Game loop notes
// ---------------
// The loop uses requestAnimationFrame with a clamped delta time. Clamping
// matters: after a tab switch or a hiccup, an unclamped step would teleport
// the plane and could tunnel it through a ring plane or the ground. The
// clamp trades a brief slow-motion feel for never breaking the simulation.
// Simulation and rendering are separate passes over the same state object.
// Input is polled once per frame and handed to the flight step as intent,
// which keeps the step function pure enough for the headless self-test.
// Pause freezes simulation but still renders, so the paused frame shows
// exactly where the player left the plane instead of a blank or stale HUD.
// The debug handle on window is intentional: it lets automated checks read
// live state and run the self-test, and it costs a real player nothing.
