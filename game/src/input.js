// input.js — the keyboard and the mouse, translated into the one control object the
// match reads: a direction, whether the player is sprinting, and the state of the
// shoot and press buttons. The mouse aims and charges a shot; the keys steer.

const CODES = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  shoot: ['Space'],
  press: ['KeyE'],
};

export function createInput(canvas) {
  const down = new Set();
  const control = {
    dx: 0,
    dy: 0,
    sprint: false,
    shootHeld: false,
    shootReleased: false,
    press: false,
    aim: { x: 1, y: 0 },
    charge: 0,
    pointer: { x: 0, y: 0, inside: false },
    anyKey: false,
  };

  const held = (names) => names.some((n) => down.has(n));

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    down.add(e.code);
    control.anyKey = true;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    control.pointer.x = ((e.clientX - r.left) / r.width) * canvas.width;
    control.pointer.y = ((e.clientY - r.top) / r.height) * canvas.height;
    control.pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    control.pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0) control.shootHeld = true;
    if (e.button === 2) control.press = true;
  });
  window.addEventListener('pointerup', (e) => {
    if (e.button === 0 && control.shootHeld) control.shootReleased = true;
    if (e.button === 2) control.press = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Called once per frame before the match reads anything.
  control.poll = () => {
    let dx = 0;
    let dy = 0;
    if (held(CODES.left)) dx -= 1;
    if (held(CODES.right)) dx += 1;
    if (held(CODES.up)) dy -= 1;
    if (held(CODES.down)) dy += 1;
    control.dx = dx;
    control.dy = dy;
    control.sprint = held(CODES.sprint);
    if (held(CODES.shoot)) control.shootHeld = true;
    control.press = control.press || held(CODES.press);
    return control;
  };

  // Called once per frame after the match has read the control: a tap is one frame long.
  control.endFrame = () => {
    control.shootReleased = false;
  };

  return control;
}

// A scripted stand-in used by the screenshot scenes, so they drive the same code path
// the keyboard does without a human at the keys.
export function scriptedInput() {
  const control = {
    dx: 0, dy: 0, sprint: false, shootHeld: false, shootReleased: false, press: false,
    aim: { x: 1, y: 0 }, charge: 0, pointer: { x: 0, y: 0, inside: false }, anyKey: false,
    poll: () => control,
    endFrame: () => { control.shootReleased = false; },
  };
  return control;
}
