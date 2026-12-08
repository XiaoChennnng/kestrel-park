// crowd.js — the ground around the pitch: three tiers of people, the advertising
// boards, the floodlights and the confetti that falls when somebody scores. The
// people are placed from a fixed seed once, so the same match always looks the same.

import { CLUBS, PITCH } from './config.js';
import { makeRng } from './rng.js';

const rng = makeRng(0x51ee7);
const BANDS = [
  { top: 14, bottom: 62, rows: 4 },     // behind the far goal
  { top: 652, bottom: 702, rows: 4 },   // the near end
];

const people = [];
for (const band of BANDS) {
  const rowH = (band.bottom - band.top) / band.rows;
  for (let r = 0; r < band.rows; r++) {
    const per = 92 - r * 4;
    for (let i = 0; i < per; i++) {
      const x = (i + 0.5) * (1280 / per) + rng.jitter(5);
      const y = band.top + rowH * (r + 0.5) + rng.jitter(2);
      const roll = rng.next();
      const color = roll < 0.36 ? CLUBS[0].shirt : roll < 0.66 ? CLUBS[1].shirt : roll < 0.74 ? '#e2564a' : roll < 0.82 ? '#e8eef2' : '#2b3a4d';
      people.push({ x, y, color, phase: rng.range(0, 6.28), size: rng.range(2.0, 3.2), lift: rng.range(0, 1) });
    }
  }
}

const BOARDS = [
  'KESTREL ALE', 'HARBOUR LINE', 'NORTHGATE', 'COPPER CUP', 'VALE MOTORS', 'THE SPORTSMAN',
];

const flags = [
  { x: 120, y: 30 }, { x: 380, y: 24 }, { x: 900, y: 26 }, { x: 1160, y: 33 },
  { x: 210, y: 686 }, { x: 640, y: 690 }, { x: 1060, y: 684 },
];

export function drawStands(ctx, state, t) {
  // The dark bowl behind everything.
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#0a1220');
  sky.addColorStop(0.5, '#0d1727');
  sky.addColorStop(1, '#0a1220');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);

  // Roof shadow over each band.
  for (const band of BANDS) {
    const g = ctx.createLinearGradient(0, band.top - 16, 0, band.bottom + 6);
    g.addColorStop(0, 'rgba(4,8,14,0.9)');
    g.addColorStop(0.35, 'rgba(14,22,34,0.92)');
    g.addColorStop(1, 'rgba(6,10,18,0.98)');
    ctx.fillStyle = g;
    ctx.fillRect(0, band.top - 16, 1280, band.bottom - band.top + 24);
  }

  // The crowd. A goal sends a wave through the rows.
  const celebration = state.phase === 'goal' ? state.phaseTimer : 0;
  for (const p of people) {
    let lift = 0;
    if (celebration > 0) lift = Math.max(0, Math.sin(t * 9 + p.phase)) * 5 * p.lift;
    else lift = Math.sin(t * 1.3 + p.phase) * 0.7;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.72 + p.lift * 0.25;
    ctx.fillRect(p.x - p.size / 2, p.y - lift, p.size, p.size * 1.5);
  }
  ctx.globalAlpha = 1;

  // Flags on poles at the back of each stand.
  for (const f of flags) {
    const wave = Math.sin(t * 2.1 + f.x * 0.01) * 2;
    ctx.strokeStyle = 'rgba(150,170,190,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y + 14);
    ctx.lineTo(f.x, f.y - 6);
    ctx.stroke();
    ctx.fillStyle = f.y < 360 ? CLUBS[0].shirt : CLUBS[1].shirt;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 6);
    ctx.lineTo(f.x + 16 + wave, f.y - 2);
    ctx.lineTo(f.x, f.y + 5);
    ctx.closePath();
    ctx.fill();
  }

  drawBoards(ctx, 60, 1);
  drawBoards(ctx, 704, -1);
  drawFloodlights(ctx, t);
}

function drawBoards(ctx, y, dir) {
  const h = 16;
  ctx.fillStyle = '#0a1119';
  ctx.fillRect(0, y, 1280, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, 1280, h);
  ctx.clip();
  ctx.font = '700 10px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let x = 30;
  let i = 0;
  while (x < 1280) {
    const w = 128;
    const hot = (i + Math.floor(y)) % BOARDS.length;
    ctx.fillStyle = i % 2 === 0 ? '#10202f' : '#12283a';
    ctx.fillRect(x, y, w - 6, h - 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120,200,255,0.55)' : 'rgba(244,178,60,0.6)';
    ctx.fillText(BOARDS[hot], x + (w - 6) / 2, y + h / 2 - 1);
    x += w;
    i++;
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(120,170,210,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, y + (dir > 0 ? h : 0));
  ctx.lineTo(1280, y + (dir > 0 ? h : 0));
  ctx.stroke();
}

function drawFloodlights(ctx, t) {
  const flicker = 0.94 + Math.sin(t * 0.7) * 0.02;
  for (const [x, y] of [[0, 0], [1280, 0], [0, 720], [1280, 720]]) {
    const g = ctx.createRadialGradient(x, y, 20, x, y, 520);
    g.addColorStop(0, `rgba(226,242,255,${0.16 * flicker})`);
    g.addColorStop(0.35, 'rgba(190,220,240,0.05)');
    g.addColorStop(1, 'rgba(190,220,240,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
  }
  // Four banks of lamps on the roof line.
  for (const [x, y] of [[210, 6], [1070, 6], [210, 714], [1070, 714]]) {
    ctx.fillStyle = '#dfeaf2';
    ctx.globalAlpha = 0.75 * flicker;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.beginPath();
        ctx.arc(x + i * 13 - 13, y + j * 6 + 3, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  // Vignette.
  const vig = ctx.createRadialGradient(640, 360, 260, 640, 360, 780);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 720);
}

/** Confetti from a goal, drawn over everything. */
export function drawConfetti(ctx, state) {
  const c = state.celebration;
  if (!c || state.phase !== 'goal') return;
  ctx.save();
  for (const bit of c.confetti) {
    ctx.save();
    ctx.translate(bit.x, bit.y);
    ctx.rotate(bit.rot);
    ctx.fillStyle = bit.c;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-bit.w / 2, -1.8, bit.w, 3.6);
    ctx.restore();
  }
  ctx.restore();
}

export const CROWD_COUNT = people.length;
export const PITCH_BOX = PITCH;
