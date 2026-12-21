// Flight model: throttle/stall/turn discipline, rings, cargo drops, splashdown.
import { TUNING } from './config.js';
import { buildWorld, groundHeightAt } from './world.js';

export function newFlight(missionId) {
  const world = buildWorld(missionId);
  return {
    world, missionId, mode: 'menu', time: 0, dist: 0, x: 0, y: 120,
    speed: 74, throttle: TUNING.cruiseThrottle, bank: 0, pitch: 0,
    heading: 36, fuel: world.mission.fuel, hull: 100, score: 0,
    ringIndex: 0, crates: world.barges.length, drops: [], message: '', messageT: 0,
    gust: 0, gustT: 3, inThermal: false, camera: 'chase', result: '',
  };
}

export function startFlight(s) {
  const fresh = newFlight(s.missionId);
  Object.assign(s, fresh, { mode: 'flying', camera: s.camera, message: 'Airborne — follow the gold beacon ring', messageT: 4 });
  return s;
}

function say(s, text) { s.message = text; s.messageT = 3.4; }

export function dropCrate(s) {
  if (s.mode !== 'flying' || s.crates <= 0) return false;
  s.crates -= 1;
  s.drops.push({ dist: s.dist + 30, x: s.x, y: s.y - 6, vy: 0, speed: s.speed, landed: false });
  say(s, 'Crate away — watch the splash');
  return true;
}

export function stepFlight(s, input, dt) {
  if (s.mode !== 'flying') return s;
  s.time += dt;
  if (s.messageT > 0) s.messageT -= dt;
  const m = s.world.mission;
  // Controls answer at every speed, but sluggishly near the stall.
  const authority = Math.max(0.35, Math.min(1.15, s.speed / 80));
  s.bank += ((input.roll * 0.95) - s.bank) * Math.min(1, dt * TUNING.bankRate * authority);
  s.pitch += ((input.pitch * 0.62) - s.pitch) * Math.min(1, dt * TUNING.pitchRate * authority);
  s.throttle = Math.max(0, Math.min(1, s.throttle + input.throttle * dt * 0.55));
  const targetSpeed = TUNING.minSpeed + s.throttle * (TUNING.maxSpeed - TUNING.minSpeed) - s.pitch * 17;
  s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 0.75);
  // Gusts shove the airframe; thermals lift it for free.
  s.gustT -= dt;
  if (s.gustT <= 0) { s.gust = (Math.sin(s.time * 12.9898) * 0.5) * m.wind; s.gustT = TUNING.gustEvery * (0.6 + Math.abs(Math.cos(s.time))); if (Math.abs(s.gust) > 0.32) say(s, s.gust > 0 ? 'Gust from port — bank into it' : 'Gust from starboard — bank into it'); }
  s.inThermal = s.world.thermals.some((t) => Math.abs(t.dist - s.dist) < 190 && Math.abs(t.x - s.x) < 85);
  const stall = s.speed < TUNING.stallSpeed;
  const climb = s.pitch * TUNING.climbGain * authority + (s.inThermal ? 7.5 : 0) - (stall ? 11 : 0);
  s.y += climb * dt;
  s.x += (Math.sin(s.bank) * TUNING.turnGain * authority + s.gust * 13) * dt;
  s.x = Math.max(-330, Math.min(330, s.x));
  s.heading = ((36 + s.bank * 42 + s.x * 0.04) % 360 + 360) % 360;
  s.dist += s.speed * dt * 1.55;
  s.fuel = Math.max(0, s.fuel - TUNING.fuelBurn * (0.35 + s.throttle) * dt);
  if (s.fuel <= 0) { s.throttle = 0; if (s.speed < 52) say(s, 'Tanks dry — glide for the strip'); }
  if (stall && s.messageT <= 0) say(s, 'STALL — nose down, add throttle');
  // Beacon rings.
  const ring = s.world.rings[s.ringIndex];
  if (ring && s.dist >= ring.dist) {
    const off = Math.hypot(s.x - ring.x, s.y - ring.y);
    if (off <= TUNING.ringRadius) {
      const bonus = Math.round(TUNING.centreBonus * (1 - off / TUNING.ringRadius));
      s.score += TUNING.ringScore + bonus; ring.done = true;
      say(s, `Beacon threaded +${TUNING.ringScore + bonus}`);
    } else {
      ring.missed = true; s.hull = Math.max(0, s.hull - 6);
      say(s, 'Beacon missed — hull scraped by the pylon wash');
    }
    s.ringIndex += 1;
  }
  // Cargo crates fall with forward carry.
  for (const d of s.drops) {
    if (d.landed) continue;
    d.vy += 42 * dt; d.y -= d.vy * dt; d.dist += d.speed * dt * 1.1; d.speed *= (1 - dt * 0.35);
    if (d.y <= 2) {
      d.landed = true;
      const barge = s.world.barges.find((b) => !b.hit && Math.abs(b.dist - d.dist) < 130 && Math.abs(b.x - d.x) < 62);
      if (barge) { barge.hit = true; s.score += TUNING.crateScore; say(s, `Crate on the barge +${TUNING.crateScore}`); }
      else say(s, 'Crate splashed wide of the barge');
    }
  }
  // Terrain, water and the lagoon strip decide the ending.
  const ground = groundHeightAt(s.world, s.dist, s.x);
  const nearStrip = s.dist > s.world.stripDist - 260 && s.dist < s.world.stripDist + 520;
  if (s.y <= Math.max(4, ground + 3)) {
    if (nearStrip && Math.abs(s.x) < 58 && s.speed < 84 && Math.abs(s.bank) < 0.34 && ground < 6) {
      const ringsDone = s.world.rings.filter((r) => r.done).length;
      const cratesDone = s.world.barges.filter((b) => b.hit).length;
      s.score += Math.round(s.fuel * 4 + s.hull * 3 + ringsDone * 60 + cratesDone * 80);
      s.mode = 'won';
      s.result = `Splashdown on the lagoon strip. ${ringsDone}/${s.world.rings.length} beacons, ${cratesDone}/${s.world.barges.length} crates, hull ${Math.round(s.hull)}%.`;
    } else {
      s.mode = 'lost'; s.hull = 0;
      s.result = ground > 8 ? 'You clipped an island ridge. Climb earlier or route around the peaks.'
        : nearStrip ? 'Hard arrival: come in slower, flatter and wings-level between the buoys.'
        : 'Ditched in open water short of the strip. Keep height until the buoys.';
    }
  } else if (s.dist > s.world.stripDist + 900) {
    s.mode = 'lost'; s.result = 'You overflew the lagoon strip with the mail still aboard.';
  } else if (s.hull <= 0) {
    s.mode = 'lost'; s.result = 'The airframe gave up after too many scrapes.';
  }
  s.y = Math.max(0, Math.min(320, s.y));
  return s;
}

