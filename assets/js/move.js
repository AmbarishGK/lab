// Moves the robot around the room of the LiDAR mode (room.js).
// Four arrow buttons on the 3D view: hold one to go forward or back, or to turn. A robot whose wheels can do it gets
// two more, to slide sideways. With a button in focus the arrow keys work too (with Shift, left and right slide).
// Reset (the pose button) also brings the robot back to where it started.
//
// - The robot stops before it drives into something in the room. Only driving checks the room: moving a
//   joint does not, so an arm can still reach into the table.
// - A robot with legs takes steps. This is a simple picture of walking, not the maker's own way of walking:
//   each foot on the floor goes back as fast as the body goes forward, so the feet do not slide.
// - A robot on wheels that can turn (`drive`) turns them as the real one has to for that move (drive.js).
// - The speeds are chosen for looking around here. They are not the real robots' speeds.
//
// The robot's `room` settings in config.js:
//   view   the start view (see openRoom in viewer-stage.js)
//   speed  meters a second            turn   radians a second
//   walk   only for a robot with legs:
//     length  hip to foot, in meters  swing  how far a leg swings forward and back, in radians
//     lift    how far the hip bends to lift the foot, in radians
//     bend    1 when the knee points back, -1 when it points forward
//     legs    [{ hip, knee, ankle, phase }]: joint names (ankle is optional), and where in a step (0 to 1) it starts
//   drive  only for a robot whose wheels turn: see drive.js
import { prefersLessMotion } from './motion.js';
import { canSlide, driveStep } from './drive.js';

const GAP = 0.03;          // meters: how close a part may come to a shape
const EASE_MS = 250;       // time for the legs to start and to stop walking
const HOME_MS = 700;       // time for Reset to bring the robot back
const ARROWS = {
  forward: { label: 'Move forward', key: 'ArrowUp', path: 'M12 5l7 8H5z' },
  left: { label: 'Turn left', key: 'ArrowLeft', path: 'M5 12l8-7v14z' },
  back: { label: 'Move back', key: 'ArrowDown', path: 'M12 19l-7-8h14z' },
  right: { label: 'Turn right', key: 'ArrowRight', path: 'M19 12l-8 7V5z' },
};
// Only for a robot that can slide sideways: an arrow with a line where it comes from.
const SLIDES = {
  slideleft: { label: 'Slide left', key: 'Shift+ArrowLeft', path: 'M4 12l8-6v4h8v4h-8v4z' },
  slideright: { label: 'Slide right', key: 'Shift+ArrowRight', path: 'M20 12l-8-6v4H4v4h8v4z' },
};

/**
 * One moment of walking. Each leg spends half a step on the floor, going back, and half in the air, going forward.
 * Returns the joint values, and how far the body sinks (meters), because a leg that leans is less tall.
 * @param {object} walk    the `walk` settings above
 * @param {object} home    the start pose { joint: value }
 * @param {number} step    how many steps the robot has taken so far (0.5 is half a step)
 * @param {number} stride  0 to 1: how much of the full swing
 * @param {number} up      0 to 1: how much of the full lift
 */
export function walkPose(walk, home, step, stride, up) {
  const joints = {};
  let sink = 0;
  for (const leg of walk.legs) {
    const at = (((step + leg.phase) % 1) + 1) % 1;
    const inAir = at < 0.5 ? 0 : (at - 0.5) * 2;
    // A positive hip angle takes the foot back.
    const swing = walk.swing * stride * (at < 0.5 ? 4 * at - 1 : 1 - 2 * inAir);
    if (at < 0.5) sink = walk.length * (1 - Math.cos(swing));
    const lift = walk.lift * up * Math.sin(Math.PI * inAir) * walk.bend;
    joints[leg.hip] = home[leg.hip] + swing + lift;
    joints[leg.knee] = home[leg.knee] - 2 * lift;
    if (leg.ankle) joints[leg.ankle] = home[leg.ankle] - swing + lift; // keeps the foot flat
  }
  return { joints, sink };
}
/** How many steps it takes to go this many meters without the feet skating. */
export const stepsFor = (walk, meters) => meters / (4 * walk.swing * walk.length);

