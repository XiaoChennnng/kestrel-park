// config.js — every fixed number the match runs on: the canvas, the pitch geometry,
// the two clubs and their shapes, the ball and player physics, and the palette.
// Everything is in canvas pixels; the pitch markings are derived from metres so the
// lines keep real proportions whatever the canvas size.

export const CANVAS = { w: 1280, h: 720 };

// The pitch rectangle, in pixels. 105 x 68 metres squeezed into it: the length scale
// and the width scale differ on purpose, the way a broadcast top-down view stretches
// the field so the whole match fits one screen.
export const PITCH = { x0: 30, y0: 78, w: 1220, h: 556 };
export const PITCH_SX = PITCH.w / 105;
export const PITCH_SY = PITCH.h / 68;

export const mx = (m) => PITCH.x0 + m * PITCH_SX;   // metres from the left goal line to x
export const my = (m) => PITCH.y0 + m * PITCH_SY;   // metres from the top touchline to y

export const CENTRE = { x: PITCH.x0 + PITCH.w / 2, y: PITCH.y0 + PITCH.h / 2 };

// Markings, in metres (FIFA's own numbers), drawn through mx()/my().
export const MARK = {
  goalWidth: 7.32,
  goalDepth: 1.6,
  postR: 0.12,
  boxDepth: 16.5,
  boxWidth: 40.32,
  sixDepth: 5.5,
  sixWidth: 18.32,
  spot: 11,
  circle: 9.15,
  cornerR: 1,
};

export const PHYSICS = {
  ballR: 0.11,
  ballFriction: 0.86,      // per second, applied as v *= friction^dt
  ballBounce: 0.62,
  gravity: 9.8,
  maxPlayerSpeed: 6.6,     // metres/second
  sprintFactor: 1.42,
  playerAccel: 14,
  turnDrag: 0.82,
  controlR: 0.9,           // how close a player must be to take the ball
  tackleR: 1.5,
  pressR: 4.2,
  staminaDrain: 0.055,     // per second while sprinting
  staminaRegen: 0.02,
  passSpeed: 18,
  shotSpeed: 30,
  halfMinutes: 45,
  minuteSeconds: 1.15,     // real seconds per match minute at normal speed
};

export const m2px = (m) => m * PITCH_SX;
export const speedPx = (ms) => ms * PITCH_SX;   // metres/second to x-pixels/second

export const COLORS = {
  bg: '#0b111c',
  bgTop: '#111a2a',
  turfDark: '#1f6b3a',
  turfLight: '#246f3f',
  turfFar: '#1a5c32',
  line: 'rgba(238,246,240,0.92)',
  lineSoft: 'rgba(238,246,240,0.55)',
  chalk: '#e9f3ec',
  ink: '#0b111c',
  amber: '#f4b942',
  red: '#e2564a',
  teal: '#3fc1c9',
  net: 'rgba(235,245,240,0.30)',
  stand: '#101826',
  standLit: '#182234',
};

// Two invented clubs, invented colours, invented badges. No real side is named or copied.
export const CLUBS = [
  {
    id: 0,
    name: 'KESTREL UNITED',
    short: 'KESTREL',
    nick: 'the Kestrels',
    crest: '#f2b23c',
    shirt: '#f2b23c',
    shirtAlt: '#d99a22',
    shorts: '#1c2331',
    socks: '#f2b23c',
    trim: '#1c2331',
    text: '#171c26',
    numberOn: '#171c26',
    net: '#f7d9a0',
    attackDir: 1,
  },
  {
    id: 1,
    name: 'ASHFORD ROVERS',
    short: 'ASHFORD',
    nick: 'the Rovers',
    crest: '#59c3c9',
    shirt: '#59c3c9',
    shirtAlt: '#3fa8ae',
    shorts: '#f1f4f6',
    socks: '#59c3c9',
    trim: '#f1f4f6',
    text: '#f1f4f6',
    numberOn: '#0f2b2e',
    net: '#b8eef0',
    attackDir: -1,
  },
];

// Normalised shapes: [length 0..1 from own goal, width 0..1 across]. Team 0 attacks right.
export const SHAPES = {
  '4-4-2': [
    [0.035, 0.50, 'GK'],
    [0.215, 0.14, 'RB'],
    [0.175, 0.38, 'CB'],
    [0.175, 0.62, 'CB'],
    [0.215, 0.86, 'LB'],
    [0.455, 0.13, 'RM'],
    [0.395, 0.38, 'CM'],
    [0.395, 0.62, 'CM'],
    [0.455, 0.87, 'LM'],
    [0.665, 0.40, 'ST'],
    [0.665, 0.61, 'ST'],
  ],
  '4-2-3-1': [
    [0.035, 0.50, 'GK'],
    [0.215, 0.14, 'RB'],
    [0.170, 0.38, 'CB'],
    [0.170, 0.62, 'CB'],
    [0.215, 0.86, 'LB'],
    [0.360, 0.38, 'DM'],
    [0.360, 0.62, 'DM'],
    [0.545, 0.18, 'AM'],
    [0.545, 0.50, 'AM'],
    [0.545, 0.82, 'AM'],
    [0.700, 0.50, 'ST'],
  ],
  '4-3-3': [
    [0.035, 0.50, 'GK'],
    [0.215, 0.13, 'RB'],
    [0.170, 0.37, 'CB'],
    [0.170, 0.63, 'CB'],
    [0.215, 0.87, 'LB'],
    [0.395, 0.30, 'CM'],
    [0.340, 0.50, 'DM'],
    [0.395, 0.70, 'CM'],
    [0.615, 0.16, 'RW'],
    [0.690, 0.50, 'ST'],
    [0.615, 0.84, 'LW'],
  ],
};

// The four scenarios the screenshots are taken from. `?shot=<name>&seed=<n>`.
export const SHOT_SCENARIOS = {
  kickoff: { label: 'KICK-OFF', steps: 96, weather: 'clear' },
  attack: { label: 'ATTACK', steps: 900, weather: 'rain' },
  goal: { label: 'GOAL', steps: 620, weather: 'rain' },
  strike: { label: 'STRIKE', steps: 900, weather: 'rain' },
  fulltime: { label: 'FULL-TIME', steps: 1180, weather: 'clear' },
};

export const WEATHER = {
  clear: { rain: 0, wind: 0.35, tint: 'rgba(10,20,34,0.00)', fog: 0.0 },
  rain: { rain: 1, wind: 1.15, tint: 'rgba(12,24,44,0.16)', fog: 0.10 },
};

export const COMMENTARY = {
  kickoff: [
    'We are under way at Kestrel Park.',
    'Bright start — the Kestrels knock it about.',
  ],
  pass: [
    'Neat ball into midfield.',
    'Switched play, lovely weight on it.',
    'One-two, and Rovers are stretched.',
  ],
  tackle: [
    'Strong challenge in the middle!',
    'Won it back, no foul given.',
  ],
  shot: [
    'Effort from distance!',
    'Struck it — and it is just wide.',
  ],
  save: [
    'Superb save from the keeper!',
    'Fingertips! Denied.',
  ],
  goal: [
    'GOAL! Kestrel Park erupts!',
    'GOAL! Right into the roof of the net!',
    'GOAL! The keeper had no chance.',
  ],
  fulltime: [
    'That is the full-time whistle.',
  ],
};
