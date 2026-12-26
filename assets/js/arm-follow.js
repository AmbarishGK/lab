// The math behind "Drag the hand" (drag-hand.js): turn an arm's joints so that its hand goes to a point.
// This is called inverse kinematics. No page code in here, so tools/check-hand.mjs can test it.
//
// How it works, one small step at a time (at most STEP for each joint):
// 1. Turn every joint a tiny bit and look which way the hand goes.
// 2. Work out the smallest set of joint moves that takes the hand toward the point
//    ("damped least squares": the damping keeps the joints calm when the arm is almost straight).
// 3. A joint that is at its limit, or locked, stays where it is, and the other joints do the work.
// 4. The caller says if the arm may stand like that (the collision check). If not, leave out the joints
//    that push a part against something, so the hand can slide along the table instead of getting stuck on it.
// 5. A perfectly straight arm that is pulled straight back does not know which way to fold. Then bend one joint a little.
//
// Only the place of the hand is steered, not which way it points.
// An arm can have more than one way to reach a point. This follows the way it is already in, like a real arm
// that you guide by hand, so it can get stuck at a place that it could reach from another pose.
import { Matrix4, Vector3 } from '../../vendor/lab-vendor.min.js';
import { armJoints } from './reach.js';

const STEP = Math.PI / 180;   // 1 degree: the most a joint turns in one step
const SLIDE = 0.3;            // a sliding joint moves this many meters where another joint turns 1 radian
const DAMPING = 0.01;         // more is calmer but slower near a straight arm
const SMALL = STEP / 50;      // when no joint has to turn more than this, the hand gets no closer
const BEND = 3 * STEP;        // for step 5: how far to bend that one joint
const TINY = 1e-5;            // for step 1: how far to turn a joint (radians)
export const CLOSE = 0.001;   // 1 mm from the point counts as there

/**
 * @param {object} robot         the URDF model
 * @param {object} hand          { link, at: [x, y, z] }: the point between the fingers, in that link's frame (meters)
 * @param {string[]} sliderNames the joints that have a slider
 */
