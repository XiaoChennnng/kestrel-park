// hud.js — what the broadcast puts on top of the picture: the scoreboard with its
// clock and half, the possession and shots strip, the commentary line, the control
// card, the goal caption and the full-time summary.

import { CLUBS, CLUBS as CLUB_LIST } from './config.js';
import { clockLabel, possessionShare } from './match.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHud(ctx, state, t) {
  drawScoreboard(ctx, state, t);
  drawPossession(ctx, state);
  drawWeather(ctx, state, t);
  drawCommentary(ctx, state);
  drawControls(ctx);
  if (state.phase === 'goal') drawGoalBanner(ctx, state, t);
  if (state.phase === 'half') drawBanner(ctx, 'HALF-TIME', 'The teams head in for a breather');
  if (state.phase === 'full') drawFullTime(ctx, state);
}

function drawScoreboard(ctx, state, t) {
  const w = 520;
  const h = 64;
  const x = 640 - w / 2;
  const y = 6;
  const cx = 640;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(20,31,46,0.97)');
  g.addColorStop(1, 'rgba(9,15,24,0.97)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(150,190,220,0.28)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 10);
  ctx.stroke();

  drawCrest(ctx, x + 9, y + 11, CLUB_LIST[0], 1);
  drawCrest(ctx, x + w - 43, y + 11, CLUB_LIST[1], -1);

  // Club names, tucked up against the score.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eef4f8';
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText(CLUB_LIST[0].name, cx - 62, y + 21);
  ctx.textAlign = 'left';
  ctx.fillText(CLUB_LIST[1].name, cx + 62, y + 21);

  // The score, with room to breathe either side of the colon.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 31px ${FONT}`;
  ctx.fillText(String(state.score[0]), cx - 32, y + 21);
  ctx.fillText(String(state.score[1]), cx + 32, y + 21);
  ctx.fillStyle = 'rgba(220,234,244,0.5)';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(':', cx, y + 19);

  // Second line: the half, the clock, the ground.
  ctx.font = `600 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(175,200,222,0.7)';
  ctx.fillText(state.half === 1 ? '1ST HALF' : '2ND HALF', x + 52, y + 47);
  ctx.textAlign = 'right';
  ctx.fillText('KESTREL PARK', x + w - 52, y + 47);

  // The clock gets a pill of its own so it reads at a glance.
  const cw = 54;
  ctx.fillStyle = state.half === 2 ? 'rgba(242,178,60,0.16)' : 'rgba(143,208,255,0.16)';
  roundRect(ctx, cx - cw / 2, y + 36, cw, 20, 10);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = state.half === 2 ? '#f7c563' : '#a9dcff';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(clockLabel(state), cx, y + 46.5);
}

function drawCrest(ctx, x, y, club, dir) {
  ctx.save();
  const w = 34;
  const h = 38;
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - 10);
  ctx.lineTo(x + w / 2, y + h);
  ctx.lineTo(x, y + h - 10);
  ctx.closePath();
  ctx.fillStyle = club.crest;
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,14,20,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = club.text;
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(club.short[0], x + w / 2, y + h / 2 - 1);
  ctx.restore();
}

function drawPossession(ctx, state) {
  const x = 22;
  const y = 12;
  const w = 232;
  const h = 54;
  ctx.save();
  ctx.fillStyle = 'rgba(10,18,28,0.78)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,180,210,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const [pa, pb] = possessionShare(state);
  ctx.font = `600 10px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(200,220,236,0.6)';
  ctx.fillText('POSSESSION', x + 10, y + 13);
  ctx.textAlign = 'right';
  ctx.fillText(`SHOTS ${state.stats[0].shots}-${state.stats[1].shots}`, x + w - 10, y + 13);

  const barY = y + 24;
  const barW = w - 20;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, x + 10, barY, barW, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = CLUBS[0].shirt;
  roundRect(ctx, x + 10, barY, barW * (pa / 100), 7, 3.5);
  ctx.fill();

  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#eef4f8';
  ctx.textAlign = 'left';
  ctx.fillText(`${pa}%`, x + 10, y + 43);
  ctx.textAlign = 'right';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = 'rgba(200,220,236,0.72)';
  ctx.fillText(`on target ${state.stats[0].onTarget}-${state.stats[1].onTarget}`, x + w - 10, y + 43);
  ctx.restore();
}

function drawWeather(ctx, state, t) {
  const w = 176;
  const h = 30;
  const x = 1280 - w - 22;
  const y = 12;
  ctx.save();
  ctx.fillStyle = 'rgba(10,18,28,0.78)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,180,210,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const wet = state.weather.rain > 0;
  ctx.font = `600 11px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = wet ? '#8fd0ff' : '#f2b23c';
  ctx.fillText(wet ? 'RAIN' : 'CLEAR', x + 10, y + h / 2);
  ctx.fillStyle = 'rgba(200,220,236,0.65)';
  ctx.fillText(wet ? 'slick surface · wind' : 'still night · 8°C', x + 54, y + h / 2);

  // A tiny wind arrow that swings with the gust.
  const ang = Math.sin(t * 0.21) * 0.7;
  ctx.save();
  ctx.translate(x + w - 18, y + h / 2);
  ctx.rotate(ang);
  ctx.strokeStyle = 'rgba(160,210,240,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(7, 0);
  ctx.moveTo(3, -3);
  ctx.lineTo(7, 0);
  ctx.lineTo(3, 3);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawCommentary(ctx, state) {
  const x = 22;
  const y = 664;
  const w = 620;
  const h = 34;
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, 'rgba(10,18,28,0.92)');
  g.addColorStop(1, 'rgba(10,18,28,0.55)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#f2b23c';
  ctx.fillRect(x + 6, y + 8, 3, h - 16);
  ctx.font = `600 13px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef4f8';
  ctx.fillText(state.commentary, x + 18, y + h / 2);
  ctx.restore();

}

function drawControls(ctx) {
  const w = 212;
  const h = 84;
  const x = 1280 - w - 22;
  const y = 620;
  ctx.save();
  ctx.fillStyle = 'rgba(10,18,28,0.72)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,180,210,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = `600 10px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const rows = [
    ['MOVE', 'WASD / arrows'],
    ['SPRINT', 'Shift'],
    ['SHOOT', 'hold mouse'],
    ['PRESS', 'E'],
  ];
  rows.forEach(([k, v], i) => {
    const by = y + 16 + i * 18;
    ctx.fillStyle = 'rgba(244,178,60,0.95)';
    ctx.fillText(k, x + 12, by);
    ctx.fillStyle = 'rgba(214,230,244,0.85)';
    ctx.fillText(v, x + 72, by);
  });
  ctx.restore();
}

