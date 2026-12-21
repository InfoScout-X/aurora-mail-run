// HUD: compass tape, lit gauges, course chart, menu and result overlays.
import { VIEW, MISSIONS } from './config.js';
const HW = VIEW.w, HH = VIEW.h;

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(8,24,38,.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,77,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function gauge(ctx, cx, cy, r, frac, label, value, colour) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
  ctx.fillStyle = '#0d2233'; ctx.fill();
  ctx.strokeStyle = '#d8e6ee'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 7, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, frac))));
  ctx.strokeStyle = colour; ctx.lineWidth = 6; ctx.stroke();
  const a = Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, frac)));
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = '700 19px system-ui'; ctx.fillText(value, cx, cy + r + 24);
  ctx.font = '600 11px system-ui'; ctx.fillStyle = '#bcd6e4'; ctx.fillText(label, cx, cy + r + 40);
}

export function drawHud(ctx, s) {
  // Top strip: the numbers the brief asks for, always readable.
  panel(ctx, 18, 14, 560, 58);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd34d';
  ctx.font = '800 17px system-ui';
  ctx.fillText(s.world.mission.name.toUpperCase(), 36, 39);
  ctx.fillStyle = '#fff'; ctx.font = '700 19px system-ui';
  ctx.fillText(`ALT ${Math.round(s.y * 3)} ft   SPD ${Math.round(s.speed)} kt   HDG ${String(Math.round(s.heading)).padStart(3, '0')}°`, 36, 63);
  panel(ctx, HW - 392, 14, 374, 58);
  ctx.fillStyle = '#fff'; ctx.font = '700 19px system-ui';
  const ringsDone = s.world.rings.filter((r) => r.done).length;
  ctx.fillText(`SCORE ${s.score}   BEACONS ${ringsDone}/${s.world.rings.length}   CRATES ${s.crates}`, HW - 374, 50);
  // Compass tape.
  panel(ctx, HW / 2 - 210, 14, 420, 44);
  ctx.textAlign = 'center'; ctx.font = '700 15px system-ui';
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((Math.round(s.heading) + d) % 360 + 360) % 360;
    const label = hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S' : hdg === 270 ? 'W' : String(Math.round(hdg / 10));
    ctx.fillStyle = d === 0 ? '#ffd34d' : '#cfe4ef';
    ctx.fillText(label, HW / 2 + d * 3.1, 42);
  }
  ctx.fillStyle = '#ffd34d'; ctx.beginPath();
  ctx.moveTo(HW / 2 - 7, 58); ctx.lineTo(HW / 2 + 7, 58); ctx.lineTo(HW / 2, 48); ctx.closePath(); ctx.fill();
  // Lit instrument cluster, bottom-left; throttle + bars bottom-right.
  gauge(ctx, 86, HH - 118, 52, s.speed / 130, 'AIRSPEED KT', String(Math.round(s.speed)), s.speed < 46 ? '#ff6b57' : '#57e389');
  gauge(ctx, 216, HH - 118, 52, s.y / 320, 'ALTITUDE FT', String(Math.round(s.y * 3)), '#6ec6ff');
  // Artificial horizon.
  ctx.save();
  ctx.beginPath(); ctx.arc(346, HH - 118, 52, 0, 7); ctx.clip();
  ctx.translate(346, HH - 118); ctx.rotate(-s.bank * 0.7);
  ctx.fillStyle = '#3d8fc4'; ctx.fillRect(-70, -70 + s.pitch * 34, 140, 70);
  ctx.fillStyle = '#7a5a34'; ctx.fillRect(-70, s.pitch * 34, 140, 70);
  ctx.restore();
  ctx.beginPath(); ctx.arc(346, HH - 118, 52, 0, 7); ctx.strokeStyle = '#d8e6ee'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(316, HH - 118); ctx.lineTo(338, HH - 118); ctx.moveTo(354, HH - 118); ctx.lineTo(376, HH - 118); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '700 19px system-ui';
  ctx.fillText(`${Math.round(s.heading)}°`, 346, HH - 42);
  ctx.font = '600 11px system-ui'; ctx.fillStyle = '#bcd6e4'; ctx.fillText('HEADING', 346, HH - 26);
  panel(ctx, HW - 330, HH - 178, 312, 160);
  ctx.textAlign = 'left'; ctx.font = '700 15px system-ui'; ctx.fillStyle = '#fff';
  const bars = [['THROTTLE', s.throttle, '#ffd34d'], ['FUEL', s.fuel / 100, s.fuel < 22 ? '#ff6b57' : '#57e389'], ['HULL', s.hull / 100, s.hull < 35 ? '#ff6b57' : '#6ec6ff']];
  bars.forEach(([label, frac, colour], i) => {
    const y = HH - 142 + i * 42;
    ctx.fillStyle = '#cfe4ef'; ctx.fillText(label, HW - 306, y + 5);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(HW - 196, y - 9, 150, 15, 7); ctx.fill();
    ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(HW - 196, y - 9, 150 * Math.max(0, Math.min(1, frac)), 15, 7); ctx.fill();
  });
  // Course chart: progress, rings, barges, strip.
  panel(ctx, HW / 2 - 260, HH - 64, 520, 46);
  const x0 = HW / 2 - 232, x1 = HW / 2 + 232, y = HH - 41;
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  const at = (d) => x0 + (x1 - x0) * Math.max(0, Math.min(1, d / s.world.stripDist));
  s.world.rings.forEach((r) => { ctx.fillStyle = r.done ? '#57e389' : r.missed ? '#ff6b57' : '#ffd34d'; ctx.beginPath(); ctx.arc(at(r.dist), y, 6, 0, 7); ctx.fill(); });
  s.world.barges.forEach((b) => { ctx.fillStyle = b.hit ? '#57e389' : '#ff9f43'; ctx.fillRect(at(b.dist) - 5, y + 9, 10, 7); });
  ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('STRIP', at(s.world.stripDist), y - 12);
  ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(at(s.dist), y - 13); ctx.lineTo(at(s.dist) - 7, y + 4); ctx.lineTo(at(s.dist) + 7, y + 4); ctx.closePath(); ctx.fill();
  if (s.inThermal) { ctx.fillStyle = '#bff0cf'; ctx.font = '800 17px system-ui'; ctx.fillText('THERMAL LIFT', HW / 2, 96); }
  if (s.messageT > 0 && s.message) {
    panel(ctx, HW / 2 - 330, 76, 660, 42);
    ctx.fillStyle = '#fff'; ctx.font = '700 19px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(s.message, HW / 2, 104);
  }
}

