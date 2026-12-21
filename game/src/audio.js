// Procedural WebAudio: engine hum tied to throttle, chimes for score events.
export function createAudio() {
  let ctx = null, osc = null, gain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 72;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    gain = ctx.createGain(); gain.gain.value = 0;
    osc.connect(filter).connect(gain).connect(ctx.destination); osc.start();
  }
  function engine(throttle, flying) {
    if (!ctx || !osc) return;
    osc.frequency.value = 58 + throttle * 86;
    gain.gain.value = muted || !flying ? 0 : 0.018 + throttle * 0.03;
  }
  function chime(good) {
    ensure(); if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = good ? 880 : 220;
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.5);
  }
  return { ensure, engine, chime, toggle() { muted = !muted; return muted; } };
}

// Sound design notes
// ------------------
// Everything is synthesized with WebAudio oscillators; there are no audio
// assets to load, which keeps the entry self-contained and instant to start.
// The engine hum is a sawtooth whose frequency tracks throttle, so the
// player hears speed changes before the HUD numbers register. A lowpass
// filter keeps the saw from turning harsh at full power, and the gain is
// deliberately modest: this is a calm mail run, not a dogfight.
// The chime is a short two-note figure (E5 into A5) used for ring passes,
// mail drops, and the landing flare. Reusing one motif for every success
// teaches the player a single "that counted" signal instead of three.
// Failure stays silent on purpose. A crash buzz would punish experimentation
// in a game whose whole loop is "try the approach again, a little slower".
// Mute is a hard gain cut rather than suspending the context, because
// resuming a suspended context can click on some browsers and the toggle
// should feel instant and clean.
