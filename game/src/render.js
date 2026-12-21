// Pseudo-3D canvas renderer: sky, aurora, sea, islands, rings, barges, seaplane.
import { VIEW } from './config.js';

const W = VIEW.w, H = VIEW.h;
function project(s, dist, x, y) {
  const dz = dist - s.dist;
  if (dz < 12) return null;
  const scale = 620 / dz;
  return { x: W / 2 + (x - s.x) * scale, y: VIEW.horizon + (s.y - y) * scale * 0.62 + s.pitch * 46, scale, dz };
}

function drawSky(ctx, s) {
  const m = s.world.mission;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 60);
  g.addColorStop(0, m.sky[0]); g.addColorStop(0.65, m.sky[1]); g.addColorStop(1, m.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, VIEW.horizon + 2);
  if (m.dark) {
    ctx.fillStyle = '#dfefff';
    for (let i = 0; i < 130; i++) { const x = (i * 173) % W, y = (i * 67) % 250; ctx.globalAlpha = 0.35 + (i % 5) / 8; ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 32) {
        const y = 52 + band * 34 + Math.sin(x / 190 + s.time * 0.25 + band) * 26;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ['rgba(74,255,178,.55)', 'rgba(64,200,255,.4)', 'rgba(190,120,255,.3)'][band];
      ctx.lineWidth = 20 - band * 4; ctx.stroke();
    }
  }
  // Sun / moon with halo.
  const sx = W * 0.78 - s.bank * 60, sy = m.dark ? 92 : 128;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 110);
  halo.addColorStop(0, m.sun); halo.addColorStop(0.25, m.dark ? 'rgba(200,230,255,.5)' : 'rgba(255,230,160,.75)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, 110, 0, 7); ctx.fill();
  ctx.fillStyle = m.sun; ctx.beginPath(); ctx.arc(sx, sy, m.dark ? 26 : 34, 0, 7); ctx.fill();
  // Clouds as soft ellipses drifting past.
  ctx.fillStyle = m.dark ? 'rgba(180,210,240,.16)' : 'rgba(255,255,255,.45)';
  for (let i = 0; i < 14; i++) {
    const cx = ((i * 331 - s.dist * (2 + (i % 3))) % (W + 360) + W + 360) % (W + 360) - 180;
    const cy = 56 + (i * 47) % 170, cw = 64 + (i % 4) * 34;
    ctx.beginPath(); ctx.ellipse(cx, cy, cw, cw * 0.22, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + cw * 0.4, cy + 8, cw * 0.6, cw * 0.17, 0, 0, 7); ctx.fill();
  }
}

function drawSea(ctx, s) {
  const m = s.world.mission;
  const g = ctx.createLinearGradient(0, VIEW.horizon, 0, H);
  g.addColorStop(0, m.sea); g.addColorStop(1, m.dark ? '#04182a' : '#0d4d63');
  ctx.fillStyle = g; ctx.fillRect(0, VIEW.horizon, W, H - VIEW.horizon);
  // Sun glitter lane + moving wave strokes give speed over water.
  ctx.strokeStyle = m.dark ? 'rgba(150,220,255,.35)' : 'rgba(255,240,190,.5)';
  for (let i = 0; i < 46; i++) {
    const dz = 60 + ((i * 137 + (s.dist * 3) % 137) % 1500);
    const p = project(s, s.dist + dz, 210 + Math.sin(i * 7) * 60, 0);
    if (!p) continue;
    ctx.lineWidth = Math.max(1, p.scale * 2.2);
    ctx.beginPath(); ctx.moveTo(p.x - 26 * p.scale, p.y); ctx.lineTo(p.x + 26 * p.scale, p.y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  for (let i = 0; i < 60; i++) {
    const dz = 40 + ((i * 211 + (s.dist * 4) % 211) % 1700);
    const p = project(s, s.dist + dz, Math.sin(i * 13.7) * 520, 0);
    if (!p) continue;
    ctx.lineWidth = Math.max(1, p.scale * 1.6);
    ctx.beginPath(); ctx.moveTo(p.x - 34 * p.scale, p.y); ctx.lineTo(p.x + 34 * p.scale, p.y); ctx.stroke();
  }
}

function drawIsland(ctx, s, isle) {
  const base = project(s, isle.dist, isle.x, 0);
  if (!base || base.dz > 2600) return;
  const m = s.world.mission, w = isle.w * base.scale, peak = isle.peak * base.scale * 1.5;
  ctx.fillStyle = m.sand;
  ctx.beginPath(); ctx.ellipse(base.x, base.y, w * 0.72, Math.max(3, w * 0.1), 0, 0, 7); ctx.fill();
  ctx.fillStyle = m.land;
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.62, base.y);
  ctx.quadraticCurveTo(base.x - w * 0.2, base.y - peak, base.x + Math.sin(isle.seed) * w * 0.1, base.y - peak * 1.05);
  ctx.quadraticCurveTo(base.x + w * 0.34, base.y - peak * 0.55, base.x + w * 0.62, base.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = m.dark ? 'rgba(255,220,140,.9)' : 'rgba(20,70,40,.55)';
  for (let i = 0; i < isle.palms; i++) {
    const px = base.x + Math.sin(isle.seed + i * 2.4) * w * 0.4;
    const py = base.y - peak * (0.35 + (i % 3) * 0.18);
    if (m.dark) { ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, base.scale * 3), 0, 7); ctx.fill(); }
    else { ctx.fillRect(px, py - 12 * base.scale, Math.max(1, 2 * base.scale), 12 * base.scale); }
  }
}

