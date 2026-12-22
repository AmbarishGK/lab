// Checks the LiDAR view (assets/js/lidar-scan.js and lidar.js) on every robot page that has one.
// Usage (from this folder, after `npm install`): node check-lidar.mjs      Exits with 1 when a check fails.
//
// For each robot with a `lidar` entry in its config.js, it loads the real model (URDF and meshes)
// at its start pose, as the page does, and checks:
//   frame    the lab model's parent link is the same frame as in the maker's file the mount numbers
//            come from: a few joint origins on that link are compared with the maker's numbers (FRAMES below).
//   rays     every hit is inside the sensor's field of view, past its blind zone and inside its range.
//   2D       a 2D sensor's hits are all at the sensor's height.
//   shadow   no dot lands on the floor behind a wall (where the wall blocks the sensor's line of sight).
//   box      a box put straight in front of the sensor, at the sensor's height, is hit at the right distance.
//   panel    the panel opens, adds, moves and removes obstacles, and draws dots (in a fake page).
//   time     how long one scan takes here, on a computer grid and a phone grid (for information).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DOMParser, parseHTML } from 'linkedom';

// urdf-loader reads the URDF text with the browser's DOMParser; linkedom gives Node the same thing.
const probe = new DOMParser().parseFromString('<a/>', 'text/xml');
globalThis.DOMParser = DOMParser;
globalThis.Document = probe.constructor;
globalThis.Element = probe.documentElement.constructor;
globalThis.self = globalThis;

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(here, '..');
const V = await import(pathToFileURL(path.join(lab, 'vendor/lab-vendor.min.js')));
const S = await import(pathToFileURL(path.join(lab, 'assets/js/lidar-scan.js')));

// Joint origins (xyz, meters) on the sensor's parent link in the maker's file the mount numbers come from.
// If the lab model's numbers match, the mount numbers can be used as they are.
const FRAMES = {
  go2: { file: 'unitree_ros robots/go2_description/urdf/go2_description.urdf', joints: { FL_hip_joint: [0.1934, 0.0465, 0], RR_hip_joint: [-0.1934, -0.0465, 0] } },
  // The lab H1 (from MuJoCo Menagerie) names its joints without "_joint" at the end.
  h1: { file: 'unitree_ros robots/h1_description/urdf/h1.urdf', joints: { left_shoulder_pitch: [0.0055, 0.15535, 0.42999], right_shoulder_pitch: [0.0055, -0.15535, 0.42999] } },
  stretch3: { file: 'hello-robot stretch_urdf SE3 stretch_description_SE3_eoa_wrist_dw3_tool_sg3.urdf', joints: { joint_right_wheel: [0, -0.17035, 0.0508], joint_left_wheel: [0, 0.17035, 0.0508] } },
};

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
      g.scene.traverse((m) => { if (m.isMesh) m.material = new V.MeshStandardMaterial(); });
      done(g.scene); resolve();
    }, (err) => { done(null, err); resolve(); })));
  };
  loader.workingPath = path.dirname(urdfPath) + '/';
  const robot = loader.parse(fs.readFileSync(urdfPath, 'utf8'));
  await Promise.all(pending);
  for (const [n, v] of Object.entries(cfg.home || {})) robot.setJointValue(n, v);
  // The page's stage: the robot in a Y-up holder, standing on the floor (viewer-stage.js frameRobot).
  const scene = new V.Scene(), holder = new V.Group();
  holder.rotation.x = -Math.PI / 2;
  holder.add(robot);
  scene.add(holder);
  holder.updateMatrixWorld(true);
  holder.position.y -= new V.Box3().setFromObject(holder).min.y;
  scene.updateMatrixWorld(true);
  return { robot, scene };
}

let fails = 0;
const report = (ok, text) => { if (!ok) fails++; console.log(`  ${ok ? 'PASS' : 'FAIL'} ${text}`); };
const floorFromWorld = new V.Matrix4().makeRotationX(Math.PI / 2);

