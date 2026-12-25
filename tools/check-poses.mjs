// Opens every robot model and tests its pose buttons and its Play motion, without a page:
//   start    no part touches another one, or the floor, in the start pose.
//   poses    each pose is inside the joint limits, touches nothing, and can be reached from the start pose without a hit.
//   motion   so is each step of Play motion, from the step before it (or with a stop at the start pose, as the page does).
// It uses the page's own collision code (assets/js/collision.js and viewer-paths.js).
// Usage (from this folder, after `npm install`): node check-poses.mjs [robot...]      Exits with 1 when a check fails.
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
const { pathFree } = await import('../assets/js/viewer-paths.js');
const { motionSteps } = await import('../assets/js/motion.js');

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
  const holder = new V.Group(); // the page's stage is Y-up
  holder.rotation.x = -Math.PI / 2;
  holder.add(robot);
  return robot;
}

let fails = 0;
const only = process.argv.slice(2);
for (const slug of fs.readdirSync(robots).sort()) {
  if (only.length && !only.includes(slug)) continue;
  const file = path.join(robots, slug, 'config.js');
  const cfg = (await import(pathToFileURL(file))).default;
  const robot = await loadRobot(path.resolve(path.dirname(file), cfg.urdf));

  // The joints with a slider, and the start pose (the same rules as robot-viewer.js).
  const names = [], home = {}, problems = [];
  robot.traverse((j) => {
    if (!j.isURDFJoint || j.jointType === 'fixed' || j.isURDFMimicJoint || j.mimicJoint) return;
    names.push(j.name);
    home[j.name] = Math.min(j.limit.upper, Math.max(j.limit.lower, (cfg.home || {})[j.name] ?? 0));
  });
  const put = (pose) => { for (const n of names) robot.setJointValue(n, pose[n]); robot.updateMatrixWorld(true); };
  put(home);
  const checker = createCollisionChecker(robot, cfg.collision || {});
  const hit = () => { const r = checker.check(); return [...r.pairs.map((p) => p.join(' and ')), ...r.floor.map((l) => `${l} and the floor`)].join(', '); };
  if (hit()) problems.push(`start: ${hit()}`);

  // One move. The page tries the straight way first, and then the way over the start pose.
  const clear = (a, b) => { put(a); return pathFree(robot, names, checker, a, b); };
  const move = (what, from, values) => {
    const to = { ...home, ...Object.fromEntries(Object.entries(values).filter(([n]) => n in home)) };
    for (const [n, x] of Object.entries(to)) {
      const { lower, upper } = robot.joints[n].limit;
      if (x < lower - 1e-3 || x > upper + 1e-3) problems.push(`${what}: ${n} = ${x} is outside ${lower} to ${upper}`);
      to[n] = Math.min(upper, Math.max(lower, x));
    }
    put(to);
    if (hit()) problems.push(`${what}: ${hit()}`);
    else if (!clear(from, to) && !(clear(from, home) && clear(home, to))) problems.push(`${what}: something is in the way`);
    return to;
  };
  for (const p of cfg.presets || []) move(`pose "${p.label}"`, home, p.values);
  let at = home;
  const steps = motionSteps(cfg);
  steps.forEach((s, i) => { at = move(`motion step ${i + 1}`, at, s.values); });

  if (problems.length) fails++;
  console.log(`${problems.length ? 'FAIL' : 'PASS'} ${slug}: ${(cfg.presets || []).length} poses, ${steps.length} motion steps${problems.map((p) => `\n     ${p}`).join('')}`);
}
console.log(fails ? `${fails} robot(s) with a problem.` : 'All poses and motions are clear.');
process.exit(fails ? 1 : 0);
