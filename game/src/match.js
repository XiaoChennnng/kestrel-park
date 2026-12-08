// match.js — the referee, the clock and the ball's ownership. It runs the phases of a
// real fixture: kick-off, open play, throw-ins, goal kicks, free kicks, a goal and its
// celebration, half-time, and full-time, keeping the score, the shots and the possession.

import { CENTRE, COMMENTARY, PITCH, PHYSICS, WEATHER } from './config.js';
import { createBall, goalCheck, kick, outOfPlay, stepBall } from './ball.js';
import { createTeam, refreshHome, resetTeam, stepPlayer } from './players.js';
import { decide, keeperStep, updateShape } from './ai.js';
import { makeRng } from './rng.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function createMatch(opts = {}) {
  const rng = makeRng(opts.seed ?? 7);
  const state = {
    rng,
    t: 0,                       // match minute, decimal
    half: 1,
    phase: 'kickoff',
    phaseTimer: 1.4,
    score: [0, 0],
    stats: [
      { shots: 0, onTarget: 0, passes: 0, tackles: 0, fouls: 0, saves: 0 },
      { shots: 0, onTarget: 0, passes: 0, tackles: 0, fouls: 0, saves: 0 },
    ],
    possessionFrames: [0, 0],
    ball: createBall(),
    teams: [createTeam(0, opts.shapeA ?? '4-2-3-1'), createTeam(1, opts.shapeB ?? '4-2-3-1')],
    events: [],
    commentary: 'Kestrel Park is filling up. A big one under the lights.',
    weather: WEATHER[opts.weather ?? 'clear'],
    weatherName: opts.weather ?? 'clear',
    paused: false,
    humanTeam: opts.humanTeam ?? 0,
    controlled: null,
    referee: { x: CENTRE.x - 90, y: CENTRE.y + 70 },
    celebration: null,
    restart: null,
    shotClock: 0,
    flicker: 0,
    lastScorer: null,
    matchSeconds: 0,
    finished: false,
    statsShown: false,
    goalFlash: 0,
  };
  state.windPx = { x: 0, y: 0 };

  state.addEvent = (text, kind = 'info') => {
    state.commentary = text;
    state.events.unshift({ t: state.t, text, kind });
    if (state.events.length > 12) state.events.pop();
  };
  state.onShot = (shooter) => {
    state.addEvent(`${shooter.role} lets fly for ${state.teams[shooter.team].club.short}!`, 'shot');
    state.shotClock = 2.2;
  };
  state.onPass = () => {
    if (state.rng.chance(0.22)) state.addEvent(state.rng.pick(COMMENTARY.pass), 'pass');
  };

  state.controlled = state.teams[state.humanTeam].players[9];
  resetForKickoff(state, 0);
  return state;
}

function resetForKickoff(state, side) {
  for (const team of state.teams) resetTeam(team);
  const ball = state.ball;
  ball.x = CENTRE.x;
  ball.y = CENTRE.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.owner = null;
  const taker = state.teams[side].players[9];
  taker.x = CENTRE.x - (side === 0 ? 18 : -18);
  taker.y = CENTRE.y;
  ball.owner = taker;
  state.restart = { kind: 'kickoff', side };
  state.phase = 'restart';
  state.phaseTimer = 1.2;
  state.addEvent(COMMENTARY.kickoff[0], 'kickoff');
}

/** The clock in the scoreboard's words: 37', 45+2', 90+3'. */
export function clockLabel(state) {
  const base = state.half === 1 ? 0 : 45;
  const minute = Math.floor(state.t);
  const shown = Math.min(minute, base + 45);
  const over = shown - (base + 45);
  if (over > 0) return `45+${Math.min(over, 5)}'`;
  return `${shown}'`;
}