/** Makes the arrow buttons, hidden. show(true) when the room opens and show(false) when it closes. */
export function setupMove(viewer, config) {
  const { speed, turn: turnSpeed, walk, drive } = config.room;
  const arrows = drive && canSlide(drive) ? { ...ARROWS, ...SLIDES } : ARROWS;
  const held = new Set();    // the arrows that are held down now
  let last = 0;              // time of the last frame while moving, or 0
  let body = null;           // points on the robot (viewer-body.js), to test against the room
  let ignore = [];           // what the robot already touched when it started: it may leave, and is not trapped there
  let step = 0, stride = 0, up = 0, blend = 1, from = {}; // walking, see walkPose; from: the legs' pose before
  let home = null;           // while Reset brings the robot back: { x, y, turn, start }

  function start() {
    if (last || pad.hidden) return;
    const { room } = viewer;
    viewer.stopAll(); // Play motion, or a pose on its way
    home = null;
    // With legs, also the two ends of a step, so a foot does not go through something.
    body = viewer.bodyPoints(walk && !prefersLessMotion() ? [0, 0.5].map((at) => walkPose(walk, viewer.homePose(), at, 1, 0).joints) : []);
    ignore = [];
    for (let sh; (sh = room.touching(body, viewer.place(), GAP, ignore));) ignore.push(sh);
    if (walk) { from = viewer.pose(); blend = 0; }
    last = performance.now();
    viewer.redraw();
  }

  const legsHome = () => Object.fromEntries(walk.legs.flatMap((leg) => [leg.hip, leg.knee, leg.ankle]).filter(Boolean).map((name) => [name, viewer.homePose()[name]]));

  // One frame of moving. Runs just before the frame is drawn.
  viewer.onFrame(() => {
    if (home) { goHome(); return; }
    if (!last) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const go = (held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0);
    const spin = (held.has('left') ? 1 : 0) - (held.has('right') ? 1 : 0);
    const slide = (held.has('slideleft') ? 1 : 0) - (held.has('slideright') ? 1 : 0);
    const at = viewer.place();
    let place = at, moved = 0, turned = 0, drop = 0;
    if (go || spin || slide) {
      // Two ways at once (forward and sideways) is not faster than one.
      const pace = speed / (Math.hypot(go, slide) || 1);
      const turn = at.turn + spin * turnSpeed * dt, meters = go * pace * dt, left = slide * pace * dt;
      const to = { x: at.x + Math.cos(turn) * meters - Math.sin(turn) * left, y: at.y + Math.sin(turn) * meters + Math.cos(turn) * left, turn };
      const { room } = viewer, hit = room.touching(body, to, GAP, ignore);
      const { x, y } = room.size;
      const out = to.x < x[0] || to.x > x[1] || to.y < y[0] || to.y > y[1]; // the doorway is not a way out
      if (hit) viewer.showNote(`Stopped here: ${hit.name} is in the way.`);
      else if (out) viewer.showNote('Stopped here: this is the end of the room.');
      else if (drive && drive.wheels.some((w) => viewer.locks().has(w.roll) || viewer.locks().has(w.steer))) viewer.showNote('A wheel is locked, so the robot stays where it is. Unlock it to drive.');
      else if (drive && !prefersLessMotion()) {
        const { joints, ready } = driveStep(drive, viewer.pose(), { forward: go * pace, left: slide * pace, turn: spin * turnSpeed }, dt);
        viewer.setPose(joints, false);
        if (ready) place = to; // or else steered wheels are still turning to the new direction
      } else { place = to; moved = meters; turned = spin * turnSpeed * dt; }
    }
    const walking = !!walk && !prefersLessMotion();
    if (walking) {
      const change = dt * 1000 / EASE_MS;
      const toward = (value, goal) => (value < goal ? Math.min(goal, value + change) : Math.max(goal, value - change));
      stride = toward(stride, moved ? 1 : 0);
      up = toward(up, moved || turned ? 1 : 0);
      blend = toward(blend, 1);
      // Turning on the spot: the legs step up and down, as fast as if the feet went around a small circle.
      step += stepsFor(walk, moved || Math.abs(turned) * 0.3);
      const { joints, sink } = walkPose(walk, viewer.homePose(), step, stride, up);
      for (const name of Object.keys(joints)) joints[name] = from[name] + (joints[name] - from[name]) * blend;
      viewer.setPose(joints, false);
      drop = sink * blend;
    }
    viewer.setPlace({ ...place, drop });
    if (!held.size && (!walking || (up === 0 && stride === 0 && blend === 1))) last = 0; // stopped
    else viewer.redraw();
  });

  function goHome() {
    const t = Math.min(1, (performance.now() - home.start) / HOME_MS), k = prefersLessMotion() ? 0 : 1 - t * t * (3 - 2 * t);
    viewer.setPlace({ x: home.x * k, y: home.y * k, turn: home.turn * k });
    if (!k) home = null;
  }
  document.getElementById('resetPose').addEventListener('click', () => {
    const { x, y, turn } = viewer.place();
    if (!x && !y && !turn) return;
    held.clear();
    last = stride = up = 0;
    // Turn back the short way round.
    home = { x, y, turn: Math.atan2(Math.sin(turn), Math.cos(turn)), start: performance.now() };
    viewer.redraw();
  });

  // ---------- the arrow buttons ----------
  const pad = document.createElement('div');
  pad.className = arrows === ARROWS ? 'move-pad' : 'move-pad can-slide';
  pad.hidden = true;
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', 'Move the robot (hold a button, or use the arrow keys)');
  const press = (way) => { held.add(way); start(); };
  const release = (way) => held.delete(way);
  for (const [way, { label, path }] of Object.entries(arrows)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `move-${way}`;
    b.title = `${label} (hold)`;
    b.setAttribute('aria-label', label);
    b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="${path}" fill="currentColor"/></svg>`;
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      if (b.setPointerCapture) b.setPointerCapture(e.pointerId);
      press(way);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => release(way));
    // A click that no pointer or key made (a screen reader's): a short push.
    b.addEventListener('click', (e) => { if (e.detail === 0) { press(way); setTimeout(() => release(way), 400); } });
    pad.append(b);
  }
  pad.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a phone opens no menu
  // Which way a key goes: an arrow key (with Shift for a slide), or Enter and Space for the button in focus.
  const ways = Object.keys(arrows);
  const wayOf = (e) => (e.shiftKey && ways.find((way) => arrows[way].key === `Shift+${e.key}`)) || ways.find((way) => arrows[way].key === e.key)
    || ((e.key === 'Enter' || e.key === ' ') && ways.find((way) => e.target.classList.contains(`move-${way}`)));
  pad.addEventListener('keydown', (e) => { const way = wayOf(e); if (way) { e.preventDefault(); if (!e.repeat) press(way); } });
  pad.addEventListener('keyup', (e) => {
    const way = wayOf(e);
    if (!way) return;
    e.preventDefault();
    release(way);
    for (const other of ways) if (arrows[other].key.endsWith(e.key)) release(other); // Shift may be up already
  });
  pad.addEventListener('focusout', () => held.clear());
  window.addEventListener('blur', () => held.clear());
  document.querySelector('.viewer-actions').append(pad);

  return {
    show(on) {
      pad.hidden = !on;
      if (on) { setTimeout(() => viewer.bodyPoints(), 1000); return; } // the first time is slow, so do it before the first press
      if (last && walk) viewer.setPose(legsHome(), false); // closed in the middle of a step
      held.clear();
      last = stride = up = 0;
      home = null;
    },
  };
}
