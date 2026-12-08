# Kestrel Park — a matchday in the Copper Cup

An eleven-a-side football game for **make.fun's "Make the best soccer game"** bounty: two
invented clubs, a rain-slick pitch, twenty-two players and a referee, played in desktop
Chrome from plain static files with no build step and no network request.

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/XiaoChennnng/kestrel-park/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/XiaoChennnng/kestrel-park/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

## Play it

```bash
node serve.ts            # serves game/ on http://localhost:8080
```

Open <http://localhost:8080> in a desktop browser. Nothing to install, nothing to build.

| Control | What it does |
|---|---|
| `WASD` / arrow keys | move the shirt you are steering |
| `Shift` | sprint — it burns stamina, and a spent player is slower and loses tackles |
| hold the left mouse button | charge a shot, release to strike; the harder you hit it, the higher it climbs |
| `E` | press and tackle |
| `R` | play again after the final whistle |

You always steer the Kestrel nearest the ball, or whoever has it. Your team-mates keep their
shape, offer width and make runs on their own, so the game is about finding the pass rather than
chasing the ball. The match is two halves of 45 minutes at twelve match seconds a second, with
half-time, stoppage time, a full-time card, and a scoreboard that keeps shots and possession.

## What is in the box

```
game/
  index.html          the page: a canvas, and the module that starts it
  src/config.js       canvas, pitch geometry in metres, the two clubs, physics, palette
  src/rng.js          one seeded generator, so a scene replays identically
  src/input.js        keyboard and mouse, turned into one control object
  src/pitch.js        turf, mown stripes, markings, goals and nets, the ball, the rain
  src/crowd.js        four banks of people, advertising boards, floodlights, confetti
  src/ball.js         roll, lift, dip, bounce, curl and wind; goals and balls out of play
  src/players.js      formation slots, legs, stamina, and the shirt you steer
  src/ai.js           shape, pressing, the pass the man on the ball picks, the keeper
  src/match.js        the referee's match: phases, clock, restarts, fouls, score, stats
  src/hud.js          scoreboard, possession, commentary, controls, goal and full-time cards
  src/shots.js        the four scenes the screenshots are taken from
  src/main.js         the frame loop and the draw order
screenshots/          four real renders of the game: a goal, a strike, an attack, full time
main.ts               copies game/ and screenshots/ to the output and writes dossier.json
serve.ts              a static server for game/, for playing it locally
```

Two clubs that do not exist play here: **Kestrel United** in amber and black, **Ashford Rovers**
in teal and white. The badges, the advertising boards and the ground are invented for this game.

## Screenshot scenes

`game/index.html?shot=<scene>&seed=<n>` renders one fixed scene and holds it, which is how the
screenshots in `screenshots/` were taken, at 1280×720 in headless Chrome:

| Scene | What it shows |
|---|---|
| `kickoff` | the teams in shape at the kick-off |
| `attack` | the ball worked into the final third on a wet night |
| `strike` | a shot on its way, from a camera in close on the goalmouth |
| `goal` | a goal, the celebration and the confetti |
| `fulltime` | the full-time card with the match statistics |

The four in `screenshots/` are `goal` (the cover), `strike`, `attack` and `fulltime`.

## Licence

MIT. See `LICENSE`.