export function stepMatch(state, dt, control) {
  if (state.paused || state.finished) return;
  const ball = state.ball;
  state.matchSeconds += dt;
  state.flicker += dt;

  const windScale = state.weather.wind;
  state.windPx.x = Math.cos(state.flicker * 0.21) * 26 * windScale;
  state.windPx.y = Math.sin(state.flicker * 0.17) * 14 * windScale;

  if (state.phase === 'full') {
    return;
  }

  // The clock only runs while the ball is in play.
  if (state.phase === 'play') {
    state.t += dt / PHYSICS.minuteSeconds;
    const limit = state.half === 1 ? 45 : 90;
    if (state.t >= limit + (state.half === 1 ? 1.6 : 3.2)) {
      endHalf(state);
      return;
    }
  }

  if (state.phase === 'goal') {
    state.goalFlash += dt;
    state.phaseTimer -= dt;
    stepCelebration(state, dt);
    if (state.phaseTimer <= 0) {
      resetForKickoff(state, 1 - (state.lastScorer ?? 0));
      state.goalFlash = 0;
    }
    return;
  }

  if (state.phase === 'half') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) resetForKickoff(state, 1);
    return;
  }

  if (state.phase === 'restart') {
    state.phaseTimer -= dt;
    stepRestart(state, dt);
    if (state.phaseTimer <= 0) {
      state.phase = 'play';
      state.restart = null;
      state.ball.owner = state.ball.owner ?? nearestIn(state, state.ball, 90);
    }
    return;
  }

  // ---- open play ----
  for (const team of state.teams) refreshHome(team, ball);

  const human = control ? pickControlled(state) : null;
  if (!human) state.controlled = null;

  for (const team of state.teams) {
    updateShape(team, state, dt);
    const gk = team.players[0];
    keeperStep(gk, state, dt);
    for (const p of team.players) {
      let targetX = p.targetX;
      let targetY = p.targetY;
      let sprint = false;
      if (p === human && control) {
        const speed = 190;
        targetX = p.x + control.dx * speed;
        targetY = p.y + control.dy * speed;
        sprint = control.sprint && p.stamina > 0.12;
        if (control.dx !== 0 || control.dy !== 0) p.dir = Math.atan2(control.dy, control.dx);
      } else if (ball.owner === p) {
        // The carrier runs at whoever he decided to beat.
        targetX = ball.owner.targetX;
        targetY = ball.owner.targetY;
      } else if (!ball.owner && Math.hypot(p.x - ball.x, p.y - ball.y) < 40) {
        targetX = ball.x;
        targetY = ball.y;
        sprint = true;
      } else if (p.sprinting) {
        sprint = true;
      }
      p.targetX = targetX;
      p.targetY = targetY;
      stepPlayer(p, dt, sprint);
    }
  }

  // Decisions, a few times a second.
  if (ball.owner) {
    const carrier = ball.owner;
    carrier.decideTimer = (carrier.decideTimer ?? 0) - dt;
    if (carrier.decideTimer <= 0 && carrier !== human) {
      carrier.decideTimer = 0.18;
      decide(carrier, state, 1);
    }
  }

  // The referee keeps his diagonal, a step behind play and out of the way.
  const ref = state.referee;
  const refGoal = { x: 70, y: 90 };
  const wantX = ball.x + (ball.x > CENTRE.x ? -70 : 70) * 0.6;
  const wantY = ball.y + (ball.y > CENTRE.y ? -95 : 95) * 0.7;
  ref.x += (wantX - ref.x) * Math.min(1, dt * 1.9);
  ref.y += (wantY - ref.y) * Math.min(1, dt * 1.9);
  ref.x = Math.max(PITCH.x0 + 24, Math.min(PITCH.x0 + PITCH.w - 24, ref.x));
  ref.y = Math.max(PITCH.y0 + 24, Math.min(PITCH.y0 + PITCH.h - 24, ref.y));
  void refGoal;

  stepBall(ball, dt, state.windPx);
  resolveContacts(state, dt, control);

  if (ball.owner) state.possessionFrames[ball.owner.team] += dt;

  const scorer = goalCheck(ball);
  if (scorer >= 0) {
    scoreGoal(state, scorer);
    return;
  }

  const out = outOfPlay(ball);
  if (out) beginRestart(state, out);

  if (state.shotClock > 0) state.shotClock -= dt;
}

