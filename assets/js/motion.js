// "Play motion": the poses a robot moves through, in a loop.
// A robot's config can set `motion`, a list of steps. A step is:
//   'fist'                  a preset, by its id
//   'home'                  the start pose
//   { pose: 'fist', ms, hold } or { values: {...}, ms, hold }   with its own timing
// ms is how long the move takes, hold is how long the robot stays there (both in milliseconds).
// Without `motion`, the robot goes through every preset and back to the start pose after each one.
export const MOVE_MS = 900;
export const HOLD_MS = 600;

/** True when the reader asked their system for less motion. */
export const prefersLessMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function motionSteps(o) {
  const presets = o.presets || [];
  const byId = new Map(presets.map((p) => [p.id, p.values]));
  const list = o.motion || presets.flatMap((p) => [p.id, 'home']);
  const steps = [];
  for (const s of list) {
    const step = typeof s === 'string' ? { pose: s } : s;
    if (!step || typeof step !== 'object') continue;
    const values = step.values || (step.pose === 'home' ? {} : byId.get(step.pose));
    if (!values) {
      // A typo in a robot's config would otherwise drop the step without a word.
      console.warn(`Play motion: no preset "${step.pose}", so this step is skipped.`);
      continue;
    }
    steps.push({ values, ms: step.ms ?? MOVE_MS, hold: step.hold ?? HOLD_MS });
  }
  return steps.length >= 2 ? steps : [];
}

// Goes through some poses, then again, quickly: for a wave, a nod or steps on the spot.
// Each pose is a full set of values (joints left out go to the start pose).
export function repeat(poses, times = 2, ms = 380, hold = 40) {
  const out = [];
  for (let i = 0; i < times; i++) for (const values of poses) out.push({ values, ms, hold });
  return out;
}
