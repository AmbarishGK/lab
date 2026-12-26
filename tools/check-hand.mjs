// Checks "Drag the hand" (assets/js/arm-follow.js) on every robot page that has it, without a page.
// It uses the real models, their joint limits and the page's own collision check, and prints for each hand:
//   ring    the ring sits on the hand: at most 3 cm outside the box around its parts.
//   pulls   from the start pose and every pose button, pull the hand 10 cm in six directions, a little in every frame.
//           No joint may pass its limit or turn more than 1 degree in a step, nothing may touch, no other joint may move,
//           and the hand may not end farther from the pointer than it started. The count says how the pulls ended:
//           there, at the end of what the arm can do from that pose, or stopped before a hit.
//   places  the share of random places that the arm can reach (in a random pose that touches nothing) that the hand got to
//           when it was pulled there in a straight line from the start pose. It must be over 50%. Most of the rest is behind the
//           robot, where the arm would have to go round itself first.
//   lock    with the first joint of the arm locked, that joint stays where it is.
//   slow    on a slow phone, with time for only one step in a frame, the hand still gets where it did before.
//   fold    a straight arm that is pulled straight back folds (only on robots in FOLDS).
// Usage (from this folder, after `npm install`): node check-hand.mjs [robot...]      Exits with 1 when a check fails.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DOMParser } from 'linkedom';

// urdf-loader reads the URDF text with the browser's DOMParser; linkedom gives Node the same thing.
const probe = new DOMParser().parseFromString('<a/>', 'text/xml');
globalThis.DOMParser = DOMParser;
globalThis.Document = probe.constructor;
globalThis.Element = probe.documentElement.constructor;
globalThis.self = globalThis;

const robots = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../robots');
const V = await import('../vendor/lab-vendor.min.js');
const { createCollisionChecker } = await import('../assets/js/collision.js');
const { createFollower } = await import('../assets/js/arm-follow.js');

const PLACES = 25;          // random places for each hand
const STEPS = 4;            // small steps in one frame, about what the page does at 60 frames a second
const DEG = Math.PI / 180;
// The robot, one of its poses in which the arm is straight, and the way to pull (robot frame).
const FOLDS = { iiwa14: ['tall', [0, 0, -1]], openarm: ['home', [0, 0, 1]], spot: ['reach', [-1, 0, 0]] };

