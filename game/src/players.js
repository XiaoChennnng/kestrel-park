// players.js — eleven shirts a side. Each player keeps his formation slot, his legs,
// his legs' remaining fuel and the direction his shoulders point; the match sets a
// target and this file turns it into movement, then paints everybody.

import { CLUBS, PITCH, PHYSICS, SHAPES, speedPx } from './config.js';

const GK_KIT = ['#2fa36b', '#e8d24a'];
const SKIN = ['#e8b892', '#c98d62', '#8e5c3c', '#f0c9a4'];
const BOOTS = ['#f2f5f7', '#1b2230', '#e8552f', '#2f7fe8'];

export function createTeam(side, shapeName) {
  const club = CLUBS[side];
  const shape = SHAPES[shapeName];
  const players = shape.map((slot, i) => ({
    team: side,
    idx: i,
    role: slot[2],
    gk: slot[2] === 'GK',
    num: slot[2] === 'GK' ? 1 : (i <= 4 ? i + 1 : i + 4),
    fx: slot[0],
    fy: slot[1],
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    dir: side === 0 ? 0 : Math.PI,
    targetX: 0,
    targetY: 0,
    homeX: 0,
    homeY: 0,
    stamina: 1,
    legPhase: 0,
    skin: SKIN[(side * 5 + i * 3) % SKIN.length],
    boots: BOOTS[(side + i) % BOOTS.length],
    gkKit: GK_KIT[side],
    lastTouch: -1,
    runTimer: 0,
    markTarget: null,
    sprinting: false,
    kickCooldown: 0,
  }));
  const team = { side, club, shapeName, players, bench: [] };
  resetTeam(team);
  return team;
}

function slotToPitch(team, p) {
  const fx = team.side === 0 ? p.fx : 1 - p.fx;
  return {
    x: PITCH.x0 + fx * PITCH.w,
    y: PITCH.y0 + p.fy * PITCH.h,
  };
}

export function resetTeam(team) {
  for (const p of team.players) {
    const s = slotToPitch(team, p);
    p.x = s.x;
    p.y = s.y;
    p.homeX = s.x;
    p.homeY = s.y;
    p.targetX = s.x;
    p.targetY = s.y;
    p.vx = 0;
    p.vy = 0;
    p.dir = team.side === 0 ? 0 : Math.PI;
  }
}

