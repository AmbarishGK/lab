// Checks the camera view (assets/js/stereo-math.js and stereo.js) on every robot page that has one.
// Usage (from this folder, after `npm install`): node check-stereo.mjs [robot ...]     Exits with 1 when a check fails.
//
// The math, with a wall and a pole in front of a camera pair:
//   shift    the depth of a wall is right, and its error is as large as errorAt() says.
//   shadow   the strip next to a near pole that only one camera sees has no depth, and is as wide as geometry says.
// Then each robot with a `cameras` list in its config.js, with its real model at the start pose:
//   frame    the camera's parent link is the same frame as in the maker's file the mount numbers come from (FRAMES below).
//   place    both cameras are above the floor, the right distance apart, and look the way config.js says (LOOKS below).
//   depth    the first hits are where three.js's own ray test finds them, and most of the picture has depth.
//   points   every point is on something: as far from the true spot as the error allows, and no farther.
//   room     (robots without a LiDAR, which check-lidar.mjs does not see) nothing in the room is inside the robot, and
//            its steps look right (check-walk.mjs).
//   panel    the panel opens, works out a depth picture and then stops; a joint move starts a new one; Hide cleans up.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DOMParser, parseHTML } from 'linkedom';
import { checkWalk } from './check-walk.mjs';

// urdf-loader reads the URDF text with the browser's DOMParser; linkedom gives Node the same thing.
const probe = new DOMParser().parseFromString('<a/>', 'text/xml');
globalThis.DOMParser = DOMParser;
globalThis.Document = probe.constructor;
globalThis.Element = probe.documentElement.constructor;
globalThis.self = globalThis;

const lab = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (file) => import(pathToFileURL(path.join(lab, file)));
const V = await load('vendor/lab-vendor.min.js');
const S = await load('assets/js/lidar-scan.js');
const M = await load('assets/js/stereo-math.js');
const { ROOM_SHAPES } = await load('assets/js/room.js');
const { bodyPoints } = await load('assets/js/viewer-body.js');

// Joint origins (xyz, meters) in the maker's file the mount numbers come from. If the lab model has the same ones on the
// camera's parent link (or on the way to it), the mount numbers can be used as they are.
const FRAMES = {
  stretch3: { file: 'hello-robot stretch_urdf SE3 (sg3 tool)', joints: { joint_head_tilt: [-0.0013, 0.0277625, -0.0533108], joint_gripper_finger_left_open: null } },
  g1: { file: 'unitree_ros g1_29dof_rev_1_0.urdf', joints: { left_shoulder_pitch_joint: [0.0039563, 0.10022, 0.24778], right_shoulder_pitch_joint: [0.0039563, -0.10021, 0.24778] } },
  h1: { file: 'unitree_ros h1.urdf', joints: { left_shoulder_pitch: [0.0055, 0.15535, 0.42999], right_shoulder_pitch: [0.0055, -0.15535, 0.42999] } },
  h2: { file: 'unitree_ros H2.urdf', joints: { head_yaw_joint: [0, 0.0189, 0.1335], camera: [0.08667, 0.03, 0.0099] } },
  r1: { file: 'unitree_ros R1.urdf', joints: { head_yaw_joint: [0.0010126, -0.03155, 0.1165], camera_joint: [0.066971, 0, -0.021637] } },
  'r1-d': { file: 'unitree_ros R1.urdf (the same head)', joints: { head_pitch_joint: [-0.006, 0.03155, 0.255], head_yaw_joint: [0.0010126, -0.03155, 0.1165] } },
  turtlebot4: { file: 'turtlebot4 oakd.urdf.xacro and turtlebot4.urdf.xacro (standard)', joints: { shell_link_joint: [0, 0, 0.0942], oakd_camera_bracket_joint: [-0.118, 0, 0.05257], oakd_joint: [0.0584, 0, 0.09676] } },
  'rosbot-xl': { file: 'rosbot_ros config/rosbot_xl/autonomy.yaml', joints: { body_to_cover_joint: [0, 0, 0.08345], cover_to_camera_mount_bot_joint: [-0.1, 0, 0], oak_mount_joint: [-0.0129, 0.035, 0.0152], oak_center_joint: [0.0229, 0, 0.0048] } },
  'rb-watcher': { file: 'robotnik_description rbwatcher.urdf.xacro', joints: { front_rgbd_camera_base_joint: [0.29881, 0, 0.15243], front_rgbd_camera_joint: [0.01, 0.02, 0] } },
  apollo: { file: 'MuJoCo Menagerie apptronik_apollo.xml', joints: { torso_yaw: [0.03, 0, 0.03125] } },
  aloha: { file: 'MuJoCo Menagerie aloha.xml', joints: { mount_joint_left_base_link: [-0.469, -0.019, 0.02], left_wrist_rotate: [0.069744, 0, 0], right_wrist_rotate: [0.069744, 0, 0] } },
  openarm: { file: 'openarm_description v2.0 example/v2.urdf', joints: { openarm_body_camera_mount_point_joint: [0.03, 0, 0.743], openarm_body_zed_support_camera_mount_point_joint: [0.026309, 0.00869, 0.065829], openarm_body_zed_mount_joint: [0.001192, -0.007723, 0.000087] } },
};
// Which way each camera looks at the start pose, seen from the robot: degrees to the left of straight ahead, and degrees down.
const LOOKS = {
  stretch3: { head: [0, 0], gripper: [-90, 10] }, g1: { head: [0, 47.6] }, h1: { head: [0, 50.8] }, h2: { head: [0, 0] }, r1: { head: [0, 20] }, 'r1-d': { head: [0, 20] },
  turtlebot4: { front: [0, 0] }, 'rosbot-xl': { front: [0, 0] }, 'rb-watcher': { front: [0, 0] },
  apollo: { front: [0, 60], rear: [180, 60] }, aloha: { left: [0, null], right: [180, null], overhead: [90, 65], low: [90, -5.5] }, openarm: { body: [0, 62] },
};