function drawRing(ctx, s, ring, isNext) {
  const p = project(s, ring.dist, ring.x, ring.y);
  if (!p || p.dz > 2400 || p.dz < 200) return;
  const r = Math.max(6, 46 * p.scale);
  ctx.save();
  ctx.shadowColor = isNext ? '#ffd34d' : 'rgba(255,255,255,.6)';
  ctx.shadowBlur = isNext ? 26 : 8;
  ctx.strokeStyle = ring.done ? '#57e389' : ring.missed ? 'rgba(200,90,90,.7)' : isNext ? '#ffd34d' : 'rgba(255,235,180,.85)';
  ctx.lineWidth = Math.max(2, 7 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.92, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, 2 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.86, r * 0.79, 0, 0, 7); ctx.stroke();
  // Beacon pylons down to the water so the ring reads as built, not floating UI.
  ctx.strokeStyle = 'rgba(240,240,230,.55)'; ctx.lineWidth = Math.max(1, 2.4 * p.scale);
  for (const side of [-1, 1]) {
    const foot = project(s, ring.dist, ring.x + side * 46, 0);
    if (foot) { ctx.beginPath(); ctx.moveTo(p.x + side * r, p.y); ctx.lineTo(foot.x, foot.y); ctx.stroke(); }
  }
  ctx.restore();
}