/** Where a player's slot sits once the team slides with the ball. */
export function refreshHome(team, ball) {
  const shift = (ball.x - (PITCH.x0 + PITCH.w / 2)) * 0.34;
  const press = (ball.y - (PITCH.y0 + PITCH.h / 2)) * 0.22;
  for (const p of team.players) {
    const s = slotToPitch(team, p);
    const forward = team.side === 0 ? 1 : -1;
    p.homeX = clamp(s.x + shift * forward * (p.role === 'GK' ? 0.12 : 1), PITCH.x0 + 8, PITCH.x0 + PITCH.w - 8);
    p.homeY = clamp(s.y + press * (p.role === 'GK' ? 0.3 : 0.9), PITCH.y0 + 8, PITCH.y0 + PITCH.h - 8);
    if (p.role === 'GK') {
      p.homeX = team.side === 0 ? PITCH.x0 + 26 : PITCH.x0 + PITCH.w - 26;
      p.homeY = clamp(PITCH.y0 + PITCH.h / 2 + (ball.y - (PITCH.y0 + PITCH.h / 2)) * 0.12, PITCH.y0 + 40, PITCH.y0 + PITCH.h - 40);
    }
  }
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Turn this frame's target into a step, burning fuel while sprinting. */
export function stepPlayer(p, dt, wantSprint) {
  const dx = p.targetX - p.x;
  const dy = p.targetY - p.y;
  const d = Math.hypot(dx, dy);
  const fuel = 0.62 + 0.38 * p.stamina;
  const top = speedPx(PHYSICS.maxPlayerSpeed) * fuel * (wantSprint ? PHYSICS.sprintFactor : 1);
  if (d > 1.2) {
    const ax = (dx / d) * PHYSICS.playerAccel * 16;
    const ay = (dy / d) * PHYSICS.playerAccel * 16;
    p.vx += ax * dt;
    p.vy += ay * dt;
    const v = Math.hypot(p.vx, p.vy);
    const cap = Math.min(top, d / Math.max(dt, 0.0001));
    if (v > cap) {
      p.vx = (p.vx / v) * cap;
      p.vy = (p.vy / v) * cap;
    }
    p.dir = Math.atan2(p.vy || dy, p.vx || dx);
    p.sprinting = wantSprint && v > top * 0.55;
  } else {
    p.vx *= 1 - 9 * dt;
    p.vy *= 1 - 9 * dt;
    p.sprinting = false;
  }
  const before = p.x;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = clamp(p.x, PITCH.x0 + 4, PITCH.x0 + PITCH.w - 4);
  p.y = clamp(p.y, PITCH.y0 + 4, PITCH.y0 + PITCH.h - 4);

  const moved = Math.abs(p.x - before) + Math.abs(p.y - 0);
  p.legPhase = (p.legPhase + moved * 0.09) % (Math.PI * 2);
  p.stamina = clamp(p.stamina + (p.sprinting ? -PHYSICS.staminaDrain : PHYSICS.staminaRegen) * dt, 0, 1);
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
  if (p.runTimer > 0) p.runTimer -= dt;
}

/** Paint one player: shadow, legs, shirt, shorts band, number, and a marker on the one you steer. */
export function drawPlayer(ctx, p, opts = {}) {
  const { controlled = false, club } = opts;
  const r = 8.4;
  ctx.save();
  ctx.translate(p.x, p.y);

  // Shadow, thrown slightly down-right as if under floodlights.
  ctx.fillStyle = 'rgba(4,10,8,0.38)';
  ctx.beginPath();
  ctx.ellipse(3, 8, r * 1.15, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs: two stubs under the torso that swap forward as he runs.
  const swing = Math.sin(p.legPhase) * 3.4;
  const legColor = p.gk ? '#141b24' : club.shorts;
  ctx.fillStyle = legColor;
  ctx.beginPath();
  ctx.ellipse(-3.1, 8.4 + swing, 2.5, 4.0, 0, 0, Math.PI * 2);
  ctx.ellipse(3.1, 8.4 - swing, 2.5, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.boots;
  ctx.beginPath();
  ctx.ellipse(-3.1, 11.4 + swing, 2.2, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(3.1, 11.4 - swing, 2.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Socks: a band of the club's colour above the boot.
  ctx.fillStyle = p.gk ? p.gkKit : club.socks;
  ctx.beginPath();
  ctx.ellipse(-3.1, 10.1 + swing, 2.2, 1.2, 0, 0, Math.PI * 2);
  ctx.ellipse(3.1, 10.1 - swing, 2.2, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shoulders: a rounded torso in the club's shirt, lit from above.
  const shirt = p.gk ? p.gkKit : club.shirt;
  const shirtAlt = p.gk ? p.gkKit : club.shirtAlt;
  const grad = ctx.createLinearGradient(0, -r, 0, r);
  grad.addColorStop(0, shirt);
  grad.addColorStop(0.7, shirt);
  grad.addColorStop(1, shirtAlt);
  ctx.fillStyle = 'rgba(6,12,18,0.45)';
  ctx.beginPath();
  ctx.arc(0.8, 1.2, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();

  // Shorts: the lower slice of the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.3, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = p.gk ? '#141b24' : club.shorts;
  ctx.fillRect(-r, r * 0.44, r * 2, r);
  ctx.restore();

  // The number, small enough to read at 1280 wide.
  ctx.fillStyle = p.gk ? '#0e1720' : club.numberOn;
  ctx.font = '700 8.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), 0, -0.4);

  // Facing: a wedge at the boot side.
  ctx.rotate(p.dir);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.moveTo(r + 4.5, 0);
  ctx.lineTo(r - 0.5, -2.8);
  ctx.lineTo(r - 0.5, 2.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // The shirt you steer wears a chevron and a soft ring.
  if (controlled) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r - 15);
    ctx.lineTo(p.x - 5, p.y - r - 8);
    ctx.lineTo(p.x + 5, p.y - r - 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // A thin fuel bar under anyone running on empty.
  if (p.stamina < 0.55) {
    const w = 19;
    ctx.fillStyle = 'rgba(6,12,18,0.7)';
    ctx.fillRect(p.x - w / 2, p.y + 15, w, 3);
    ctx.fillStyle = p.stamina < 0.25 ? '#e2564a' : '#f4b942';
    ctx.fillRect(p.x - w / 2 + 0.5, p.y + 15.5, (w - 1) * p.stamina, 2);
  }
}
