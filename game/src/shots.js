// shots.js — the four scenes the screenshots come from. A scene is the real match,
// run forward a fixed number of steps from a fixed seed with nobody at the keyboard,
// so `?shot=attack&seed=7` renders the same frame every time. Nothing here draws:
// it only stops the simulation at the moment that best shows the game off.

import { SHOT_SCENARIOS } from './config.js';
import { createMatch, stepMatch } from './match.js';

const DT = 1 / 60;

function advance(state, steps) {
  for (let i = 0; i < steps; i++) {
    stepMatch(state, DT, null);
    if (state.controlled) state.controlled = null;
  }
}

function newMatch(seed, weather) {
  return createMatch({ seed, weather, humanTeam: 0 });
}

/** Run until `test` passes, or `limit` steps go by. Returns the steps taken. */
function runUntil(state, test, limit) {
  for (let i = 0; i < limit; i++) {
    stepMatch(state, DT, null);
    state.controlled = null;
    if (test(state)) return i;
  }
  return limit;
}

function kickoff(seed) {
  const state = newMatch(seed, 'clear');
  advance(state, 108);
  state.commentary = 'Kick-off at Kestrel Park — the Kestrels move it wide.';
  return state;
}

function attack(seed) {
  // The frame we want: the ball in the air in the attacking third, or a man driving
  // into the box. Try a few seeds; the simulation is deterministic, so any hit repeats.
  for (let attempt = 0; attempt < 8; attempt++) {
    const state = newMatch(seed + attempt * 41, 'rain');
    runUntil(
      state,
      (s) => s.phase === 'play' && s.ball.x > 1030 && (s.ball.z > 5 || s.ball.owner),
      4200,
    );
    if (state.phase === 'play' && state.ball.x > 1030) {
      state.commentary = "Rovers' back line is stretched — the ball is worked into the box.";
      return state;
    }
  }
  const state = newMatch(seed, 'rain');
  advance(state, 1400);
  return state;
}

function strike(seed) {
  // A shot on its way to the right-hand goal, with the box crowded: the scene the
  // camera goes in close for.
  for (let attempt = 0; attempt < 12; attempt++) {
    const state = newMatch(seed + attempt * 67, 'rain');
    runUntil(
      state,
      (s) => {
        if (s.phase !== 'play' || s.ball.z < 8 || s.ball.x < 900 || s.ball.x > 1240) return false;
        let near = 0;
        for (const team of s.teams) {
          for (const p of team.players) {
            if (Math.hypot(p.x - s.ball.x, p.y - s.ball.y) < 190) near++;
          }
        }
        return near >= 4;
      },
      5600,
    );
    if (state.phase === 'play' && state.ball.x > 900 && state.ball.z > 8) {
      state.cam = { x: 1318, y: Math.max(300, Math.min(430, state.ball.y)), zoom: 1.9 };
      state.commentary = 'Struck from the edge of the box — and the keeper is going the right way.';
      return state;
    }
  }
  const state = newMatch(seed, 'rain');
  advance(state, 900);
  state.cam = { x: 1318, y: 360, zoom: 1.9 };
  return state;
}

function goal(seed) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const state = newMatch(seed + attempt * 53, 'rain');
    runUntil(state, (s) => s.phase === 'goal', 6000);
    if (state.phase === 'goal') {
      advance(state, 48);
      return state;
    }
  }
  const state = newMatch(seed, 'rain');
  runUntil(state, (s) => s.phase === 'goal', 9000);
  advance(state, 14);
  return state;
}

function fulltime(seed) {
  // Play whole matches and keep the first with a result a crowd would enjoy: a
  // decisive scoreline, a few goals, and both sides having had a go.
  for (let attempt = 0; attempt < 10; attempt++) {
    const state = newMatch(seed + attempt * 37, 'clear');
    runUntil(state, (s) => s.finished, 12000);
    const total = state.stats[0].shots + state.stats[1].shots;
    const goals = state.score[0] + state.score[1];
    if (state.finished && state.score[0] !== state.score[1] && goals >= 2 && goals <= 5 && total >= 12) return state;
  }
  const state = newMatch(seed, 'clear');
  runUntil(state, (s) => s.finished, 12000);
  return state;
}

export function buildShot(name, seed = 7) {
  const spec = SHOT_SCENARIOS[name] ?? SHOT_SCENARIOS.kickoff;
  let state;
  if (name === 'attack') state = attack(seed);
  else if (name === 'strike') state = strike(seed);
  else if (name === 'goal') state = goal(seed);
  else if (name === 'fulltime') state = fulltime(seed);
  else state = kickoff(seed);
  state.shotName = name;
  state.shotLabel = spec.label;
  return state;
}
