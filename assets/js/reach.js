// Reach view: where the end of an arm can get to, and how much of that a joint lock takes away.
//
// How it works (plain geometry, nothing else):
// 1. Take the page's own robot model (the same URDF the sliders move).
// 2. Set the arm's joints to random angles inside their URDF limits, many times (SAMPLES).
//    Locked joints stay at their locked angle.
// 3. Each time, note where the tip link (the end of the wrist, where the gripper is mounted) is.
// 4. Put those points into cubes of CELL meters. A cube is "reached" if any point fell in it.
// 5. "Lost" = cubes reached with nothing locked, but not reached with the locks on.
//
// What it does NOT include: motor strength, speed, payload, balance, or the collision check.
// The same random numbers (fixed seed) are used with and without locks, so the two runs are fair.
//
// Used by assets/js/panels.js (the "Show reach" button) and by tools/check-reach.mjs (the test).
import { BufferGeometry, BufferAttribute, Points, PointsMaterial, Matrix4, Vector3 } from '../../vendor/lab-vendor.min.js';

export const SAMPLES = 100000; // random poses per run
export const CELL = 0.08;      // cube size in meters (8 cm)
// With 100,000 poses and 8 cm cubes, two runs with different random numbers differ by
// under 3% (see tools/check-reach.mjs), so the page treats 4% as the error.
// Smaller cubes or fewer poses make the "% lost" number mostly noise, so change
// SAMPLES or CELL only together with that test.
export const NOISE_PCT = 4;    // results below this are within the error of the method
const SHOWN = 20000;           // dots drawn on screen (fewer dots keep phones smooth)
const SEED = 12345;            // fixed, so every run gives the same dots
const CHUNK = 5000;            // poses per step, so the page stays responsive

// Small seeded random number generator (mulberry32): same seed, same numbers, every browser.
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The joints between the robot's base and the tip link, base first.
// Only joints that have a slider are returned (fixed joints and followers are left out).
export function armJoints(robot, tipName, sliderNames) {
  const tip = robot.links[tipName];
  if (!tip) throw new Error(`reach: no link named "${tipName}"`);
  const names = [];
  for (let n = tip; n && n !== robot; n = n.parent) {
    if (n.isURDFJoint && sliderNames.includes(n.name)) names.unshift(n.name);
  }
  return names;
}

// Place random poses and return the tip positions, in the robot's own frame (x, y, z, x, y, z, ...).
// free: joint names to move at random. All other joints keep their current angle.
// The robot is put back the way it was at the end of every chunk.
export async function sampleReach(robot, tipName, free, { samples = SAMPLES, seed = SEED, pause = null } = {}) {
  const tip = robot.links[tipName];
  const chain = [];
  for (let n = tip; n && n !== robot; n = n.parent) chain.unshift(n);
  const joints = free.map((name) => robot.joints[name]);
  let saved = joints.map((j) => j.angle);
  const rand = random(seed);
  const out = new Float32Array(samples * 3);
  const m = new Matrix4(), p = new Vector3();
  for (let i = 0; i < samples; i++) {
    for (const j of joints) robot.setJointValue(j.name, j.limit.lower + rand() * (j.limit.upper - j.limit.lower));
    // Multiply the local transforms from the base out to the tip (the same math three.js uses).
    m.identity();
    for (const node of chain) { node.updateMatrix(); m.multiply(node.matrix); }
    p.setFromMatrixPosition(m);
    out[i * 3] = p.x; out[i * 3 + 1] = p.y; out[i * 3 + 2] = p.z;
    if ((i + 1) % CHUNK === 0 || i === samples - 1) {
      joints.forEach((j, k) => robot.setJointValue(j.name, saved[k]));
      if (pause && i < samples - 1) {
        await pause();
        saved = joints.map((j) => j.angle); // the visitor may have moved a slider while we waited
      }
    }
  }
  return out;
}

// The set of cubes that the points fall in. Keys are "x,y,z" cube numbers.
export function cellsOf(points, cell = CELL) {
  const cells = new Set();
  for (let i = 0; i < points.length; i += 3) {
    cells.add(`${Math.floor(points[i] / cell)},${Math.floor(points[i + 1] / cell)},${Math.floor(points[i + 2] / cell)}`);
  }
  return cells;
}

// How many cubes of `before` are missing from `after`.
export function lostCells(before, after) {
  let lost = 0;
  for (const c of before) if (!after.has(c)) lost++;
  return lost;
}

// Farthest tip point from the base joint's axis, measured straight out from the axis
// (for the test against makers' reach numbers). origin and axis are [x, y, z] in the robot frame.
export function farthestFromAxis(points, origin, axis) {
  const [ox, oy, oz] = origin;
  const len = Math.hypot(...axis), [ax, ay, az] = axis.map((v) => v / len);
  let best = 0;
  for (let i = 0; i < points.length; i += 3) {
    const dx = points[i] - ox, dy = points[i + 1] - oy, dz = points[i + 2] - oz;
    const along = dx * ax + dy * ay + dz * az;
    const d = Math.hypot(dx - along * ax, dy - along * ay, dz - along * az);
    if (d > best) best = d;
  }
  return best;
}

