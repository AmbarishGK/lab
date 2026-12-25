// How a robot on wheels drives: which way each wheel turns, and how far, when the robot moves in the room (move.js).
// Plain math with no page code, so tools/check-drive.mjs can test it on its own.
//
// A robot's `drive` settings are in config.js, under `room`:
//   kind    'plain'    normal wheels that do not steer: two of them (TurtleBot 4), or four that skid sideways a
//                      little when the robot turns, as on a tank (RB-WATCHER)
//           'mecanum'  wheels with small rollers set at 45 degrees around them, so the robot can also slide sideways
//           'omni'     wheels with small rollers straight across them, each set at its own angle. A wheel pushes only along
//                      the way it rolls and slides freely sideways, so three of them can move the robot any way (LeKiwi)
//           'steered'  every wheel can turn to point in any direction, so the robot can too
//   radius  of the wheels, in meters
//   wheels  one entry for each driven wheel:
//     roll    the joint that rolls it. A positive angle rolls it forward.
//     x, y    where it stands on the floor, seen from the middle of the robot: meters to the front and to the left.
//             For a steered wheel: where the axis stands that it turns around.
//     grip    only for mecanum: 1 or -1. The roller on the floor pushes along (1, grip), so forward and to the left, or forward and to the right.
//     faces   only for omni: which way a positive angle rolls it over the floor, in radians to the left of the robot's front
//     steer   only for steered wheels: the joint that turns it to the left
//     side    only for steered wheels: how far the wheel stands to the left of the axis it turns around, in meters
//
// The robot's own motion is { forward, left, turn }: meters a second to the front and to the left, and radians a second
// to the left. On a turning robot, a wheel at (x, y) moves with (forward - turn * y, left + turn * x).

const STEER_SPEED = 3;     // radians a second: how fast a steered wheel turns to its new direction (chosen for this view)
const STEER_DONE = 0.03;   // radians: close enough to the new direction to start rolling

/** An angle between -180 and 180 degrees (in radians), where a joint's slider is. */
export const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** Can this robot slide sideways? */
export const canSlide = (drive) => drive.kind !== 'plain';

/**
 * Where the robot is after `dt` seconds of this motion. Wheels that do not steer make a robot turn around the middle
 * between them, and on Andino that is not the middle of the robot.
 * @param {object} place    { x, y, turn }: meters and radians
 * @param {object} motion   { forward, left, turn }, see above
 * @param {number} dt       seconds
 * @param {object} [drive]  the settings above. A robot on legs has none, and turns around its own middle.
 */
export function nextPlace(place, motion, dt, drive) {
  const wheels = drive && drive.kind === 'plain' ? drive.wheels : [];
  const middle = wheels.reduce((sum, w) => sum + w.x, 0) / (wheels.length || 1); // meters in front of the robot's middle
  const turn = place.turn + motion.turn * dt, forward = motion.forward * dt, left = motion.left * dt;
  return {
    x: place.x + Math.cos(turn) * forward - Math.sin(turn) * left + middle * (Math.cos(place.turn) - Math.cos(turn)),
    y: place.y + Math.sin(turn) * forward + Math.cos(turn) * left + middle * (Math.sin(place.turn) - Math.sin(turn)),
    turn,
  };
}

/** How fast a wheel that does not steer rolls forward over the floor, in meters a second. */
export function rollSpeed(drive, wheel, { forward, left, turn }) {
  const ahead = forward - turn * wheel.y;
  if (drive.kind === 'omni') return ahead * Math.cos(wheel.faces) + (left + turn * wheel.x) * Math.sin(wheel.faces);
  if (drive.kind !== 'mecanum') return ahead;
  // The rollers let the wheel go freely in the other diagonal direction, so only the speed along (1, grip) turns it.
  return ahead + wheel.grip * (left + turn * wheel.x);
}

/**
 * The wheels after `dt` seconds of this motion.
 * @param {object} drive   the settings above
 * @param {object} pose    the joints' angles now, { joint: radians }
 * @param {object} motion  { forward, left, turn }
 * @param {number} dt      seconds
 * @returns {{ joints: object, ready: boolean }}  the new angles. `ready` is false while steered wheels still turn to
 *   their new direction: the robot has to wait for them.
 */
export function driveStep(drive, pose, motion, dt) {
  const joints = {};
  if (drive.kind !== 'steered') {
    for (const w of drive.wheels) joints[w.roll] = wrap(pose[w.roll] + rollSpeed(drive, w, motion) * dt / drive.radius);
    return { joints, ready: true };
  }

  // Which way each wheel has to go, and how far it still has to turn. A wheel can also roll backward, so it never
  // turns more than 90 degrees.
  const plans = drive.wheels.map((w) => {
    const vx = motion.forward - motion.turn * w.y, vy = motion.left + motion.turn * w.x;
    let toTurn = wrap(Math.atan2(vy, vx) - pose[w.steer]), speed = Math.hypot(vx, vy);
    if (Math.abs(toTurn) > Math.PI / 2 + 1e-9) { toTurn = wrap(toTurn + Math.PI); speed = -speed; }
    return speed ? { w, toTurn, speed } : { w, toTurn: 0, speed };
  });
  const ready = plans.every((p) => Math.abs(p.toTurn) < STEER_DONE);
  for (const { w, toTurn, speed } of plans) {
    const most = STEER_SPEED * dt, steered = Math.min(most, Math.max(-most, toTurn));
    joints[w.steer] = wrap(pose[w.steer] + steered);
    // The wheel stands next to the axis it turns around, so it also rolls a little while it turns.
    const swing = -w.side * (steered + (ready ? motion.turn * dt : 0));
    joints[w.roll] = wrap(pose[w.roll] + ((ready ? speed * dt : 0) + swing) / drive.radius);
  }
  return { joints, ready };
}