async function loadRobot(urdfPath) {
  const gltf = new V.GLTFLoader();
  gltf.setMeshoptDecoder(V.MeshoptDecoder);
  await V.MeshoptDecoder.ready;
  const loader = new V.URDFLoader();
  loader.parseCollision = false;
  const pending = [];
  loader.loadMeshCb = (p, _manager, _material, done) => {
    const buf = fs.readFileSync(path.resolve(path.dirname(urdfPath), p));
    pending.push(new Promise((resolve, reject) => gltf.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', (g) => { done(g.scene); resolve(); }, reject)));
  };
  const robot = loader.parse(fs.readFileSync(urdfPath, 'utf8'));
  await Promise.all(pending);
  return robot;
}

// The same random numbers in every run (mulberry32, as in reach.js).
let seed = 7;
function random() {
  seed = (seed + 0x6D2B79F5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

let fails = 0;
const only = process.argv.slice(2);
for (const slug of fs.readdirSync(robots).sort()) {
  if (only.length && !only.includes(slug)) continue;
  const file = path.join(robots, slug, 'config.js');
  const cfg = (await import(pathToFileURL(file))).default;
  if (!cfg.hands) continue;
  const robot = await loadRobot(path.resolve(path.dirname(file), cfg.urdf));

  // The joints with a slider, and the start pose (the same rules as robot-viewer.js).
  const names = [], home = {};
  robot.traverse((j) => {
    if (!j.isURDFJoint || j.jointType === 'fixed' || j.isURDFMimicJoint || j.mimicJoint) return;
    names.push(j.name);
    home[j.name] = Math.min(j.limit.upper, Math.max(j.limit.lower, (cfg.home || {})[j.name] ?? 0));
  });
  const put = (pose) => { for (const n of names) robot.setJointValue(n, pose[n]); robot.updateMatrixWorld(true); };
  const read = () => Object.fromEntries(names.map((n) => [n, robot.joints[n].angle]));
  put(home);
  const checker = createCollisionChecker(robot, cfg.collision || {});
  const poses = { home };
  for (const p of cfg.presets || []) poses[p.id] = { ...home, ...Object.fromEntries(Object.entries(p.values).filter(([n]) => n in home)) };

  for (const hand of cfg.hands) {
    const problems = new Set();
    const arm = createFollower(robot, hand, names);
    // The page's own rule (trySteps in robot-viewer.js): stand like that, or stay where you were.
    const tryPose = (values) => {
      const was = read();
      for (const [n, x] of Object.entries(values)) {
        const { lower, upper } = robot.joints[n].limit;
        if (!arm.names.includes(n)) problems.add(`${n} moved, but it is not in this arm`);
        if (x < lower - 1e-9 || x > upper + 1e-9) problems.add(`${n} went past its limit`);
        robot.setJointValue(n, x);
      }
      if (!checker.collides()) return true;
      for (const n of names) robot.setJointValue(n, was[n]);
      return false;
    };
    // Pull the hand in a straight line, 1 cm in every frame, and then wait for it.
    const pull = (to, locked = new Set()) => {
      const from = arm.handPoint(), target = new V.Vector3(), frames = Math.ceil(from.distanceTo(to) / 0.01);
      let end;
      for (let k = 1; k <= frames + 150; k++) {
        const was = read();
        end = arm.moveToward(target.lerpVectors(from, to, Math.min(1, k / frames)), STEPS, locked, tryPose);
        for (const n of names) {
          const most = (robot.joints[n].jointType === 'prismatic' ? 0.3 : 1) * DEG * STEPS;
          // Bending a straight arm is one bigger step, of 3 degrees.
          if (Math.abs(robot.joints[n].angle - was[n]) > most + 2 * DEG + 1e-9) problems.add(`${n} jumped`);
        }
        if (k >= frames && end.state !== 'moving') break;
      }
      if (checker.collides()) problems.add('parts touch');
      return end.state;
    };

    // ring
    put(home);
    const ring = robot.localToWorld(arm.handPoint()), box = new V.Box3().makeEmpty();
    robot.links[hand.link].traverse((o) => { if (o.isMesh) box.expandByObject(o, true); });
    if (box.distanceToPoint(ring) > 0.03) problems.add(`the ring is ${(box.distanceToPoint(ring) * 100).toFixed(0)} cm away from the hand`);

    // pulls
    const ends = { there: 0, limit: 0, blocked: 0, moving: 0 };
    for (const [id, pose] of Object.entries(poses)) {
      for (const way of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        put(pose);
        const to = arm.handPoint().addScaledVector(new V.Vector3(...way), 0.1);
        ends[pull(to)]++;
        if (arm.handPoint().distanceTo(to) > 0.1 + 0.002) problems.add(`pose ${id}, pulled along ${way}: the hand went the wrong way`);
      }
    }
    if (ends.moving) problems.add(`${ends.moving} pulls did not come to an end`);

    // places
    let found = 0;
    for (let i = 0; i < PLACES;) {
      put(home);
      for (const n of arm.names) {
        const lower = Math.max(-Math.PI, robot.joints[n].limit.lower), upper = Math.min(Math.PI, robot.joints[n].limit.upper);
        robot.setJointValue(n, lower + random() * (upper - lower));
      }
      if (checker.collides()) continue;
      i++;
      const to = arm.handPoint();
      put(home);
      if (pull(to) === 'there') found++;
    }
    const share = Math.round((100 * found) / PLACES);
    if (share <= 50) problems.add(`only ${share}% of the places`);

    // slow
    const near = Object.values(poses)[1];
    put(near);
    const goal = arm.handPoint().add(new V.Vector3(0.03, 0.03, 0.03));
    pull(goal);
    const usual = arm.handPoint().distanceTo(goal);
    put(near);
    for (let k = 0; k < 400 && arm.moveToward(goal, STEPS, new Set(), tryPose, () => true).state === 'moving'; k++);
    if (arm.handPoint().distanceTo(goal) > usual + 0.005) problems.add('a slow phone does not get there');

    // lock
    put(home);
    pull(arm.handPoint().add(new V.Vector3(0.05, 0.05, 0.05)), new Set([arm.names[0]]));
    if (robot.joints[arm.names[0]].angle !== home[arm.names[0]]) problems.add('a locked joint moved');

    // fold
    if (FOLDS[slug]) {
      const [id, way] = FOLDS[slug];
      put(poses[id]);
      const end = pull(arm.handPoint().addScaledVector(new V.Vector3(...way), 0.1));
      if (end !== 'there') problems.add(`the straight arm did not fold: ${end}`);
    }

    if (problems.size) fails++;
    console.log(`${problems.size ? 'FAIL' : 'PASS'} ${slug}${hand.name ? `, ${hand.name.toLowerCase()}` : ''} (${arm.names.length} joints): `
      + `pulls ${ends.there} there, ${ends.limit} at the end, ${ends.blocked} stopped; places ${share}%${[...problems].map((p) => `\n     ${p}`).join('')}`);
  }
}
console.log(fails ? `${fails} hand(s) with a problem.` : 'All hands can be dragged.');
process.exit(fails ? 1 : 0);