function pickControlled(state) {
  const team = state.teams[state.humanTeam];
  const ball = state.ball;
  if (ball.owner && ball.owner.team === state.humanTeam) {
    state.controlled = ball.owner;
    return ball.owner;
  }
  let best = null;
  let bd = Infinity;
  for (const p of team.players) {
    if (p.gk) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  state.controlled = best ?? state.controlled;
  return state.controlled;
}

function nearestIn(state, at, radius) {
  let best = null;
  let bd = radius;
  for (const team of state.teams) {
    for (const p of team.players) {
      const d = Math.hypot(p.x - at.x, p.y - at.y);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
  }
  return best;
}

/** Picks up loose balls, wins tackles, and lets the goalkeeper smother a shot. */
function resolveContacts(state, dt, control) {
  const ball = state.ball;
  const human = state.controlled;

  // A human kick: hold space to charge, release to strike.
  if (control && human && control.shootHeld) {
    control.charge = Math.min(1, (control.charge ?? 0) + dt * 1.5);
  }
  if (control && human && control.shootReleased) {
    const d = Math.hypot(human.x - ball.x, human.y - ball.y);
    if (d < 34) {
      const aim = control.pointer.inside
        ? control.pointer
        : { x: ball.x + (state.humanTeam === 0 ? 120 : -120), y: ball.y };
      const power = 0.45 + (control.charge ?? 0.5) * 0.9;
      const to = { x: aim.x, y: aim.y };
      ball.owner = null;
      kick(ball, { x: human.x, y: human.y }, to, 420 * power + 150, 0, 0);
      ball.vz = 60 + 90 * power;
      human.lastTouch = state.t;
      state.stats[state.humanTeam].shots++;
      state.onShot(human);
    }
    control.charge = 0;
  }

  if (ball.owner) {
    // Tackling: an opponent close enough gets a roll of the dice, and sometimes a whistle.
    const carrier = ball.owner;
    for (const q of state.teams[1 - carrier.team].players) {
      const d = Math.hypot(q.x - carrier.x, q.y - carrier.y);
      if (d > PHYSICS.tackleR * 8.6) continue;
      if (q.kickCooldown > 0) continue;
      q.kickCooldown = 0.55;
      const edge = (q.stamina + 0.2) / (carrier.stamina + 0.4);
      if (state.rng.chance(0.34 * edge)) {
        state.stats[q.team].tackles++;
        if (state.rng.chance(0.16)) {
          // A foul: the whistle goes, the ball is handed back.
          state.stats[q.team].fouls++;
          state.addEvent(`${q.role} catches his man — free kick.`, 'foul');
          beginRestart(state, { kind: 'free-kick', at: { x: carrier.x, y: carrier.y }, edge: 'none' }, carrier.team);
          return;
        }
        ball.owner = q;
        q.lastTouch = state.t;
        state.addEvent(state.rng.pick(COMMENTARY.tackle), 'tackle');
        return;
      }
    }
    return;
  }

  // Loose ball: the closest shirt within reach takes it.
  if (ball.z > 26) return;
  let best = null;
  let bd = 21;
  for (const team of state.teams) {
    for (const p of team.players) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bd && p.kickCooldown <= 0.1) {
        bd = d;
        best = p;
      }
    }
  }
  if (best) {
    if (best.gk) {
      // The keeper gathers it and looks to start again.
      state.stats[best.team].saves++;
      state.addEvent(state.rng.pick(COMMENTARY.save), 'save');
      ball.owner = best;
      best.lastTouch = state.t;
      best.kickCooldown = 0.9;
      return;
    }
    ball.owner = best;
    best.lastTouch = state.t;
  }
}

function scoreGoal(state, side) {
  state.score[side]++;
  state.lastScorer = side;
  state.stats[side].onTarget++;
  state.phase = 'goal';
  state.phaseTimer = 3.6;
  state.goalFlash = 0.0001;
  state.ball.owner = null;
  state.ball.vx *= 0.2;
  state.ball.vy *= 0.2;
  state.celebration = {
    side,
    at: { x: state.ball.x, y: state.ball.y },
    scorer: state.ball.lastKicker ?? state.teams[side].players[9],
    confetti: Array.from({ length: 46 }, () => ({
      x: state.rng.range(0, 1280),
      y: state.rng.range(-40, 170),
      vy: state.rng.range(90, 260),
      vx: state.rng.range(-40, 40),
      rot: state.rng.range(0, 6.28),
      w: state.rng.range(3.5, 7),
      vr: state.rng.range(-5, 5),
      c: state.rng.pick(['#f2b23c', '#59c3c9', '#ffffff', '#e2564a', '#8fd0ff']),
    })),
  };
  state.addEvent(state.rng.pick(COMMENTARY.goal), 'goal');
}