function drawGoalBanner(ctx, state, t) {
  const c = state.celebration;
  const club = CLUBS[state.lastScorer ?? 0];
  const k = Math.min(1, state.goalFlash * 3);
  const w = 560;
  const h = 104;
  const x = 640 - w / 2;
  const y = 118;

  ctx.save();
  ctx.globalAlpha = k;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, 'rgba(10,16,24,0.94)');
  g.addColorStop(1, 'rgba(10,16,24,0.82)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = club.shirt;
  roundRect(ctx, x, y, 8, h, 4);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillStyle = club.shirt;
  ctx.fillText('GOAL!', x + 28, y + 44);

  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${club.name}  ${state.score[0]} – ${state.score[1]}`, x + 200, y + 40);

  if (c) {
    const scorer = c.scorer;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = 'rgba(226,240,250,0.75)';
    ctx.fillText(`${scorer.role} · #${scorer.num} · ${Math.floor(state.t)}' — Kestrel Park is on its feet`, x + 200, y + 70);
  }
  ctx.restore();
}

function drawBanner(ctx, title, sub) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,14,22,0.55)';
  ctx.fillRect(0, 300, 1280, 96);
  ctx.font = `700 42px ${FONT}`;
  ctx.fillStyle = '#eef4f8';
  ctx.fillText(title, 640, 332);
  ctx.font = `600 14px ${FONT}`;
  ctx.fillStyle = 'rgba(220,235,245,0.75)';
  ctx.fillText(sub, 640, 370);
  ctx.restore();
}

function drawFullTime(ctx, state) {
  const w = 640;
  const h = 330;
  const x = 640 - w / 2;
  const y = 176;
  const winner = state.score[0] === state.score[1] ? null : (state.score[0] > state.score[1] ? 0 : 1);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, 'rgba(13,21,32,0.98)');
  bg.addColorStop(1, 'rgba(7,12,19,0.98)');
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(150,190,220,0.30)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 14);
  ctx.stroke();

  // A stripe in the winner's colour along the top edge.
  const accent = winner === null ? 'rgba(200,220,236,0.5)' : CLUBS[winner].shirt;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, w, 5);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = 'rgba(190,214,232,0.8)';
  ctx.fillText('FULL TIME · KESTREL PARK', 640, y + 32);

  ctx.font = `700 62px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(String(state.score[0]), 604, y + 100);
  ctx.textAlign = 'left';
  ctx.fillText(String(state.score[1]), 676, y + 100);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(220,232,240,0.55)';
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText('–', 640, y + 96);

  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = CLUBS[0].shirt;
  ctx.fillText(CLUBS[0].name, 604, y + 142);
  ctx.textAlign = 'left';
  ctx.fillStyle = CLUBS[1].shirt;
  ctx.fillText(CLUBS[1].name, 676, y + 142);

  // A hairline under the scoreline.
  ctx.strokeStyle = 'rgba(150,190,220,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 60, y + 162);
  ctx.lineTo(x + w - 60, y + 162);
  ctx.stroke();

  const rows = [
    ['Possession', `${possessionShare(state)[0]}%`, `${possessionShare(state)[1]}%`],
    ['Shots', state.stats[0].shots, state.stats[1].shots],
    ['On target', state.stats[0].onTarget, state.stats[1].onTarget],
    ['Passes', state.stats[0].passes, state.stats[1].passes],
    ['Tackles', state.stats[0].tackles, state.stats[1].tackles],
  ];
  rows.forEach((row, i) => {
    const ry = y + 184 + i * 27;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = row[1] === row[2] ? 'rgba(226,238,248,0.95)' : (winner === 0 ? CLUBS[0].shirt : '#eef4f8');
    ctx.fillText(String(row[1]), x + 210, ry);
    ctx.textAlign = 'center';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = 'rgba(170,196,216,0.8)';
    ctx.fillText(row[0], 640, ry);
    ctx.textAlign = 'left';
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = row[1] === row[2] ? 'rgba(226,238,248,0.95)' : (winner === 1 ? CLUBS[1].shirt : '#eef4f8');
    ctx.fillText(String(row[2]), x + w - 210, ry);
  });
  ctx.restore();
}