let fails = 0;
const report = (ok, text) => { if (!ok) fails++; console.log(`  ${ok ? 'PASS' : 'FAIL'} ${text}`); };
const DEG = Math.PI / 180;
const floorFromWorld = new V.Matrix4().makeRotationX(Math.PI / 2);
const run = (...args) => { const job = M.createDepthJob(...args); while (!job.step(1000)); return job; };

// ---------- the math ----------
{
  console.log('math');
  const c = { xyz: [0, 0, 100], rpy: [0, 0, 0], view: [87, 58], second: [0, -0.05, 0], pixels: 848, near: 0.2, far: 10 };
  const { first, second } = M.eyePoses(c);
  const w = 160, h = 94;
  const wall = { shape: 'box', x: 3.05, y: 0, z: 90, sx: 0.1, sy: 20, sz: 20, id: 1 }; // its face is 3 m away, and the floor is far down
  const flat = run(c, w, h, { first, second }, [], [wall]);
  let n = 0, sum = 0, squares = 0;
  for (const z of flat.depth) if (z) { n++; sum += z - 3; squares += (z - 3) ** 2; }
  const spread = Math.sqrt(squares / n), want = M.errorAt(c, 3);
  report(Math.abs(sum / n) < want / 5 && Math.abs(spread / want - 1) < 0.1, `shift: a wall at 3 m comes out at ${(3 + sum / n).toFixed(3)} m, ${(spread * 1000).toFixed(0)} mm rough (the formula says ${(want * 1000).toFixed(0)} mm)`);
  report(Math.abs(M.shiftAt(c, 3) - (424 / Math.tan(43.5 * DEG)) * 0.05 / 3) < 1e-9, `shift: ${M.shiftAt(c, 3).toFixed(2)} pixels at 3 m`);

  const pole = { shape: 'pole', x: 1, y: 0, z: 90, r: 0.1, h: 20, id: 2 };
  const job = run(c, w, h, { first, second }, [], [wall, pole]);
  const row = 40, at = (i) => row * w + i;
  let empty = 0, left = 0;
  const from = Math.round(w * 0.05); // the edge of the picture has no depth either: the second camera does not reach it
  for (let i = from; i < w; i++) if (!job.depth[at(i)]) { empty++; if (job.truth[at(i)] > 2 && i < w / 2) left++; }
  // The gap is on the wall, on the left of the pole: baseline x (1/near - 1/far) as a part of the picture.
  const gap = (0.05 * (1 / Math.sqrt(1 - 0.01) - 1 / 3)) / 2 / M.halfSize(c).w * w;
  report(Math.abs(left - gap) <= 1.5 && empty - left <= 1, `shadow: ${left} pixels without depth to the left of a pole, geometry says ${gap.toFixed(1)}, and ${empty - left} elsewhere in that row`);
}