// ---------- the panel on a robot page ----------
// settings (from the page's config.js): { tip: 'link name', tipText: 'the end of the wrist' }
export function openReach(viewer, panel, settings) {
  if (panel.reach) { panel.reach.show(); return panel.reach; }
  const robot = viewer.robot;
  const sliders = viewer.joints();
  const arm = armJoints(robot, settings.tip, sliders.map((s) => s.name));
  const info = Object.fromEntries(sliders.map((s) => [s.name, s]));
  const tipText = settings.tipText || 'the end of the wrist, where the gripper is mounted';

  panel.innerHTML = `
    <h2 class="panel-title">Reach view</h2>
    <p class="panel-note">Each dot is a place that ${tipText} got to, in random poses within the joint limits
      (${SHOWN.toLocaleString('en-US')} dots shown, ${SAMPLES.toLocaleString('en-US')} poses counted).
      Lock a joint to see the places the arm loses (red). This is geometry only: no motor strength, speed, payload, balance or collision check.</p>
    <p class="reach-result" role="status" aria-live="polite"></p>`;
  const result = panel.querySelector('.reach-result');
  const pause = () => new Promise((r) => setTimeout(r, 0));

  // Dots: one Points object in the robot's frame, so it turns with the view like the robot.
  const geo = new BufferGeometry();
  const dots = new Points(geo, new PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
  dots.name = 'reach-dots';
  dots.raycast = () => {}; // dots never catch a click or a drag
  robot.add(dots);

  let base = null, baseCells = null, run = 0;
  const BLUE = [0.36, 0.5, 0.82], RED = [0.83, 0.18, 0.18];

  function draw(all, color, extra = null, extraColor = null) {
    const points = all.subarray(0, SHOWN * 3);
    const n = points.length / 3 + (extra ? extra.length / 3 : 0);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    pos.set(points);
    if (extra) pos.set(extra, points.length);
    for (let i = 0; i < n; i++) col.set(i < points.length / 3 ? color : extraColor, i * 3);
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('color', new BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    viewer.render();
  }

  async function update() {
    const my = ++run;
    result.textContent = 'Working it out…';
    if (!base) {
      base = await sampleReach(robot, settings.tip, arm, { pause });
      baseCells = cellsOf(base);
      if (my !== run) return;
    }
    const locks = viewer.locks();
    const lockedArm = arm.filter((n) => locks.has(n));
    if (!lockedArm.length) {
      draw(base, BLUE);
      result.textContent = locks.size
        ? 'The locked joints are not part of the arm, so the reach does not change.'
        : 'Nothing is locked. Lock a joint to see which places the arm loses.';
      return;
    }
    const free = arm.filter((n) => !locks.has(n));
    const now = free.length ? await sampleReach(robot, settings.tip, free, { pause }) : sampleOne(robot, settings.tip);
    if (my !== run) return;
    const nowCells = cellsOf(now);
    // Red dots: the unlocked run's points that fall in a cube the locked run never reached.
    const lostPts = [];
    for (let i = 0; i < Math.min(base.length, SHOWN * 3); i += 3) {
      const k = `${Math.floor(base[i] / CELL)},${Math.floor(base[i + 1] / CELL)},${Math.floor(base[i + 2] / CELL)}`;
      if (!nowCells.has(k)) lostPts.push(base[i], base[i + 1], base[i + 2]);
    }
    draw(now, BLUE, Float32Array.from(lostPts), RED);
    const pct = Math.round((100 * lostCells(baseCells, nowCells)) / baseCells.size);
    const names = lockedArm.map((n) => `J${info[n].num} ${info[n].label}`).join(', ');
    result.textContent = pct < NOISE_PCT
      ? `With ${names} locked, almost none of the places are lost (under ${NOISE_PCT}%, which is within the error of this method). The tip can still get there, but it may point a different way.`
      : `With ${names} locked, about ${pct}% of the places it could reach are lost (counted in ${CELL * 100} cm cubes, give or take ${NOISE_PCT}%).`;
  }
  // With every arm joint locked, the tip has one place only.
  function sampleOne(r, tipName) {
    r.updateMatrixWorld(true);
    const p = new Vector3().setFromMatrixPosition(new Matrix4().copy(r.matrixWorld).invert().multiply(r.links[tipName].matrixWorld));
    return Float32Array.of(p.x, p.y, p.z);
  }

  viewer.onLockChange(() => { if (!panel.hidden) update(); });
  const api = {
    show() { dots.visible = true; update(); },
    hide() { dots.visible = false; run++; viewer.render(); },
  };
  panel.reach = api;
  api.show();
  return api;
}
