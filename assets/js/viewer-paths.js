// Collision checks along a move, used by robot-viewer.js for sliders, poses, Play motion and Reset.
// A pose is { jointName: value }. `names` lists the joints that have sliders, in slider order.
// pathFree and wayHome put the robot back at the starting pose before they return.
// firstStop leaves the joint where it last looked, so its caller sets the joint afterwards.

const DEG = Math.PI / 180;

/**
 * Moves one joint from `from` toward `to` in small steps and looks for the first place where
 * parts touch, so a big jump (a click far along a slider) cannot pass through a part.
 * Returns null if the way is clear, or { free, hit }: the last clear value and the first
 * value that touches. Call it only when nothing touches at `from`.
 */
export function firstStop(robot, name, checker, from, to, sliding) {
  const touches = (value) => {
    robot.setJointValue(name, value);
    return checker.collides();
  };
  const length = Math.abs(to - from), way = Math.sign(to - from);
  // 1 degree (or 3 mm) per step, and at most about 60 steps, so big robots stay quick.
  const step = Math.max(sliding ? 0.003 : DEG, length / 60);
  // The first look is very close: a joint that already rests against a stop must stay there.
  let done = Math.min(length, sliding ? 0.0005 : 0.1 * DEG);
  let free = from, hit = null;
  while (hit === null) {
    const value = done === length ? to : from + way * done;
    if (touches(value)) hit = value;
    else if (done === length) return null;
    else { free = value; done = Math.min(length, done + step); }
  }
  // Halve the gap until the stop is exact enough (0.02 degrees or 0.1 mm).
  while (Math.abs(hit - free) > (sliding ? 0.0001 : 0.02 * DEG)) {
    const middle = (free + hit) / 2;
    if (touches(middle)) hit = middle; else free = middle;
  }
  return { free, hit };
}

// Where along a move to look for a touch (0 = start, 1 = end). The first looks are close together,
// because a finger pushed against another part touches again right after the start.
const LOOKS = [0.001, 0.01, 0.03, 0.055, ...Array.from({ length: 12 }, (_, i) => (i + 1) / 12)];

/**
 * Does the straight move from pose a to pose b stay clear of collisions?
 * These few looks are enough for the presets and keep phones quick. Leaves the robot at pose a.
 */
export function pathFree(robot, names, checker, a, b) {
  const free = LOOKS.every((t) => {
    for (const name of names) robot.setJointValue(name, a[name] + (b[name] - a[name]) * t);
    return !checker.collides();
  });
  for (const name of names) robot.setJointValue(name, a[name]);
  return free;
}

/**
 * A way back to the start pose that stays clear, as a list of poses (the first is
 * `from`, the last is `home`), or null if none was found. Tries the straight move
 * first. If that hits, it brings joints home one at a time, last moved first (like
 * undoing your slider moves), and tries the rest together again after every step.
 * Only joints away from home are tried. The straight way is always checked in full;
 * the joint by joint search gives up after `ms` milliseconds so a big robot never
 * freezes the page. Leaves the robot at `from`.
 * @param {Map} lastMoved  joint name -> a number that grows each time a joint is moved by hand
 */
export function wayHome(robot, names, checker, lastMoved, from, home, ms = 150) {
  let deadline = Infinity;
  const late = () => performance.now() > deadline;
  const clear = (pose) => {
    for (const name of names) robot.setJointValue(name, pose[name]);
    return !checker.collides();
  };
  // Same as pathFree, but looks at the end pose first and stops when time is up.
  const free = (a, b) => {
    if (!clear(b)) return false;
    for (const t of LOOKS) {
      if (late()) return false;
      const p = {};
      for (const name of names) p[name] = a[name] + (b[name] - a[name]) * t;
      if (!clear(p)) return false;
    }
    return true;
  };
  const way = [from];
  let cur = from, found = false;
  const away = () => names.filter((n) => Math.abs(cur[n] - home[n]) > 1e-9)
    .sort((x, y) => (lastMoved.get(y) || 0) - (lastMoved.get(x) || 0));
  for (let left = away(); !late(); left = away()) {
    if (!left.length || free(cur, home)) { found = true; break; }
    if (deadline === Infinity) deadline = performance.now() + ms;
    let moved = false;
    for (const name of left) {
      if (late()) break;
      const next = { ...cur, [name]: home[name] };
      if (free(cur, next)) { way.push(next); cur = next; moved = true; break; }
    }
    if (!moved) break;
  }
  for (const name of names) robot.setJointValue(name, from[name]);
  if (!found) return null;
  way.push(home);
  return way;
}

/** Turns a list of poses into move legs: [a, b, c] -> [[a, b], [b, c]]. */
export const legsOf = (way) => way.slice(1).map((b, i) => [way[i], b]);