for (const slug of fs.readdirSync(path.join(lab, 'robots')).sort()) {
  const cfgFile = path.join(lab, 'robots', slug, 'config.js');
  const cfg = (await import(pathToFileURL(cfgFile))).default;
  if (!cfg.lidar) continue;
  const s = cfg.lidar;
  console.log(`${slug}: ${s.name}`);
  const { robot, scene } = await loadRobot(cfgFile, cfg);
  const link = robot.links[s.parent];
  if (!link) { report(false, `no link named "${s.parent}"`); continue; }

  // frame
  const f = FRAMES[slug];
  if (!f) report(false, 'no frame check in FRAMES for this robot');
  else {
    for (const [j, want] of Object.entries(f.joints)) {
      const joint = robot.joints[j];
      const got = joint ? joint.position.toArray() : null;
      const ok = got && joint.parent === link && got.every((v, i) => Math.abs(v - want[i]) < 0.001);
      report(ok, `frame: ${j} at ${got ? got.map((v) => v.toFixed(4)).join(', ') : 'missing'}, maker (${f.file}) ${want.join(', ')}`);
    }
  }

  // Parts the sensor can see (every mesh except those on its own link), as lidar.js picks them.
  const onLink = (m) => { for (let n = m.parent; n; n = n.parent) if (n.isURDFLink) return n === link; return false; };
  const meshes = [];
  robot.traverse((m) => { if (m.isMesh && !onLink(m)) meshes.push(m); });
  const groups = meshes.map((m) => S.meshGroups(m));
  const parts = groups.map((g) => ({ groups: g, toFloor: new V.Matrix4().multiplyMatrices(floorFromWorld, g.mesh.matrixWorld) }));
  const sensor = new V.Matrix4().multiplyMatrices(floorFromWorld, link.matrixWorld).multiply(S.mountMatrix(s));
  const toSensor = sensor.clone().invert();
  const origin = new V.Vector3().setFromMatrixPosition(sensor);
  console.log(`  INFO sensor ${(origin.z * 100).toFixed(1)} cm above the floor, ${(origin.x * 100).toFixed(1)} cm in front of the base`);

  // rays: run one scan with two obstacles, then check every hit in the sensor's own frame.
  const obstacles = [{ shape: 'box', x: 1.5, y: 0, sx: 0.5, sy: 0.5, sz: 0.5 }, { shape: 'pole', x: 1, y: 0.8, r: 0.05, h: 1.5 }];
  for (const phone of [false, true]) {
    const dirs = S.sensorRays(s, phone);
    const out = new Float32Array((dirs.length / 3) * 4);
    let n = 0, ms = Infinity;
    for (let rep = 0; rep < 3; rep++) { // the first run warms up the JavaScript engine
      const t0 = performance.now();
      n = S.scan(dirs, sensor, parts, obstacles, s, out);
      ms = Math.min(ms, performance.now() - t0);
    }
    const kinds = [0, 0, 0];
    let bad = 0, off2d = 0;
    const p = new V.Vector3();
    for (let i = 0; i < n; i++) {
      kinds[out[i * 4 + 3]]++;
      p.set(out[i * 4], out[i * 4 + 1], out[i * 4 + 2]).applyMatrix4(toSensor);
      const d = p.length(), el = Math.asin(p.z / d) / (Math.PI / 180);
      if (d < s.blind - 1e-4 || d > s.range + 1e-4 || el < s.vFov[0] - 0.01 || el > s.vFov[1] + 0.01) bad++;
      if (s.vFov[0] === s.vFov[1] && Math.abs(out[i * 4 + 2] - origin.z) > 0.001) off2d++;
    }
    const grid = phone ? 'phone' : 'computer';
    report(bad === 0, `rays (${grid} grid): ${n} of ${dirs.length / 3} hit something (robot ${kinds[S.HIT_ROBOT]}, obstacles ${kinds[S.HIT_OBSTACLE]}, floor ${kinds[S.HIT_FLOOR]}), ${bad} outside the field of view, blind zone or range`);
    if (s.vFov[0] === s.vFov[1]) report(off2d === 0, `2D (${grid} grid): ${off2d} hits off the sensor's height`);
    console.log(`  INFO time (${grid} grid): ${ms.toFixed(1)} ms per scan here`);
  }

  // shadow: a 1 m high wall 1.5 m to the right, 2 m long. A floor dot past it whose line of sight
  // crosses the wall's face would mean a ray went through the wall.
  {
    const wall = { shape: 'box', x: origin.x, y: origin.y - 1.5, sx: 2, sy: 0.1, sz: 1 };
    const dirs = S.sensorRays(s, false);
    const out = new Float32Array((dirs.length / 3) * 4);
    const face = wall.y + wall.sy / 2; // the side facing the sensor
    // Count floor dots past the wall whose line of sight crosses its face.
    const crossing = (obs) => {
      const n = S.scan(dirs, sensor, parts, obs, s, out);
      let c = 0;
      for (let i = 0; i < n; i++) {
        if (out[i * 4 + 3] !== S.HIT_FLOOR || out[i * 4 + 1] > face - 0.06) continue;
        const u = (origin.y - face) / (origin.y - out[i * 4 + 1]);
        const cx = origin.x + u * (out[i * 4] - origin.x), cz = origin.z + u * (out[i * 4 + 2] - origin.z);
        if (Math.abs(cx - wall.x) < wall.sx / 2 - 0.01 && cz < wall.sz - 0.01) c++;
      }
      return c;
    };
    const through = crossing([wall]), without = crossing([]);
    report(through === 0, `shadow: ${through} floor dots seen through a wall (${without} land there with no wall, so the check can see a mistake${without ? '' : '; this sensor does not reach that floor'})`);
  }

  // box: straight in front of the sensor (along its own x, flattened to the floor), at its height.
  const fwd = new V.Vector3(1, 0, 0).transformDirection(sensor);
  fwd.z = 0; fwd.normalize();
  const dist = 1.2, half = 0.15;
  const c = origin.clone().addScaledVector(fwd, dist + half);
  const box = { shape: 'box', x: c.x, y: c.y, sx: 0.3, sy: 0.3, sz: origin.z + 0.3 };
  // One ray, aimed at the box's near face, in the sensor's frame.
  const aim = fwd.clone().transformDirection(toSensor);
  const one = new Float32Array(4);
  const hits = S.scan(Float32Array.of(aim.x, aim.y, aim.z), sensor, [], [box], s, one);
  const got = hits ? Math.hypot(one[0] - origin.x, one[1] - origin.y, one[2] - origin.z) : NaN;
  const want = dist; // fwd is along the floor frame's x axis for these robots (to within 0.1%), so the near face is `dist` away
  if (Math.abs(fwd.y) > 1e-3) report(false, 'box: the sensor does not face along x, so this check does not apply');
  report(Math.abs(got - want) < 0.002, `box: hit at ${got.toFixed(3)} m, geometry says ${want.toFixed(3)} m`);

  // panel: open it in a fake page with a small stand-in for the viewer.
  const { document, window } = parseHTML('<!doctype html><html><body><div id="p"></div></body></html>');
  globalThis.document = document;
  globalThis.window = Object.assign(window, { matchMedia: () => ({ matches: false }) });
  const L = await import(pathToFileURL(path.join(lab, 'assets/js/lidar.js')));
  const frameFns = [];
  const viewer = {
    robot, scene,
    jointNames: () => Object.keys(robot.joints).filter((n) => robot.joints[n].jointType !== 'fixed'),
    onFrame: (fn) => frameFns.push(fn),
    render: () => {},
  };
  const panel = document.getElementById('p');
  const api = L.openLidar(viewer, panel, s);
  for (let i = 0; i < 100 && !/rays hit/.test(panel.querySelector('.lidar-result').textContent); i++) await new Promise((r) => setTimeout(r, 20));
  const text = () => panel.querySelector('.lidar-result').textContent;
  const rows = () => panel.querySelectorAll('.lidar-list li').length;
  const first = text();
  const startRows = rows();
  panel.querySelector('[data-add="box"]').dispatchEvent(new window.Event('click'));
  const added = rows();
  const slider = panel.querySelector('.lidar-list li input[data-axis="x"]');
  slider.value = '-2'; slider.dispatchEvent(new window.Event('input'));
  panel.querySelector('.lidar-list li [data-remove]').dispatchEvent(new window.Event('click'));
  const removed = rows();
  // moves: after a joint moves (and the 1/10 s wait), the next frame scans again.
  const dotsPos = () => scene.getObjectByName('lidar').children[0].geometry.attributes.position.version;
  const movable = viewer.jointNames()[0], before = text(), v0 = dotsPos();
  robot.setJointValue(movable, robot.joints[movable].angle + 0.2);
  await new Promise((r) => setTimeout(r, 150));
  frameFns.forEach((fn) => fn());
  const rescanned = dotsPos() > v0;
  report(rescanned, `moves: scan runs again after ${movable} moves ("${before}" then "${text()}")`);
  api.hide();
  const group = scene.getObjectByName('lidar');
  report(/rays hit/.test(first) && startRows === 3 && added === 4 && removed === 3 && group && !group.visible,
    `panel: "${first}", obstacles ${startRows} -> add ${added} -> remove ${removed}, hidden after Hide`);
  delete globalThis.document; delete globalThis.window;
}
console.log(fails ? `${fails} check(s) failed.` : 'All LiDAR checks pass.');
process.exit(fails ? 1 : 0);