function stepCelebration(state, dt) {
  const c = state.celebration;
  if (!c) return;
  for (const bit of c.confetti) {
    bit.y += bit.vy * dt;
    bit.x += bit.vx * dt;
    bit.rot += bit.vr * dt;
    if (bit.y > 760) {
      bit.y = -20;
      bit.x = state.rng.range(0, 1280);
    }
  }
  // The scorers run to the corner with their arms out.
  const team = state.teams[c.side];
  for (const p of team.players) {
    if (p.gk) continue;
    const ang = Math.atan2(p.y - CENTRE.y, p.x - CENTRE.x);
    p.targetX = p.x + Math.cos(ang) * 8;
    p.targetY = p.y + Math.sin(ang) * 8;
    stepPlayer(p, dt, true);
  }
}

function beginRestart(state, out, forcedTeam) {
  const ball = state.ball;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
  ball.owner = null;
  state.phase = 'restart';
  state.phaseTimer = 1.0;

  if (out.kind === 'throw') {
    const last = ball.lastKicker;
    const side = forcedTeam ?? (last ? 1 - last.team : (out.at.x > CENTRE.x ? 0 : 1));
    ball.x = clamp(out.at.x, PITCH.x0 + 6, PITCH.x0 + PITCH.w - 6);
    ball.y = out.at.y;
    state.restart = { kind: 'throw', side };
    const taker = nearestOf(state, side, ball);
    taker.x = ball.x;
    taker.y = ball.y + (out.edge === 'top' ? 10 : -10);
    state.restart.taker = taker;
    state.addEvent('Throw-in, ' + state.teams[side].club.short + '.', 'restart');
    return;
  }

  if (out.kind === 'goal-kick') {
    const last = ball.lastKicker;
    const side = forcedTeam ?? (last ? 1 - last.team : (out.at.x < CENTRE.x ? 0 : 1));
    const gk = state.teams[side].players[0];
    ball.x = gk.x + (side === 0 ? 26 : -26);
    ball.y = CENTRE.y + (state.rng.next() - 0.5) * 60;
    ball.owner = gk;
    state.restart = { kind: 'goal-kick', side, taker: gk };
    state.addEvent('Goal kick, ' + state.teams[side].club.short + '.', 'restart');
    return;
  }

  if (out.kind === 'free-kick') {
    const side = forcedTeam ?? 0;
    ball.x = out.at.x;
    ball.y = out.at.y;
    const taker = nearestOf(state, side, ball);
    state.restart = { kind: 'free-kick', side, taker };
    state.addEvent('Free kick to ' + state.teams[side].club.short + '.', 'restart');
    return;
  }
}

function nearestOf(state, side, at) {
  let best = null;
  let bd = Infinity;
  for (const p of state.teams[side].players) {
    if (p.gk) continue;
    const d = Math.hypot(p.x - at.x, p.y - at.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

function stepRestart(state, dt) {
  const ball = state.ball;
  const r = state.restart;
  if (!r) return;
  for (const team of state.teams) {
    updateShape(team, state, dt);
    for (const p of team.players) stepPlayer(p, dt, false);
  }
  if (r.taker) {
    r.taker.x += (ball.x - r.taker.x) * Math.min(1, dt * 6);
    r.taker.y += (ball.y - r.taker.y) * Math.min(1, dt * 6);
    if (!ball.owner && r.kind !== 'throw') ball.owner = r.taker;
  }
  if (r.kind === 'throw' && state.phaseTimer < 0.55 && r.taker) {
    const ang = Math.atan2(CENTRE.y - ball.y, CENTRE.x - ball.x);
    ball.owner = null;
    kick(ball, ball, { x: ball.x + Math.cos(ang) * 120, y: ball.y + Math.sin(ang) * 120 }, 300, 40, 0);
    r.taker.lastTouch = state.t;
  }
  stepBall(ball, dt, state.windPx);
}

function endHalf(state) {
  if (state.half === 1) {
    state.half = 2;
    state.t = 45;
    state.phase = 'half';
    state.phaseTimer = 2.6;
    state.addEvent('Half-time. A breather, and the teams swap ends.', 'half');
    return;
  }
  state.phase = 'full';
  state.finished = true;
  state.t = 90;
  state.addEvent(COMMENTARY.fulltime[0], 'full');
}

export function possessionShare(state) {
  const [a, b] = state.possessionFrames;
  const total = a + b;
  if (total < 1.0) return [50, 50];
  const pa = Math.round((a / total) * 100);
  return [pa, 100 - pa];
}
