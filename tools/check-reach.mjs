// Checks the reach view (assets/js/reach.js) on every robot page that has one.
// Usage (from this folder, after `npm install`): node check-reach.mjs      Exits with 1 when a check fails.
//
// For each arm it runs the same code the page runs and prints:
//   reach  farthest the tip got from the base joint's axis, next to the maker's published reach.
//          Makers measure reach from slightly different points (some to the wrist, some to the
//          tool flange), so this only checks that the model is in the right range: within 15%.
//          It catches big mistakes (a wrong unit, a missing link), not small ones.
//   noise  two runs with different random numbers, nothing locked: share of cubes in one run
//          that the other run missed. This is the error floor for the "% lost" number on the page.
//          It must stay under reach.js NOISE_PCT, the error the page tells visitors about.
//   locks  "% lost" for locking the base joint, and for locking the last wrist joint.
//          Locking the last wrist joint only turns the tip in place, so it should lose ~0%.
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

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(here, '..');
const { URDFLoader } = await import(pathToFileURL(path.join(lab, 'vendor/lab-vendor.min.js')));
const R = await import(pathToFileURL(path.join(lab, 'assets/js/reach.js')));

// Makers' published reach, in meters, with where the number comes from.
// Robots with no published reach number are left out of the range check.
const MAKER_REACH = {
  ur5e: [0.850, 'https://www.universal-robots.com/manuals/latest/en/datasheets/ur5e/'],
  panda: [0.855, 'Franka Emika Panda datasheet (2018): "maximum reach 855 mm"'],
  iiwa14: [0.820, 'https://www.kuka.com/en-de/products/robot-systems/industrial-robots/lbr-iiwa (LBR iiwa 14 R820)'],
  // I2RT's "max. workspace range". The tip here (link_6) is 147 mm before the ends of the fingers.
  yam: [0.750 - 0.147, 'https://i2rt.com/products/yam-6-dof-arm'],
  xarm7: [0.700, 'https://www.shop.ufactory.cc/products/xarm-7'],
  piper: [0.626, 'https://global.agilex.ai/products/piper'],
  wx250s: [0.650, 'https://docs.trossenrobotics.com/interbotix_xsarms_docs/specifications/wx250s.html'],
  aloha: [0.750, 'https://docs.trossenrobotics.com/interbotix_xsarms_docs/specifications/vx300s.html (each ALOHA 2 arm is a ViperX 300 6DOF)'],
  // Seeed measures to the fingers. The tip here (link6) is 124 mm before them.
  'rebot-b601': [0.754 - 0.124, 'https://github.com/Seeed-Projects/reBot-DevArm README, B601-RS: "Max Reach 754 mm"'],
  ar4: [0.629, 'https://www.anninrobotics.com: reach 24.75 in (the page is about the newer mk5)'],
};

let fails = 0;
const pct = (x) => `${(100 * x).toFixed(1)}%`;
for (const slug of fs.readdirSync(path.join(lab, 'robots')).sort()) {
  const cfgFile = path.join(lab, 'robots', slug, 'config.js');
  const cfg = (await import(pathToFileURL(cfgFile))).default;
  if (!cfg.reach) continue;
  const urdfPath = path.resolve(path.dirname(cfgFile), cfg.urdf);
  const loader = new URDFLoader();
  loader.parseCollision = false;
  loader.loadMeshCb = (_p, _m, _mat, done) => done(null); // meshes are not needed for the math
  const robot = loader.parse(fs.readFileSync(urdfPath, 'utf8'));

  // The sliders: every moving joint that does not follow another one (same rule as the page).
  const sliders = [];
  robot.traverse((c) => { if (c.isURDFJoint && c.jointType !== 'fixed' && !c.isURDFMimicJoint && !c.mimicJoint) sliders.push(c.name); });
  const arm = R.armJoints(robot, cfg.reach.tip, sliders);

  // Start every joint at 0 (inside its limits), as the page does when nothing is set.
  for (const n of sliders) { const j = robot.joints[n]; robot.setJointValue(n, Math.min(j.limit.upper, Math.max(j.limit.lower, 0))); }
  robot.updateMatrixWorld(true);

  const base = await R.sampleReach(robot, cfg.reach.tip, arm);
  const baseCells = R.cellsOf(base);
  const lines = [];

  // reach, measured from the base joint's axis
  const j1 = robot.joints[arm[0]];
  const origin = j1.getWorldPosition(new (j1.position.constructor)());
  const axis = j1.axis.clone().transformDirection(j1.matrixWorld);
  const reach = R.farthestFromAxis(base, origin.toArray(), axis.toArray());
  if (MAKER_REACH[slug]) {
    const [maker, src] = MAKER_REACH[slug];
    const off = reach / maker - 1;
    const ok = Math.abs(off) <= 0.15;
    if (!ok) fails++;
    lines.push(`  ${ok ? 'PASS' : 'FAIL'} reach ${(reach * 1000).toFixed(0)} mm, maker ${(maker * 1000).toFixed(0)} mm (${off >= 0 ? '+' : ''}${pct(off)}) source: ${src}`);
  } else {
    lines.push(`  INFO reach ${(reach * 1000).toFixed(0)} mm (no published maker reach to compare)`);
  }

  // noise between two unlocked runs
  const again = R.cellsOf(await R.sampleReach(robot, cfg.reach.tip, arm, { seed: 999 }));
  const noise = R.lostCells(baseCells, again) / baseCells.size;
  const noiseOk = noise * 100 < R.NOISE_PCT;
  if (!noiseOk) fails++;
  lines.push(`  ${noiseOk ? 'PASS' : 'FAIL'} noise ${pct(noise)} of cubes differ between two unlocked runs (must be under ${R.NOISE_PCT}%)`);

  // lock the first and the last arm joint
  for (const locked of [arm[0], arm[arm.length - 1]]) {
    const now = R.cellsOf(await R.sampleReach(robot, cfg.reach.tip, arm.filter((n) => n !== locked)));
    lines.push(`  INFO lock ${locked}: ${pct(R.lostCells(baseCells, now) / baseCells.size)} lost`);
  }
  console.log(`${slug} (tip ${cfg.reach.tip}, ${arm.length} arm joints, ${baseCells.size} cubes)\n${lines.join('\n')}`);
}
console.log(fails ? `${fails} check(s) failed.` : 'All reach checks pass.');
process.exit(fails ? 1 : 0);