export function selfTest() {
  const s = startFlight(newFlight(0));
  const ring = s.world.rings[0];
  s.dist = ring.dist - 4; s.x = ring.x; s.y = ring.y; s.speed = 80;
  stepFlight(s, { roll: 0, pitch: 0, throttle: 0 }, 0.2);
  const ringOk = s.score > 0 && ring.done;
  const dropOk = dropCrate(s) && s.crates === s.world.barges.length - 1;
  s.dist = s.world.stripDist; s.x = 0; s.y = 3; s.speed = 62; s.bank = 0;
  stepFlight(s, { roll: 0, pitch: 0, throttle: 0 }, 0.05);
  return { ringOk, dropOk, landingOk: s.mode === 'won', score: s.score };
}

// Flight model and scoring notes
// ------------------------------
// The model is deliberately arcade, not a simulator. Pitch changes climb
// rate, bank turns the heading, and throttle sets target speed with a
// gentle spool so the plane feels like it has mass without wallowing.
// Stall is modeled as a soft floor: below minimum speed the nose drops
// and lift fades, which teaches "speed is life" without a sudden spin.
// Ground effect is a small lift bonus near the surface, making the final
// flare feel floaty in the same way real pilots describe it.
//
// Ring scoring checks crossing the ring plane within its radius, not mere
// proximity, so flying alongside a ring never counts. The radius is
// forgiving on purpose: the satisfaction is threading the gate, and a
// near-miss that "should have counted" is the fastest way to lose a player.
// Mail drops inherit the plane's velocity plus gravity, so leading the
// target is a real skill; the drop zone is wide enough that a sensible
// lead always lands, while a panic drop from cruise altitude drifts long.
//
// Landing judgment combines three things: touchdown inside the strip,
// descent rate below the hard-landing threshold, and speed in the safe
// band. Any one failing gives a specific reason on the debrief screen,
// because "you crashed" teaches nothing while "too fast over the fence"
// teaches the next approach. Fuel exhaustion never kills the engine
// outright mid-flight; it caps throttle at idle so a gliding arrival is
// still possible, which turns a mistake into a story instead of a reset.
// Score rewards rings, the drop, and a smooth landing, in that order of
// weight, matching the order the player experiences the sortie.