export function drawCockpit(ctx, s) {
  // Windscreen frame + glareshield; gauges from drawHud sit on the panel.
  ctx.fillStyle = '#12222f';
  ctx.beginPath(); ctx.moveTo(0, HH); ctx.lineTo(0, 470); ctx.quadraticCurveTo(HW / 2, 408, HW, 470); ctx.lineTo(HW, HH); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2c465a'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(60, HH); ctx.lineTo(210, 120); ctx.moveTo(HW - 60, HH); ctx.lineTo(HW - 210, 120); ctx.stroke();
  ctx.fillStyle = '#d43d2a'; ctx.fillRect(HW / 2 - 120, 452, 240, 16);
  ctx.fillStyle = '#fff'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('AURORA MAIL RUN', HW / 2, 465);
}

export function drawOverlay(ctx, s) {
  if (s.mode === 'flying') return;
  ctx.fillStyle = 'rgba(5,16,28,.58)'; ctx.fillRect(0, 0, HW, HH);
  panel(ctx, HW / 2 - 430, 92, 860, s.mode === 'menu' ? 520 : 400, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d'; ctx.font = '900 54px system-ui';
  ctx.fillText(s.mode === 'menu' ? 'AURORA MAIL RUN' : s.mode === 'won' ? 'MAIL DELIVERED' : s.mode === 'paused' ? 'PAUSED' : 'SORTIE LOST', HW / 2, 168);
  ctx.fillStyle = '#e8f4fb'; ctx.font = '600 20px system-ui';
  if (s.mode === 'menu') {
    ctx.fillText('Fly the island post: thread gold beacon rings, drop crates on barges,', HW / 2, 208);
    ctx.fillText('then splash down slow and flat on the lagoon strip.', HW / 2, 236);
    MISSIONS.forEach((m, i) => {
      const y = 292 + i * 74;
      if (i === s.missionId) { ctx.fillStyle = 'rgba(255,211,77,.2)'; ctx.beginPath(); ctx.roundRect(HW / 2 - 380, y - 34, 760, 62, 12); ctx.fill(); }
      ctx.fillStyle = i === s.missionId ? '#ffd34d' : '#fff'; ctx.font = '800 23px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}  ${m.name}`, HW / 2 - 356, y);
      ctx.fillStyle = '#bcd6e4'; ctx.font = '500 15px system-ui';
      ctx.fillText(m.brief, HW / 2 - 356, y + 22);
      ctx.textAlign = 'center';
    });
    ctx.fillStyle = '#fff'; ctx.font = '700 19px system-ui';
    ctx.fillText('ENTER take off · ←→ bank · ↑↓ pitch · R/F throttle · SPACE drop crate', HW / 2, 540);
    ctx.font = '600 16px system-ui'; ctx.fillStyle = '#bcd6e4';
    ctx.fillText('Mouse drag steers · C cockpit/chase · P pause · M sound', HW / 2, 570);
  } else {
    ctx.font = '600 21px system-ui';
    const lines = (s.result || '').match(/.{1,62}(\s|$)/g) || [];
    lines.forEach((line, i) => ctx.fillText(line.trim(), HW / 2, 232 + i * 32));
    ctx.fillStyle = '#ffd34d'; ctx.font = '900 40px system-ui';
    ctx.fillText(`SCORE ${s.score}`, HW / 2, 360);
    ctx.fillStyle = '#fff'; ctx.font = '700 19px system-ui';
    ctx.fillText(s.mode === 'paused' ? 'P resume · ENTER restart sortie' : 'ENTER fly again · 1/2/3 change mission', HW / 2, 424);
  }
}

// HUD design notes
// ----------------
// The HUD answers three questions at a glance: how fast, how high, and
// what is next. Speed and altitude sit where a pilot expects them, the
// objective line names the current task in plain words ("thread the ring",
// "drop the mail", "land on the strip"), and the fuel gauge changes color
// before it becomes an emergency so the warning is never a surprise.
// Gauges are drawn as simple bars with numeric readouts. Bars give trend,
// numbers give precision, and a landing judgment that depends on speed
// needs both. Text uses a clean sans with a soft shadow instead of boxed
// panels, keeping the sky visible; this is a sightseeing game as much as
// a scoring one. The debrief screen lists each scoring element with its
// points, because a single total hides what to improve on the next sortie.
// Restart and mission keys are printed on the debrief itself, so the
// player never has to remember a menu they saw once at the start.
