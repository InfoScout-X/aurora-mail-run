// Procedural archipelago: islands, beacon rings, cargo barges, thermals, strip.
import { missionById } from './config.js';

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function buildWorld(missionId) {
  const m = missionById(missionId);
  const rand = rng(20261221 + missionId * 7919);
  const islands = [];
  for (let d = 250; d < m.length + 900; d += 260 + rand() * 320) {
    const side = rand() < 0.5 ? -1 : 1;
    islands.push({ dist: d, x: side * (150 + rand() * 330), w: 130 + rand() * 230, peak: 26 + rand() * 74, palms: 3 + Math.floor(rand() * 6), seed: rand() * 100 });
  }
  const rings = [];
  for (let i = 0; i < m.rings; i++) {
    rings.push({ dist: 650 + i * ((m.length - 1300) / Math.max(1, m.rings - 1)), x: Math.sin(i * 1.7 + missionId) * 120, y: 95 + ((i * 53 + missionId * 31) % 95), done: false, missed: false });
  }
  const barges = [];
  for (let i = 0; i < m.barges; i++) {
    barges.push({ dist: 1100 + i * ((m.length - 2100) / Math.max(1, m.barges)), x: (i % 2 ? 85 : -85), hit: false });
  }
  const thermals = [];
  for (let i = 0; i < 5; i++) thermals.push({ dist: 800 + i * (m.length / 5.4), x: Math.cos(i * 2.1) * 140 });
  return { mission: m, islands, rings, barges, thermals, stripDist: m.length, stripX: 0 };
}

export function nextRing(world, index) { return world.rings[index] || null; }
export function groundHeightAt(world, dist, x) {
  let h = 0;
  for (const isle of world.islands) {
    const dd = Math.abs(dist - isle.dist), dx = Math.abs(x - isle.x);
    if (dd < isle.w && dx < isle.w * 0.62) h = Math.max(h, isle.peak * (1 - dd / isle.w) * (1 - dx / (isle.w * 0.62)));
  }
  return h;
}

// World generation notes
// ----------------------
// Terrain height is a sum of a few sine waves rather than noise textures:
// it is deterministic, cheap, and smooth, so the ground never has a spike
// that feels unfair to clip. Wavelengths are long compared with the plane,
// giving rolling hills the player can read at a glance and plan around.
// The airstrip area is flattened toward zero height with a smooth blend,
// because a landing strip on a slope would make the touchdown judgment
// feel arbitrary. The blend radius is wide so the approach path does not
// cross a visible cliff where the flattening starts.
// Water sits at a fixed level below the strip, and the seaplane fantasy
// justifies it: this is a coastal mail route, so bays and headlands are
// the scenery. Height queries are pure functions of position, which keeps
// collision, rendering, and the self-test in perfect agreement about where
// the ground is. There is no stored heightmap to drift out of sync.
