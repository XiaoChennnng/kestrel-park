// main.js — the frame loop and the draw order: the ground, the pitch, the two teams,
// the ball, the weather and the broadcast furniture on top. It also reads the URL:
// ?shot=<scene>&seed=<n> renders one fixed scene and holds it, which is how the
// screenshots are taken; without it the match plays live in desktop Chrome.

import { CANVAS, CLUBS, PITCH } from './config.js';
import { createMatch, stepMatch } from './match.js';
import { createInput } from './input.js';
import { drawStands, drawConfetti } from './crowd.js';
import { drawBall, drawGoals, drawMarkings, drawRain, drawTurf } from './pitch.js';
import { drawPlayer } from './players.js';
import { drawHud } from './hud.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.getElementById('status');

function fit() {
  // Assigning width/height clears the canvas, so only touch them when they differ:
  // a window resize after the first frame must not wipe the picture.
  if (canvas.width !== CANVAS.w) canvas.width = CANVAS.w;
  if (canvas.height !== CANVAS.h) canvas.height = CANVAS.h;
}

fit();
window.addEventListener('resize', fit);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const control = createInput(canvas);
let state;
let clock = 0;

if (shotName) {
  state = buildShot(shotName, seed);
  control.poll = () => control;
  control.endFrame = () => {};
} else {
  state = createMatch({ seed, weather: 'rain', humanTeam: 0 });
  clock = 0;
}

// The man in black: a plain dark disc with a white collar, so he reads apart from both clubs.
function drawReferee(ctx, r) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,10,8,0.35)';
  ctx.beginPath();
  ctx.ellipse(r.x + 3, r.y + 8, 9.4, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1f27';
  ctx.beginPath();
  ctx.ellipse(r.x - 3.1, r.y + 8.4, 2.4, 3.8, 0, 0, Math.PI * 2);
  ctx.ellipse(r.x + 3.1, r.y + 8.4, 2.4, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(0, r.y - 8, 0, r.y + 8);
  g.addColorStop(0, '#2b3644');
  g.addColorStop(1, '#161c24');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(r.x, r.y, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = '#f2f6f8';
  ctx.beginPath();
  ctx.arc(r.x, r.y - 2.4, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function render(state, t) {
  const cam = state.cam ?? { x: 640, y: 360, zoom: 1 };
  ctx.save();
  ctx.fillStyle = '#05090f';
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
  if (cam.zoom !== 1) {
    // A closer camera, for the scenes that want one: everything but the broadcast
    // furniture is drawn through this transform.
    ctx.translate(cam.x, cam.y);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
  }
  drawStands(ctx, state, t);
  drawTurf(ctx, state.weather.rain);
  drawMarkings(ctx);
  drawGoals(ctx, CLUBS[0], CLUBS[1]);

  // Players, back row first, so a striker overlaps a defender the way he should.
  const all = [];
  for (const team of state.teams) for (const p of team.players) all.push(p);
  all.sort((a, b) => a.y - b.y);
  for (const p of all) {
    drawPlayer(ctx, p, { controlled: p === state.controlled, club: state.teams[p.team].club });
  }

  drawReferee(ctx, state.referee);
  drawBall(ctx, state.ball);
  drawRain(ctx, state.weather.rain, t, state.weather.wind);
  drawConfetti(ctx, state);
  ctx.restore();
  drawHud(ctx, state, t);

  ctx.save();

  // The frame: a hairline so the picture reads as a broadcast still.
  ctx.strokeStyle = 'rgba(120,160,190,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, CANVAS.w - 2, CANVAS.h - 2);
  ctx.restore();
}

if (shotName) {
  // One pass, then hold the frame. Deterministic: no clock, no input.
  render(state, 0.6);
  status.textContent = `${state.shotLabel ?? 'Scene'} — ${CLUBS[0].name} v ${CLUBS[1].name}`;
  window.addEventListener('resize', () => render(state, 0.6));
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    acc += dt;
    control.poll();
    let guard = 0;
    while (acc >= STEP && guard++ < 6) {
      stepMatch(state, STEP, control);
      control.endFrame();
      acc -= STEP;
    }
    render(state, clock);
    status.textContent = `${CLUBS[0].name} ${state.score[0]} – ${state.score[1]} ${CLUBS[1].name}, ${Math.floor(state.t)} minutes`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

void PITCH;