async function loadRobot(cfgFile, cfg) {
  const urdfPath = path.resolve(path.dirname(cfgFile), cfg.urdf);
  const gltf = new V.GLTFLoader();
  gltf.setMeshoptDecoder(V.MeshoptDecoder);
  await V.MeshoptDecoder.ready;
  const loader = new V.URDFLoader();
  loader.parseCollision = false;
  const pending = [];
  loader.loadMeshCb = (p, _m, _mat, done) => {
    const buf = fs.readFileSync(path.resolve(path.dirname(urdfPath), p));
    pending.push(new Promise((resolve) => gltf.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', (g) => {
      g.scene.traverse((m) => { if (m.isMesh) m.material = new V.MeshStandardMaterial({ side: 2 }); }); // both sides, as the scan does
      done(g.scene); resolve();
    }, (err) => { done(null, err); resolve(); })));
  };
  loader.workingPath = path.dirname(urdfPath) + '/';
  const robot = loader.parse(fs.readFileSync(urdfPath, 'utf8'));
  await Promise.all(pending);
  for (const [n, v] of Object.entries(cfg.home || {})) robot.setJointValue(n, v);
  const scene = new V.Scene(), holder = new V.Group();
  holder.rotation.x = -Math.PI / 2;
  holder.add(robot);
  scene.add(holder);
  holder.updateMatrixWorld(true);
  holder.position.y -= new V.Box3().setFromObject(holder).min.y;
  scene.updateMatrixWorld(true);
  return { robot, scene, holder };
}

