// Checks for moves between two poses, used by robot-viewer.js for poses, Play motion and Reset.
// A pose is { jointName: value }. `names` lists the joints that have sliders, in slider order.
// Both functions move the robot while they test, and put it back at the starting pose before they return.

/**
 * Does the straight move from pose a to pose b stay clear of collisions?
 * 12 steps is enough for the presets and keeps phones quick. Leaves the robot at pose a.
 */
export function pathFree(robot, names, checker, a, b, steps = 12) {
  let free = true;
  for (let i = 1; i <= steps && free; i++) {
    const t = i / steps;
    for (const name of names) robot.setJointValue(name, a[name] + (b[name] - a[name]) * t);
    free = !checker.collides();
  }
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
  const free = (a, b, steps = 12) => {
    if (!clear(b)) return false;
    for (let i = 1; i < steps; i++) {
      if (late()) return false;
      const t = i / steps, p = {};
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
