// ai.js — the other twenty-one heads. A team in possession keeps its shape, offers
// width and makes runs; the man on the ball weighs a shot, a pass and a carry; a team
// without it sends the nearest two to press and drops the rest between ball and goal.
// The played side is run by the keyboard, but its team-mates still think for themselves.

import { CENTRE, PITCH, PHYSICS } from './config.js';
import { kick } from './ball.js';

const GOAL_X = [PITCH.x0 + PITCH.w, PITCH.x0];
const GOAL_Y = CENTRE.y;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function goalOf(team) {
  return { x: GOAL_X[team.side], y: GOAL_Y };
}

function ownGoalOf(team) {
  return { x: GOAL_X[1 - team.side], y: GOAL_Y };
}

/** Everyone not on the ball: where they want to be this instant. */
export function updateShape(team, state, dt) {
  const ball = state.ball;
  const iHaveIt = ball.owner && ball.owner.team === team.side;
  const theyHaveIt = ball.owner && ball.owner.team !== team.side;
  const goal = goalOf(team);
  const forward = team.side === 0 ? 1 : -1;

  const chasers = [];
  if (!ball.owner) {
    const sorted = [...team.players].filter((p) => !p.gk).sort((a, b) => dist(a, ball) - dist(b, ball));
    chasers.push(sorted[0], sorted[1]);
  } else if (theyHaveIt) {
    const sorted = [...team.players].filter((p) => !p.gk).sort((a, b) => dist(a, ball) - dist(b, ball));
    chasers.push(sorted[0], sorted[1]);
  }

  for (const p of team.players) {
    if (p === ball.owner) continue;
    if (p.gk) {
      p.targetX = p.homeX;
      p.targetY = p.homeY;
      continue;
    }

    if (iHaveIt) {
      // Attacking: hold the slot, push on, and offer a run into the channel.
      p.runTimer -= dt;
      const ahead = (p.homeX - CENTRE.x) * forward;
      const inFront = (p.x - ball.x) * forward;
      let tx = p.homeX + forward * 26;
      let ty = p.homeY;
      if (p.role === 'ST' && inFront > -20) {
        tx = Math.min(Math.max(p.homeX + forward * 70, PITCH.x0 + 40), PITCH.x0 + PITCH.w - 40);
        ty = p.homeY + Math.sin(state.t * 0.9 + p.idx) * 26;
      }
      if (p.runTimer <= 0 && p.role !== 'CB' && p.role !== 'GK') {
        p.runTimer = 0.9 + (p.idx % 5) * 0.22;
        p.charge = (p.idx % 3) - 1;
      }
      if ((p.charge ?? 0) !== 0) ty += p.charge * 34;
      p.targetX = tx;
      p.targetY = ty;
      continue;
    }

    if (chasers.includes(p)) {
      // Pressing: take the man on the ball, aiming a touch goal-side of him.
      const goalSide = ownGoalOf(team);
      const ang = Math.atan2(goalSide.y - ball.y, goalSide.x - ball.x);
      p.targetX = ball.x + Math.cos(ang) * 9;
      p.targetY = ball.y + Math.sin(ang) * 9;
      continue;
    }

    if (theyHaveIt) {
      // Hold the line between ball and own goal, marking the nearest shirt.
      const own = ownGoalOf(team);
      const t = 0.34;
      p.targetX = p.homeX + (ball.x - p.homeX) * t * 0.5;
      p.targetY = p.homeY + (ball.y - p.homeY) * t * 0.5;
      const nearest = nearestOpponent(p, state, team.side);
      if (nearest && dist(p, nearest) < 46) {
        const ang = Math.atan2(own.y - nearest.y, own.x - nearest.x);
        p.targetX = nearest.x + Math.cos(ang) * 12;
        p.targetY = nearest.y + Math.sin(ang) * 12;
      }
      continue;
    }

    // Loose ball: the rest squeeze toward it slowly.
    p.targetX = p.homeX + (ball.x - p.homeX) * 0.22;
    p.targetY = p.homeY + (ball.y - p.homeY) * 0.22;
  }
}