// ---------- the robots ----------
const only = process.argv.slice(2);
for (const slug of fs.readdirSync(path.join(lab, 'robots')).sort()) {
  const cfgFile = path.join(lab, 'robots', slug, 'config.js');
  const cfg = (await import(pathToFileURL(cfgFile))).default;
  if (!cfg.cameras || (only.length && !only.includes(slug))) continue;
  console.log(slug);
  const { robot, scene, holder } = await loadRobot(cfgFile, cfg);
  const shapes = (cfg.room.shapes || ROOM_SHAPES).map((sh, i) => ({ ...sh, id: i + 1 }));

  // frame
  const f = FRAMES[slug];
  if (!f) report(false, 'no frame check in FRAMES for this robot');
  else {
    const off = Object.entries(f.joints).filter(([, want]) => want).map(([j, want]) => [j, robot.joints[j] && robot.joints[j].position.toArray(), want])
      .filter(([, got, want]) => !got || got.some((v, i) => Math.abs(v - want[i]) > 0.001));
    report(!off.length, `frame: ${Object.keys(f.joints).length} joints sit where ${f.file} has them${off.map(([j, got, want]) => `; ${j} is at ${got}, not ${want}`).join('')}`);
  }

  if (!cfg.lidar) {
    const body = new V.Box3().setFromObject(robot).applyMatrix4(floorFromWorld);
    // Things on a table may be under an arm, so there the robot's points are tested and not the box around it.
    const cloud = cfg.room.shapes ? bodyPoints(robot, holder) : null;
    const inside = shapes.filter((sh) => {
      const [hx, hy] = sh.shape === 'box' ? [sh.sx / 2, sh.sy / 2] : [sh.r, sh.r];
      if (!cloud) return sh.x + hx > body.min.x && sh.x - hx < body.max.x && sh.y + hy > body.min.y && sh.y - hy < body.max.y;
      for (let i = 0; i < cloud.length; i += 3) if (Math.abs(cloud[i] - sh.x) < hx && Math.abs(cloud[i + 1] - sh.y) < hy && cloud[i + 2] < (sh.shape === 'ball' ? 2 * sh.r : sh.sz || sh.h)) return true;
      return false;
    });
    report(!inside.length, `room: ${inside.length} of ${shapes.length} shapes touch the robot`);
    checkWalk({ robot, scene, holder, cfg, report, homePose: Object.fromEntries(Object.keys(robot.joints).map((n) => [n, robot.joints[n].angle])) });
  }

  for (const c of cfg.cameras) {
    const link = robot.links[c.parent];
    if (!link) { report(false, `${c.id}: no link named "${c.parent}"`); continue; }
    const at = new V.Matrix4().multiplyMatrices(floorFromWorld, link.matrixWorld), poses = M.eyePoses(c);
    const eyes = { first: at.clone().multiply(poses.first), second: at.clone().multiply(poses.second) };
    const a = eyes.first.elements, b = eyes.second.elements;

    // place
    const apart = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]);
    const left = Math.atan2(a[1], a[0]) / DEG, down = Math.asin(-a[2]) / DEG, look = (LOOKS[slug] || {})[c.id];
    const turn = (d) => Math.abs(((d % 360) + 540) % 360 - 180);
    const ok = look && turn(left - look[0]) < 1.5 && (look[1] === null || Math.abs(down - look[1]) < 1);
    report(ok && Math.abs(apart - M.baseline(c)) < 1e-6 && a[14] > 0.03 && a[10] > 0, `${c.id}: ${(a[14] * 100).toFixed(1)} cm up, ${(apart * 1000).toFixed(0)} mm apart, looks ${left.toFixed(0)}° to the left and ${down.toFixed(1)}° down, picture upright`);

    // depth
    const skip = [c.parent, ...(c.skip || [])].map((name) => robot.links[name]);
    if (skip.includes(undefined)) report(false, `${c.id}: a link in \`skip\` is not in the URDF`);
    const meshes = [];
    robot.traverse((m) => { if (!m.isMesh) return; let n = m.parent; while (n && !n.isURDFLink) n = n.parent; if (!skip.includes(n)) meshes.push(m); });
    const parts = meshes.map((m) => ({ groups: S.meshGroups(m), toFloor: new V.Matrix4().multiplyMatrices(floorFromWorld, m.matrixWorld) }));
    const size = M.halfSize(c), w = Math.round(120 * Math.min(1, size.w / size.h)), h = Math.round(120 * Math.min(1, size.h / size.w));
    const t0 = performance.now();
    const job = run(c, w, h, eyes, parts, shapes);
    const ms = performance.now() - t0;
    const caster = new V.Raycaster(), worldFromFloor = floorFromWorld.clone().invert();
    const from = new V.Vector3(a[12], a[13], a[14]).applyMatrix4(worldFromFloor);
    let same = 0, other = 0, onRobot = 0;
    for (let k = 0; k < w * h; k += 61) {
      const local = new V.Vector3(1, -(((k % w) + 0.5) / w * 2 - 1) * size.w, -((Math.floor(k / w) + 0.5) / h * 2 - 1) * size.h);
      const long = local.length(), dir = local.normalize().transformDirection(eyes.first);
      // three.js for the robot; the scan's own shapes (checked in check-lidar.mjs) for the room and the floor.
      caster.set(from, dir.clone().transformDirection(worldFromFloor));
      const robotHit = caster.intersectObjects(meshes, false)[0];
      const one = new Float32Array(4);
      const roomHit = S.scan(Float32Array.of(dir.x, dir.y, dir.z), new V.Matrix4().makeTranslation(a[12], a[13], a[14]), [], shapes, { range: Infinity, blind: 0 }, one)
        ? Math.hypot(one[0] - a[12], one[1] - a[13], one[2] - a[14]) : Infinity;
      const want = Math.min(robotHit ? robotHit.distance : Infinity, roomHit) / long;
      if (robotHit && robotHit.distance < roomHit) onRobot++;
      if (want === Infinity ? job.truth[k] === 0 : Math.abs(job.truth[k] - want) < 1e-3 * Math.max(1, want)) same++; else other++;
    }
    let filled = 0, bad = 0;
    for (let k = 0; k < w * h; k++) {
      if (!job.depth[k]) continue;
      filled++;
      if (Math.abs(job.depth[k] - job.truth[k]) > 6 * M.errorAt(c, job.truth[k]) + 1e-4) bad++;
    }
    report(other === 0, `${c.id}: ${same} of ${same + other} rays end where three.js finds them (${onRobot} on the robot)`);
    report(filled > w * h * 0.25 && bad === 0, `${c.id}: ${Math.round((filled / w / h) * 100)}% of the picture has depth, ${bad} points too far off`);
    console.log(`  INFO ${c.id}: ${ms.toFixed(0)} ms for a phone's depth picture (${w} by ${h}) here`);
  }

  // panel: in a fake page, with a small stand-in for the viewer and for the browser's 2D canvas.
  const { document, window } = parseHTML('<!doctype html><html><body><div id="p"></div></body></html>');
  window.HTMLCanvasElement.prototype.getContext = function () {
    const image = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    return (this.fake ??= { canvas: this, fillRect() {}, clearRect() {}, drawImage() {}, putImageData() {}, createImageData: image, getImageData: (x, y, w, h) => image(w, h) });
  };
  globalThis.document = document;
  globalThis.window = Object.assign(window, { matchMedia: () => ({ matches: true }) });
  globalThis.MutationObserver = class { observe() {} };
  const { openStereo } = await load('assets/js/stereo.js');
  const seen = { robot: true, look: 0, pictures: 0 };
  const frames = [];
  let wanted = false, flip;
  const names = Object.keys(robot.joints).filter((n) => robot.joints[n].jointType !== 'fixed' && cfg.joints[n]);
  const viewer = {
    robot, scene, room: { shapes, onChange() {}, addSwitch(label, run) { const el = document.createElement('div'), input = { checked: true }; flip = () => { input.checked = !input.checked; run(); }; return { el, input }; } }, jointNames: () => names, place: () => ({ x: 0, y: 0, turn: 0 }),
    onFrame: (fn) => frames.push(fn), redraw: () => { wanted = true; }, showRobot: (on) => { seen.robot = on; }, sensorLook: (light) => { seen.look = light; },
    asSeen: (fn) => fn(), drawInto: () => { seen.pictures++; },
  };
  const panel = document.getElementById('p');
  const api = openStereo(viewer, panel, cfg.cameras);
  const count = () => scene.getObjectByName('stereo').children[0].geometry.drawRange.count;
  // Frames as the page draws them, until nothing asks for one any more.
  const settle = async () => {
    for (let quiet = 0, i = 0; (wanted || quiet < 40 || /Working/.test(panel.querySelector('.stereo-spot').textContent)) && i < 4000; i++) {
      if (wanted) { wanted = false; quiet = 0; scene.updateMatrixWorld(true); frames.forEach((fn) => fn()); } else quiet++;
      await new Promise((res) => setTimeout(res, 3));
    }
    return !wanted;
  };
  for (const c of cfg.cameras) {
    api.choose(c.id);
    const stopped = await settle();
    const text = panel.querySelector('.stereo-spot').textContent;
    report(stopped && count() > 2000 && /At the ring|No depth at the ring/.test(text), `panel: ${c.label} gives ${count()} points and then stops. "${text.split('.')[0]}..."`);
  }
  const drawn = seen.pictures, joint = names[0], was = robot.joints[joint].angle;
  robot.setJointValue(joint, was + 0.1);
  viewer.redraw();
  await settle();
  report(seen.pictures > drawn, `panel: new pictures after ${joint} moves`);
  robot.setJointValue(joint, was);
  const dots = scene.getObjectByName('stereo').children[0], dark = seen.look;
  flip();
  report(dark > 0 && dots.visible === false && seen.look === 0, 'panel: Point cloud off takes the points and the dark look away');
  flip();
  api.hide();
  report(!scene.getObjectByName('stereo').visible && !seen.look && seen.robot, 'panel: Hide takes the points away and brings the normal view back');
  delete globalThis.document; delete globalThis.window; delete globalThis.MutationObserver;
}
console.log(fails ? `${fails} check(s) failed.` : 'All camera checks pass.');
process.exit(fails ? 1 : 0);
