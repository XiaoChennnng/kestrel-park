// pitch.js — the green rectangle and everything painted on it: mown stripes, the
// markings in their real proportions, two goals with nets, the ball with its shadow
// and trail, and the standing water that a wet night leaves along the touchlines.

import { CENTRE, MARK, PITCH, PITCH_SX, PITCH_SY } from './config.js';

const px = (m) => m * PITCH_SX;   // metres along the pitch
const py = (m) => m * PITCH_SY;   // metres across it

const GX0 = PITCH.x0;
const GX1 = PITCH.x0 + PITCH.w;
const GY0 = PITCH.y0;
const GY1 = PITCH.y0 + PITCH.h;

export function drawTurf(ctx, wet) {
  const stripes = 16;
  const w = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2a7d47' : '#256f3f';
    ctx.fillRect(GX0 + i * w, GY0, w + 1, PITCH.h);
  }
  // Faint mowing burn along the centre, and the darker band at the edges of the light.
  const g = ctx.createLinearGradient(0, GY0, 0, GY1);
  g.addColorStop(0, 'rgba(0,0,0,0.20)');
  g.addColorStop(0.22, 'rgba(0,0,0,0.02)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  g.addColorStop(0.78, 'rgba(0,0,0,0.02)');
  g.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = g;
  ctx.fillRect(GX0, GY0, PITCH.w, PITCH.h);

  // Worn goalmouths.
  for (const gx of [GX0, GX1]) {
    const rg = ctx.createRadialGradient(gx, CENTRE.y, 4, gx, CENTRE.y, 120);
    rg.addColorStop(0, 'rgba(120,96,52,0.30)');
    rg.addColorStop(1, 'rgba(120,96,52,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(gx - 120, CENTRE.y - 120, 240, 240);
  }

  // Pools of light: four banks on the roof, so the turf is never one flat green.
  for (const [lx, ly, r] of [[250, 150, 430], [1030, 150, 430], [250, 560, 430], [1030, 560, 430]]) {
    const lg = ctx.createRadialGradient(lx, ly, 20, lx, ly, r);
    lg.addColorStop(0, 'rgba(226,244,255,0.10)');
    lg.addColorStop(0.55, 'rgba(210,236,250,0.045)');
    lg.addColorStop(1, 'rgba(210,236,250,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(lx, ly, r * 1.15, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (wet > 0) {
    // Standing water: soft bright smears along the flanks.
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const x = GX0 + (i * 137) % PITCH.w;
      const y = GY0 + 40 + ((i * 97) % (PITCH.h - 80));
      const rg = ctx.createRadialGradient(x, y, 2, x, y, 46);
      rg.addColorStop(0, `rgba(190,225,235,${0.10 * wet})`);
      rg.addColorStop(1, 'rgba(190,225,235,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(x, y, 54, 20, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function line(ctx, x1, y1, x2, y2, width = 2, alpha = 0.92) {
  ctx.strokeStyle = `rgba(238,246,240,${alpha})`;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawMarkings(ctx) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Touchlines and goal lines.
  ctx.strokeStyle = 'rgba(238,246,240,0.92)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(GX0, GY0, PITCH.w, PITCH.h);

  // Halfway line and centre circle.
  line(ctx, CENTRE.x, GY0, CENTRE.x, GY1, 2.2);
  ctx.strokeStyle = 'rgba(238,246,240,0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(CENTRE.x, CENTRE.y, px(MARK.circle), py(MARK.circle), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(238,246,240,0.95)';
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 3.4, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [0, 1]) {
    const dir = side === 0 ? 1 : -1;
    const goalX = side === 0 ? GX0 : GX1;
    // Penalty area, six-yard box, penalty spot, D.
    const boxW = py(MARK.boxWidth);
    const boxD = px(MARK.boxDepth);
    ctx.strokeStyle = 'rgba(238,246,240,0.92)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(
      side === 0 ? goalX : goalX - boxD,
      CENTRE.y - boxW / 2,
      boxD,
      boxW,
    );
    const sixW = py(MARK.sixWidth);
    const sixD = px(MARK.sixDepth);
    ctx.strokeRect(side === 0 ? goalX : goalX - sixD, CENTRE.y - sixW / 2, sixD, sixW);

    const spotX = goalX + dir * px(MARK.spot);
    ctx.fillStyle = 'rgba(238,246,240,0.95)';
    ctx.beginPath();
    ctx.arc(spotX, CENTRE.y, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // The D: an arc outside the box, drawn as a clip so it stops at the box line.
    ctx.save();
    ctx.beginPath();
    if (side === 0) ctx.rect(goalX + boxD, GY0, PITCH.w - boxD, PITCH.h);
    else ctx.rect(GX0, GY0, PITCH.w - boxD, PITCH.h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(238,246,240,0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(spotX, CENTRE.y, px(MARK.circle), py(MARK.circle), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Corner flag: a pole and a small pennant that lifts in the wind.
    for (const cy of [GY0, GY1]) {
      const fy = cy === GY0 ? GY0 + 3 : GY1 - 3;
      ctx.strokeStyle = 'rgba(235,244,240,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(goalX, fy);
      ctx.lineTo(goalX, fy + (cy === GY0 ? 17 : -17));
      ctx.stroke();
      ctx.fillStyle = side === 0 ? 'rgba(242,178,60,0.85)' : 'rgba(89,195,201,0.85)';
      ctx.beginPath();
      ctx.moveTo(goalX, fy + (cy === GY0 ? 17 : -17));
      ctx.lineTo(goalX + (side === 0 ? 9 : -9), fy + (cy === GY0 ? 13 : -13));
      ctx.lineTo(goalX, fy + (cy === GY0 ? 9 : -9));
      ctx.closePath();
      ctx.fill();
    }

    // Corner arcs.
    for (const cy of [GY0, GY1]) {
      const start = side === 0 ? (cy === GY0 ? 0 : -Math.PI / 2) : (cy === GY0 ? Math.PI / 2 : Math.PI);
      ctx.beginPath();
      ctx.ellipse(goalX, cy, px(MARK.cornerR), py(MARK.cornerR), 0, start, start + Math.PI / 2);
      ctx.strokeStyle = 'rgba(238,246,240,0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Two goals, each a frame with a net that reads as mesh at 1280 wide. */
export function drawGoals(ctx, clubA, clubB) {
  for (const side of [0, 1]) {
    const goalX = side === 0 ? GX0 : GX1;
    const dir = side === 0 ? -1 : 1;
    const halfW = py(MARK.goalWidth) / 2;
    const depth = px(MARK.goalDepth) * 1.4;
    const backX = goalX + dir * depth;
    const netColor = side === 0 ? 'rgba(247,217,160,0.55)' : 'rgba(184,238,240,0.55)';

    // The net's mouth, tinted the club's colour so the two ends read apart.
    ctx.save();
    const g = ctx.createLinearGradient(goalX, 0, backX, 0);
    g.addColorStop(0, 'rgba(10,20,20,0.55)');
    g.addColorStop(1, 'rgba(10,20,20,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(goalX, backX), CENTRE.y - halfW, depth, halfW * 2);

    // Mesh: verticals, then horizontals, fading toward the back.
    ctx.strokeStyle = netColor;
    ctx.lineWidth = 0.9;
    for (let i = 1; i <= 6; i++) {
      const x = goalX + dir * (depth * (i / 6));
      ctx.beginPath();
      ctx.moveTo(x, CENTRE.y - halfW);
      ctx.lineTo(x, CENTRE.y + halfW);
      ctx.stroke();
    }
    for (let i = 1; i < 10; i++) {
      const y = CENTRE.y - halfW + (halfW * 2 * i) / 10;
      ctx.beginPath();
      ctx.moveTo(goalX, y);
      ctx.lineTo(backX, y);
      ctx.stroke();
    }
    ctx.restore();

    // Posts and crossbar, thick enough to see.
    ctx.strokeStyle = '#f5fbf7';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(goalX, CENTRE.y - halfW);
    ctx.lineTo(backX, CENTRE.y - halfW);
    ctx.moveTo(goalX, CENTRE.y + halfW);
    ctx.lineTo(backX, CENTRE.y + halfW);
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(goalX, CENTRE.y - halfW - 2);
    ctx.lineTo(goalX, CENTRE.y + halfW + 2);
    ctx.stroke();
    // The net's back frame.
    ctx.strokeStyle = 'rgba(240,250,245,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(backX, CENTRE.y - halfW);
    ctx.lineTo(backX, CENTRE.y + halfW);
    ctx.stroke();
  }
}

/** The ball: a shadow on the turf, the ball lifted by its height, and its trail. */
export function drawBall(ctx, ball) {
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const a = Math.max(0, t.life) * 0.32;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z * 0.6, 6.5 * (i / Math.max(1, ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow shrinks and shifts as the ball climbs.
  const sh = Math.max(0.35, 1 - ball.z / 120);
  ctx.fillStyle = `rgba(3,10,6,${0.36 * sh})`;
  ctx.beginPath();
  ctx.ellipse(ball.x + ball.z * 0.18, ball.y + 4 + ball.z * 0.1, 7 * sh, 3.6 * sh, 0, 0, Math.PI * 2);
  ctx.fill();

  const by = ball.y - ball.z * 0.6;
  const r = 6.6;
  const g = ctx.createRadialGradient(ball.x - 2, by - 2.5, 1, ball.x, by, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.72, '#f2f4f0');
  g.addColorStop(1, '#c9cfc7');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,52,44,0.55)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Three specks of the classic panel pattern.
  ctx.fillStyle = '#2b3a33';
  ctx.beginPath();
  ctx.arc(ball.x - 1.6, by - 1.4, 1.5, 0, Math.PI * 2);
  ctx.arc(ball.x + 2.2, by + 1.1, 1.2, 0, Math.PI * 2);
  ctx.arc(ball.x - 0.4, by + 2.6, 1.0, 0, Math.PI * 2);
  ctx.fill();
}

/** Diagonal rain, thrown across the whole frame. */
export function drawRain(ctx, intensity, t, wind) {
  if (intensity <= 0) return;
  const count = Math.round(150 * intensity);
  ctx.save();
  ctx.strokeStyle = `rgba(206,228,245,${0.20 * intensity})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const seed = (i * 2654435761) % 4294967296;
    const sx = (seed % 1400) - 60;
    const speed = 620 + (seed % 260);
    const drift = wind * 62;
    const y = ((t * speed + (seed % 720)) % 800) - 40;
    const x = (sx + y * (drift / 700)) % 1340 - 60;
    ctx.moveTo(x, y);
    ctx.lineTo(x - drift * 0.05, y + 15);
  }
  ctx.stroke();
  ctx.restore();
}