function nearestOpponent(p, state, side) {
  const other = state.teams[1 - side];
  let best = null;
  let bd = Infinity;
  for (const q of other.players) {
    const d = dist(p, q);
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}

/** The man with the ball decides. Called a few times a second, not every frame. */
export function decide(carrier, state, skill = 1) {
  const team = state.teams[carrier.team];
  const ball = state.ball;
  const goal = goalOf(team);
  const dGoal = Math.hypot(goal.x - carrier.x, goal.y - carrier.y);
  const rng = state.rng;

  if (carrier.kickCooldown > 0) return;

  // Shoot when the angle and the range are kind.
  const shootRange = 330 + skill * 80;
  const angleOk = Math.abs(carrier.y - goal.y) < 175;
  if (dGoal < shootRange && angleOk && (carrier.role !== 'CB' || dGoal < 210)) {
    const aimY = goal.y + rng.jitter(46);
    takeShot(carrier, state, { x: goal.x + (team.side === 0 ? -6 : 6), y: aimY });
    return;
  }

  // Otherwise look for a better-placed shirt.
  const pass = bestPass(carrier, state, skill);
  const pressure = pressureOn(carrier, state);
  if (pass && (pass.score > 0.55 || pressure > 0.8)) {
    givePass(carrier, state, pass.to);
    return;
  }

  // Carry it: push toward goal, drifting away from the nearest defender.
  const nearest = nearestOpponent(carrier, state, carrier.team);
  let ang = Math.atan2(goal.y - carrier.y, goal.x - carrier.x);
  if (nearest && dist(carrier, nearest) < 55) {
    const away = Math.atan2(carrier.y - nearest.y, carrier.x - nearest.x);
    ang = ang * 0.62 + away * 0.38;
    if (rng.chance(0.02)) {
      // A shimmy: the crowd likes a shimmy.
      ang += rng.jitter(0.9);
    }
  }
  const lead = 46 + rng.range(0, 26);
  ball.owner = null;
  kick(ball, carrier, { x: carrier.x + Math.cos(ang) * lead, y: carrier.y + Math.sin(ang) * lead }, 250 + rng.range(0, 60), 0, 0);
  carrier.lastTouch = state.t;
}

function pressureOn(p, state) {
  let closest = Infinity;
  for (const q of state.teams[1 - p.team].players) {
    if (q.gk) continue;
    closest = Math.min(closest, dist(p, q));
  }
  return closest < 24 ? 1 : closest < 46 ? 0.5 : 0;
}

function bestPass(carrier, state, skill) {
  const team = state.teams[carrier.team];
  const goal = goalOf(team);
  const forward = carrier.team === 0 ? 1 : -1;
  let best = null;
  for (const mate of team.players) {
    if (mate === carrier || mate.gk) continue;
    const d = dist(carrier, mate);
    if (d < 40 || d > 420) continue;
    const gain = (mate.x - carrier.x) * forward;
    const mateGoal = Math.hypot(goal.x - mate.x, goal.y - mate.y);
    const carrierGoal = Math.hypot(goal.x - carrier.x, goal.y - carrier.y);
    const space = minOpponentDistance(mate, state);
    let score = gain / 620 + (carrierGoal - mateGoal) / 520 + Math.min(space, 90) / 260;
    // A lane check: nobody standing on the straight line.
    if (laneBlocked(carrier, mate, state)) score -= 0.85;
    score += state.rng.jitter(0.12) * (1.4 - skill);
    if (!best || score > best.score) best = { to: mate, score };
  }
  return best;
}

function minOpponentDistance(p, state) {
  let m = Infinity;
  for (const q of state.teams[1 - p.team].players) m = Math.min(m, dist(p, q));
  return m;
}

function laneBlocked(from, to, state) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  for (const q of state.teams[1 - from.team].players) {
    const t = ((q.x - from.x) * dx + (q.y - from.y) * dy) / (len * len);
    if (t < 0.1 || t > 0.95) continue;
    const px = from.x + dx * t;
    const py = from.y + dy * t;
    if (Math.hypot(q.x - px, q.y - py) < 16) return true;
  }
  return false;
}

function givePass(carrier, state, mate) {
  const ball = state.ball;
  // Lead the pass slightly, the way a good midfielder does.
  const lead = 0.16;
  const aim = { x: mate.x + mate.vx * lead, y: mate.y + mate.vy * lead };
  const d = Math.hypot(aim.x - carrier.x, aim.y - carrier.y);
  const speed = Math.min(540, 150 + d * 0.95);
  ball.owner = null;
  kick(ball, carrier, aim, speed, d > 220 ? 26 : 6, state.rng.jitter(24));
  carrier.kickCooldown = 0.35;
  carrier.lastTouch = state.t;
  state.stats[carrier.team].passes++;
  state.onPass?.(carrier, mate);
}

function takeShot(carrier, state, aim) {
  const ball = state.ball;
  const d = Math.hypot(aim.x - carrier.x, aim.y - carrier.y);
  ball.owner = null;
  kick(ball, carrier, aim, 720 + Math.min(190, d * 0.5), 0, state.rng.jitter(40));
  ball.vz = 96 + state.rng.range(0, 78);
  carrier.kickCooldown = 0.7;
  carrier.lastTouch = state.t;
  state.stats[carrier.team].shots++;
  state.onShot?.(carrier);
}

/** The keeper: come for it when it is close, else hold the line and mirror the ball. */
export function keeperStep(gk, state, dt) {
  const ball = state.ball;
  const own = ownGoalOf(state.teams[gk.team]);
  const goalHalf = 32;
  const inBox = Math.abs(ball.x - own.x) < 190 && Math.abs(ball.y - own.y) < 130;
  const incoming = Math.abs(ball.vx) > 120 && Math.sign(own.x - ball.x) === Math.sign(ball.vx);

  if (incoming && ball.owner == null) {
    // Read where it will cross the line and get there.
    const t = Math.abs((own.x - ball.x) / (ball.vx || 1));
    const guessY = ball.y + ball.vy * t;
    gk.targetX = own.x + (gk.team === 0 ? 16 : -16);
    gk.targetY = Math.max(PITCH.y0 + 8, Math.min(PITCH.y0 + PITCH.h - 8, guessY));
    return;
  }
  if (inBox && ball.owner == null) {
    gk.targetX = ball.x + (gk.team === 0 ? -6 : 6);
    gk.targetY = ball.y;
    return;
  }
  gk.targetX = gk.homeX;
  gk.targetY = Math.max(PITCH.y0 + 40, Math.min(PITCH.y0 + PITCH.h - 40, own.y + (ball.y - own.y) * 0.18));
}
