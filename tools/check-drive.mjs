// Checks how the robots on wheels drive (assets/js/drive.js): the ones with `drive` under `room` in their config.js.
// Usage (from this folder, after `npm install`): node check-drive.mjs      Exits with 1 when a check fails.
//
//   place    each wheel stands where the robot's own URDF has it, and stands on the floor at its radius.
//   way      a positive angle rolls the wheel forward (an omni wheel: the way its `faces` says), and turns a steered wheel to the left.
//   roll     the robot drives forward, back, around, in a curve and (when it can) sideways. The spot where each wheel
//            touches the floor must not slip: not along the wheel (plain, steered, omni), not across it (steered), and not
//            along the axis of the roller that touches the floor (mecanum).
//   wait     steered wheels first turn to the new direction, and the robot waits for them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DOMParser } from 'linkedom';
import { canSlide, driveStep } from '../assets/js/drive.js';

// urdf-loader reads the URDF text with the browser's DOMParser; linkedom gives Node the same thing.
const probe = new DOMParser().parseFromString('<a/>', 'text/xml');
globalThis.DOMParser = DOMParser;
globalThis.Document = probe.constructor;
globalThis.Element = probe.documentElement.constructor;
globalThis.self = globalThis;

const robots = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../robots');
const { URDFLoader, Vector3 } = await import('../vendor/lab-vendor.min.js');

let fails = 0;
const report = (ok, text) => { if (!ok) fails++; console.log(`  ${ok ? 'PASS' : 'FAIL'} ${text}`); };
const DT = 0.002; // seconds: small steps, so a curve is nearly straight in each one

for (const slug of fs.readdirSync(robots).sort()) {
  const cfgFile = path.join(robots, slug, 'config.js');
  const cfg = (await import(pathToFileURL(cfgFile))).default;
  const drive = cfg.room && cfg.room.drive;
  if (!drive) continue;
  console.log(`${slug}: ${drive.wheels.length} wheels, ${drive.kind}`);
  const loader = new URDFLoader();
  loader.loadMeshCb = (_path, _manager, _material, done) => done(null); // only the joints matter here
  const robot = loader.parse(fs.readFileSync(path.resolve(path.dirname(cfgFile), cfg.urdf), 'utf8'));
  robot.updateMatrixWorld(true);

  // place and way: the robot's own frame has x to the front, y to the left and z up.
  let off = 0, wrongWay = 0;
  const heights = [];
  for (const w of drive.wheels) {
    const at = robot.joints[w.roll].getWorldPosition(new Vector3()), pivot = robot.joints[w.steer || w.roll].getWorldPosition(new Vector3());
    if (Math.hypot(pivot.x - w.x, pivot.y - w.y) > 1e-4 || (w.steer && Math.abs(at.y - pivot.y - w.side) > 1e-4)) off++;
    heights.push(at.z);
    const axis = (name) => robot.joints[name].axis.clone().transformDirection(robot.joints[name].matrixWorld);
    // A wheel rolls to the right of its axis, seen from above: straight ahead for an axis that points to the left.
    const faces = w.faces || 0, roll = axis(w.roll);
    if (roll.y * Math.cos(faces) - roll.x * Math.sin(faces) < 0.999 || (w.steer && axis(w.steer).z < 0.999)) wrongWay++;
  }
  const same = Math.max(...heights) - Math.min(...heights) < 1e-4;
  report(!off && same, `place: ${off} wheels away from their place in the URDF, and all at one height`);
  report(!wrongWay, `way: ${wrongWay} wheels turn the wrong way`);

  // roll
  const motions = { forward: [0.4, 0, 0], back: [-0.4, 0, 0], 'on the spot': [0, 0, 0.8], 'a curve': [0.4, 0, 0.5] };
  if (canSlide(drive)) Object.assign(motions, { sideways: [0, 0.4, 0], 'diagonal and turning': [0.3, -0.3, -0.5] });
  const pose = Object.fromEntries(drive.wheels.flatMap((w) => [w.roll, w.steer]).filter(Boolean).map((name) => [name, 0]));
  const wheelsOnFloor = (at) => drive.wheels.map((w) => {
    const steer = w.steer ? pose[w.steer] : 0, side = w.side || 0;
    const x = w.x - side * Math.sin(steer), y = w.y + side * Math.cos(steer), c = Math.cos(at.turn), s = Math.sin(at.turn);
    return { x: at.x + c * x - s * y, y: at.y + s * x + c * y, faces: at.turn + steer + (w.faces || 0) };
  });
  for (const [name, [forward, left, turn]] of Object.entries(motions)) {
    let at = { x: 0, y: 0, turn: 0 }, along = 0, across = 0, waited = 0;
    for (let t = 0; t < 1.5; t += DT) {
      const before = wheelsOnFloor(at), was = { ...pose };
      const { joints, ready } = driveStep(drive, pose, { forward, left, turn }, DT);
      Object.assign(pose, joints);
      if (ready) {
        const mid = at.turn + turn * DT / 2;
        at = { x: at.x + (forward * Math.cos(mid) - left * Math.sin(mid)) * DT, y: at.y + (forward * Math.sin(mid) + left * Math.cos(mid)) * DT, turn: at.turn + turn * DT };
      } else waited++;
      wheelsOnFloor(at).forEach((now, i) => {
        const w = drive.wheels[i], dx = now.x - before[i].x, dy = now.y - before[i].y, faces = (now.faces + before[i].faces) / 2;
        let rolled = pose[w.roll] - was[w.roll];
        rolled -= 2 * Math.PI * Math.round(rolled / (2 * Math.PI));
        const ahead = dx * Math.cos(faces) + dy * Math.sin(faces) - rolled * drive.radius, aside = -dx * Math.sin(faces) + dy * Math.cos(faces);
        // Slip in meters a second. A mecanum wheel's roller holds on along (1, grip) only.
        along = Math.max(along, Math.abs(drive.kind === 'mecanum' ? (ahead + w.grip * aside) / Math.SQRT2 : ahead) / DT);
        if (ready) across = Math.max(across, Math.abs(aside) / DT);
      });
    }
    const limit = 0.03; // steered wheels start to roll when they are 0.03 radians from their direction
    const ok = along < limit && (drive.kind !== 'steered' || across < limit) && Math.hypot(at.x, at.y, at.turn) > 0.3;
    report(ok, `roll: ${name}, slip along the wheels ${(along * 100).toFixed(1)} cm/s${drive.kind === 'mecanum' ? ' (along the roller)' : `, across them ${(across * 100).toFixed(1)} cm/s`}`);
    if (drive.kind === 'steered' && name !== 'forward' && name !== 'back') report(waited * DT > 0.05 && waited * DT < 0.7, `wait: the wheels take ${(waited * DT).toFixed(2)} s to turn first`);
  }
}
console.log(fails ? `${fails} check(s) failed.` : 'All driving checks pass.');
process.exit(fails ? 1 : 0);