export function createFollower(robot, hand, sliderNames) {
  const names = armJoints(robot, hand.link, sliderNames);
  const joints = names.map((name) => robot.joints[name]);
  const chain = [];
  for (let n = robot.links[hand.link]; n && n !== robot; n = n.parent) chain.unshift(n);
  const m = new Matrix4();
  const at = new Vector3(...hand.at);

  /** Where the hand is now, in the robot's own frame. */
  function handPoint(out = new Vector3()) {
    m.identity();
    for (const node of chain) { node.updateMatrix(); m.multiply(node.matrix); }
    return out.copy(at).applyMatrix4(m);
  }

  // Steps 1 to 3: the joint values one step closer to the target, and the joints that are held by their limit.
  function nextStep(target, locked) {
    const start = handPoint();
    const want = target.clone().sub(start);
    const size = joints.map((j) => (j.jointType === 'prismatic' ? SLIDE : 1));
    const moves = joints.map((j, i) => {
      const angle = j.angle;
      // Look toward the middle of the joint's range, so the look itself never passes a limit.
      const tiny = (angle > (j.limit.lower + j.limit.upper) / 2 ? -TINY : TINY) * size[i];
      robot.setJointValue(names[i], angle + tiny);
      const way = handPoint().sub(start).multiplyScalar(size[i] / tiny);
      robot.setJointValue(names[i], angle);
      return way; // meters that the hand moves for one radian
    });
    const held = new Set(names.filter((name) => locked.has(name)));
    const atLimit = [];
    for (;;) {
      const free = names.map((_, i) => i).filter((i) => !held.has(names[i]));
      const turns = leastTurns(free.map((i) => moves[i]), want);
      const most = Math.max(0, ...turns.map(Math.abs));
      if (!(most > 0)) return { values: {}, most: 0, atLimit };
      const scale = Math.min(1, STEP / most);
      const stuck = free.filter((i, k) => {
        const { lower, upper } = joints[i].limit;
        return (turns[k] > 0 && joints[i].angle >= upper - 1e-9) || (turns[k] < 0 && joints[i].angle <= lower + 1e-9);
      });
      if (stuck.length) { // hold these and work it out again with the others
        for (const i of stuck) { held.add(names[i]); atLimit.push(names[i]); }
        continue;
      }
      const values = {};
      free.forEach((i, k) => {
        const { lower, upper } = joints[i].limit;
        values[names[i]] = Math.min(upper, Math.max(lower, joints[i].angle + turns[k] * scale * size[i]));
      });
      return { values, most: most * scale, atLimit };
    }
  }

  const left = (target) => handPoint().distanceTo(target);
  const put = (values) => { for (const name of Object.keys(values)) robot.setJointValue(name, values[name]); };
  const pose = () => Object.fromEntries(names.map((name, i) => [name, joints[i].angle]));

  // Step 5: the joint to bend, as { name: value }, or null. It tries every joint both ways, without the collision check,
  // and takes the one that brings the hand closest after a few steps.
  let noFold = null; // the last point where no bend helped, so it is not worked out again in every frame
  function findFold(target, locked) {
    if (noFold && noFold.distanceTo(target) < 0.01) return null;
    const hand = handPoint(), was = pose(), place = new Vector3();
    // Folding only helps when the point is closer to one of the arm's joints than the hand is.
    m.identity();
    const inward = chain.some((node) => {
      m.multiply(node.matrix);
      return joints.includes(node) && place.setFromMatrixPosition(m).distanceTo(target) < place.distanceTo(hand) - CLOSE;
    });
    let best = null, closest = left(target) - 2 * CLOSE;
    for (const [i, name] of inward ? names.entries() : []) {
      if (locked.has(name)) continue;
      const { lower, upper } = joints[i].limit;
      for (const way of [BEND, -BEND]) {
        const value = was[name] + way * (joints[i].jointType === 'prismatic' ? SLIDE : 1);
        if (value < lower || value > upper) continue;
        robot.setJointValue(name, value);
        for (let k = 0; k < 15; k++) put(nextStep(target, locked).values);
        if (left(target) < closest) { closest = left(target); best = { [name]: value }; }
        put(was);
      }
    }
    noFold = best ? null : target.clone();
    return best;
  }

  /**
   * Moves the hand toward a point, at most `steps` small steps.
   * @param {Vector3} target       the point, in the robot's own frame
   * @param {number} steps
   * @param {{ has: Function }} locked   names of the joints that must not move (a Set or a Map)
   * @param {Function} tryPose     tryPose(values) puts these joints there and returns true, or leaves the robot and returns false
   * @param {Function} [late]     late() is true when there is no more time in this frame (it always takes one step)
   * @returns {{ state: string, atLimit?: string[], values?: object }}  state is
   *   'there', 'moving' (more steps to go), 'limit' (the arm cannot get closer from here) or 'blocked' (something is in the way of `values`)
   */
  function moveToward(target, steps, locked, tryPose, late = () => false) {
    const resting = new Set(); // joints that push a part against something: they wait, and the others do the work
    const still = { has: (name) => locked.has(name) || resting.has(name) };

    // Goes to these joint values if the arm may stand there and the hand gets closer. If not, everything stays.
    const tryCloser = (values) => {
      const before = left(target), old = pose();
      if (!tryPose(values)) return false;
      if (left(target) < before - 1e-6) return true;
      tryPose(old);
      return false;
    };
    // Could the arm stand there? It stays where it is.
    const isClear = (values) => {
      const old = pose();
      return tryPose(values) && tryPose(old);
    };
    // Step 4: something is in the way of `values`. Go on without the joints that cannot make their move.
    const goPast = (values) => {
      const before = resting.size;
      for (const name of Object.keys(values)) if (!isClear({ [name]: values[name] })) resting.add(name);
      if (resting.size > before && tryCloser(nextStep(target, still).values)) return true;
      // Or it is only in the way when they all move together: then one by one.
      return Object.keys(values).filter((name) => tryCloser({ [name]: values[name] })).length > 0;
    };

    const atStart = left(target);
    for (let i = 0; i < steps && (i === 0 || !late()); i++) {
      if (left(target) < CLOSE) return { state: 'there' };
      const { values, most, atLimit } = nextStep(target, still);
      if (most > SMALL) {
        if (tryCloser(values)) continue;
        if (!isClear(values)) {
          if (goPast(values)) continue;
          return { state: 'blocked', values };
        }
      }
      if (resting.size) { resting.clear(); continue; } // the others are done: try again with every joint
      const fold = findFold(target, locked);
      if (!fold || !tryPose(fold)) return { state: 'limit', atLimit };
      return { state: 'moving' }; // this step was a bigger one, so it is the last one in this frame
    }
    if (left(target) < CLOSE) return { state: 'there' };
    return atStart - left(target) > 1e-5 ? { state: 'moving' } : { state: 'limit', atLimit: [] };
  }

  return { names, handPoint, moveToward };
}

// The smallest joint turns that move the hand by `want`. moves: for each joint, the way the hand goes per radian.
// With J the moves side by side, this is J^T (J J^T + damping)^-1 want, the damped least squares formula.
function leastTurns(moves, want) {
  // J J^T is a symmetric 3 x 3 matrix: [a b c; b d e; c e f].
  let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0;
  for (const v of moves) { a += v.x * v.x; b += v.x * v.y; c += v.x * v.z; d += v.y * v.y; e += v.y * v.z; f += v.z * v.z; }
  const damp = DAMPING * (a + d + f) / 3;
  if (!(damp > 0)) return moves.map(() => 0);
  a += damp; d += damp; f += damp;
  // Its inverse, times want.
  const A = d * f - e * e, B = c * e - b * f, C = b * e - c * d;
  const D = a * f - c * c, E = b * c - a * e, F = a * d - b * b;
  const det = a * A + b * B + c * C;
  const y = new Vector3(
    (A * want.x + B * want.y + C * want.z) / det,
    (B * want.x + D * want.y + E * want.z) / det,
    (C * want.x + E * want.y + F * want.z) / det,
  );
  return moves.map((v) => v.dot(y));
}