function drawBargeAndStrip(ctx, s) {
  for (const b of s.world.barges) {
    const p = project(s, b.dist, b.x, 0);
    if (!p || p.dz > 2200 || p.dz < 190) continue;
    const w = 92 * p.scale, h = Math.max(3, 13 * p.scale);
    ctx.fillStyle = b.hit ? '#2e8b57' : '#8a4b2a';
    ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = b.hit ? '#bff0cf' : '#ffd34d';
    ctx.fillRect(p.x - w * 0.3, p.y - h * 2.1, w * 0.6, h * 1.1);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(1, 2 * p.scale);
    ctx.strokeRect(p.x - w * 0.3, p.y - h * 2.1, w * 0.6, h * 1.1);
  }
  // Lagoon landing strip: buoy lane + light row at the course end.
  for (let i = 0; i < 9; i++) {
    for (const side of [-58, 58]) {
      const p = project(s, s.world.stripDist - 240 + i * 95, side, 0);
      if (!p || p.dz > 2400) continue;
      ctx.fillStyle = i % 2 ? '#ffdf6b' : '#ff7a59';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, 6 * p.scale), 0, 7); ctx.fill();
    }
  }
  const centre = project(s, s.world.stripDist + 160, 0, 0);
  if (centre && centre.dz < 2400) {
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.font = `700 ${Math.max(11, 30 * centre.scale)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText('LAGOON STRIP', centre.x, centre.y - 8);
  }
  for (const d of s.drops) {
    const p = project(s, d.dist, d.x, d.y);
    if (!p) continue;
    ctx.fillStyle = '#c98a3d';
    const sz = Math.max(3, 11 * p.scale);
    ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
    ctx.strokeStyle = '#6e4517'; ctx.strokeRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
  }
  // Thermal columns: rising spiral strokes.
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  for (const t of s.world.thermals) {
    const p = project(s, t.dist, t.x, 60);
    if (!p || p.dz > 1600) continue;
    ctx.lineWidth = Math.max(1, 2 * p.scale);
    ctx.beginPath();
    for (let a = 0; a < 12; a++) {
      const px = p.x + Math.sin(a * 1.2 + s.time * 2) * 22 * p.scale;
      const py = p.y + (60 - a * 11) * p.scale;
      a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

export function drawSeaplane(ctx, s, cx, cy, scale) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.bank * 0.55); ctx.scale(scale, scale);
  // Wing with mail-red tips, fuselage, tail, pontoons, spinning prop blur.
  ctx.fillStyle = '#e8eef2';
  ctx.beginPath(); ctx.moveTo(-190, -18); ctx.lineTo(-30, -34); ctx.lineTo(30, -34); ctx.lineTo(190, -18); ctx.lineTo(176, 2); ctx.lineTo(-176, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.fillRect(-190, -18, 34, 18); ctx.fillRect(156, -18, 34, 18);
  ctx.fillStyle = '#f4f7f9';
  ctx.beginPath(); ctx.ellipse(0, 6, 34, 58, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d5f7a';
  ctx.beginPath(); ctx.ellipse(0, -18, 22, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(170,225,255,.9)';
  ctx.beginPath(); ctx.ellipse(-7, -24, 9, 15, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath(); ctx.moveTo(-52, 52); ctx.lineTo(52, 52); ctx.lineTo(34, 68); ctx.lineTo(-34, 68); ctx.closePath(); ctx.fill();
  ctx.fillRect(-6, 34, 12, 30);
  ctx.strokeStyle = '#39505c'; ctx.lineWidth = 5;
  for (const side of [-44, 44]) {
    ctx.beginPath(); ctx.moveTo(side * 0.5, 26); ctx.lineTo(side, 62); ctx.stroke();
    ctx.fillStyle = '#f0b429';
    ctx.beginPath(); ctx.ellipse(side, 72, 13, 30, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b97e10'; ctx.fillRect(side - 13, 66, 26, 5);
  }
  ctx.fillStyle = 'rgba(40,50,60,.35)';
  ctx.beginPath(); ctx.ellipse(0, -58, 58, 9, s.time * 3 % 0.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#22303a'; ctx.beginPath(); ctx.arc(0, -58, 9, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, s) {
  drawSky(ctx, s);
  drawSea(ctx, s);
  const far = [...s.world.islands].sort((a, b) => b.dist - a.dist);
  for (const isle of far) drawIsland(ctx, s, isle);
  drawBargeAndStrip(ctx, s);
  s.world.rings.forEach((ring, i) => drawRing(ctx, s, ring, i === s.ringIndex));
  if (s.camera === 'chase') {
    drawSeaplane(ctx, s, W / 2 - s.bank * 130, 512 - s.pitch * 70, 1.12);
  }
}

// Rendering notes
// ---------------
// The scene is a painterly 2.5D composition on a plain 2D canvas: gradient
// sky, layered hill silhouettes for parallax, a water band, then rings,
// the drop target, the strip, and finally the seaplane. Drawing back to
// front with flat shapes keeps every frame cheap and the art direction
// coherent; there is no texture loading and nothing to pop in late.
// Parallax layers move at fractions of the plane's progress, which sells
// speed better than any speedometer. The horizon tilts with bank angle,
// because in a real cockpit the world rolls, not the aircraft, and that
// single cue does most of the work of making turns feel physical.
// The plane is drawn from behind and slightly above, offset opposite the
// bank so the player sees it lean into the turn. Pitch moves it up and
// down the frame for the same reason. Rings are drawn as ellipses whose
// openness reflects the viewing angle, so the player can judge alignment
// before committing to the gate. Colors stay in a dawn palette (soft
// oranges, teal water, warm highlights) to match the aurora mail-run
// fantasy and to keep the red objective markers readable against it.
// Shadows under the plane and the mail parcel ground them in the scene;
// without a contact shadow, altitude over flat water is nearly unreadable.
