// ball.js — the ball is its own little simulation: it rolls, it is lifted off the deck
// by a shot, it dips under gravity, it bounces, and it leans in the wind. Its height
// is carried separately from its position so the renderer can give it a shadow that
// separates from it in flight.

import { CENTRE, PITCH } from './config.js';

export const BALL_R = 7;

export function createBall() {
  return {
    x: CENTRE.x,
    y: CENTRE.y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,       // sideways curl, pixels/second squared
    owner: null,   // the player carrying it, if any
    lastKicker: null,
    trail: [],
  };
}

export function kick(ball, from, target, speed, lift, curl = 0) {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.spin = curl;
  ball.owner = null;
  ball.trail.length = 0;
}

export function stepBall(ball, dt, wind) {
  if (ball.owner) {
    // Carried: the ball sits just ahead of the carrier's boot.
    const p = ball.owner;
    ball.x = p.x + Math.cos(p.dir) * 13;
    ball.y = p.y + Math.sin(p.dir) * 13;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.trail.length = 0;
    return;
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  if (ball.z > 0.5) {
    ball.vz -= 620 * dt;                     // gravity, in pixels/second^2
  } else {
    ball.z = 0;
    if (ball.vz < 0) ball.vz = 0;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // Curl: the ball bends where it is heading, a little less in the air.
  if (ball.spin !== 0) {
    const perpX = -ball.vy;
    const perpY = ball.vx;
    const n = Math.hypot(perpX, perpY) || 1;
    const bend = ball.spin * dt * (ball.z > 0.5 ? 1 : 0.35);
    ball.vx += (perpX / n) * bend;
    ball.vy += (perpY / n) * bend;
    ball.spin *= 1 - 0.9 * dt;
  }

  // The wind, only while the ball is up.
  if (ball.z > 0.5) {
    ball.vx += wind.x * dt;
    ball.vy += wind.y * dt;
  }

  const drag = ball.z > 0.5 ? 0.42 : 2.1;    // air resistance vs rolling resistance
  const f = Math.max(0, 1 - drag * dt);
  ball.vx *= f;
  ball.vy *= f;

  // Bounce, losing height each time it meets the turf.
  if (ball.z <= 0 && ball.vz < 0) {
    if (Math.abs(ball.vz) > 40) {
      ball.vz = -ball.vz * 0.55;
      ball.z = 0.2;
    } else {
      ball.vz = 0;
      ball.z = 0;
    }
  }

  if (speed > 260) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z, life: 1 });
    if (ball.trail.length > 14) ball.trail.shift();
  }
  for (const p of ball.trail) p.life -= dt * 2.4;
  while (ball.trail.length > 0 && ball.trail[0].life <= 0) ball.trail.shift();

  if (Math.abs(ball.vx) < 3) ball.vx = 0;
  if (Math.abs(ball.vy) < 3) ball.vy = 0;
}

/** Is the ball past a goal line, inside the frame? Returns the scoring side or -1. */
export function goalCheck(ball) {
  const goalHalf = (7.32 * (PITCH.w / 105)) / 2;
  const inMouth = Math.abs(ball.y - CENTRE.y) < goalHalf;
  if (!inMouth || ball.z > 44) return -1;
  if (ball.x < PITCH.x0 + 2) return 1;      // in the left net: team 1 scores
  if (ball.x > PITCH.x0 + PITCH.w - 2) return 0;
  return -1;
}

/** Where the ball left play, if it did: {kind, edge, at} or null. The restart's team is
 *  decided by the caller from who touched it last, as a referee would. */
export function outOfPlay(ball) {
  const top = PITCH.y0;
  const bottom = PITCH.y0 + PITCH.h;
  const left = PITCH.x0;
  const right = PITCH.x0 + PITCH.w;
  const goalHalf = (7.32 * (PITCH.w / 105)) / 2;
  if (ball.x < left || ball.x > right) {
    if (Math.abs(ball.y - CENTRE.y) < goalHalf) return null;  // handled by goalCheck
    return { kind: 'goal-kick', edge: 'end', at: { x: ball.x < left ? left : right, y: ball.y } };
  }
  if (ball.y < top || ball.y > bottom) {
    return { kind: 'throw', edge: ball.y < top ? 'top' : 'bottom', at: { x: ball.x, y: ball.y < top ? top : bottom } };
  }
  return null;
}
