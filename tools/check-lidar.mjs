// Checks the LiDAR mode: the point cloud (assets/js/lidar-scan.js and lidar.js), the room and moving in it (room.js, move.js)
// on every robot page that has them.
// Usage (from this folder, after `npm install`): node check-lidar.mjs [robot ...]     Exits with 1 when a check fails.
//
// For each robot with a `lidar` entry in its config.js, it loads the real model (URDF and meshes)
// at its start pose, as the page does, and checks (up to `box` for each sensor, when it has two):
//   frame    the lab model's parent link is the same frame as in the maker's file the mount numbers
//            come from: a few joint origins on that link are compared with the maker's numbers (FRAMES below).
//   rays     every hit is inside the sensor's field of view, past its blind zone and inside its range.
//   robot    the hits on the robot are where three.js's own (slower) ray test finds them.
//   2D       a 2D sensor's hits are all at the sensor's height.
//   shadow   no dot lands on the floor behind a wall (where the wall blocks the sensor's line of sight).
//   box      a box put straight in front of the sensor, at the sensor's height, is hit at the right distance.
//   room     nothing in the made-up room is inside the robot, or closer to it than the sensor's blind zone.
//   walk     the steps stay inside the joint limits, no part hits another part, the feet reach the floor and do
//            not go through it, and a foot on the floor does not slide.
//   mode     the room is closed at first, opens and closes, and a closed room keeps nothing on screen.
//   move     holding an arrow button moves the robot, a box stops it before it touches, and Reset brings it back.
//   drive    (robots whose wheels turn) the wheels turn while it moves, a slide button moves it sideways, and a locked
//            wheel stops it.
//   panel    the panel opens, fills up and then stops; dots on a thing that moved are taken away; the
//            "Point cloud" check box takes only the dots away (in a fake page).
//   time     how long one sweep takes here (for information).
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

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(here, '..');
const V = await import(pathToFileURL(path.join(lab, 'vendor/lab-vendor.min.js')));
const S = await import(pathToFileURL(path.join(lab, 'assets/js/lidar-scan.js')));
const { canSlide } = await import(pathToFileURL(path.join(lab, 'assets/js/drive.js')));
const { ROOM_SHAPES, addRoom } = await import(pathToFileURL(path.join(lab, 'assets/js/room.js')));
const { bodyPoints } = await import(pathToFileURL(path.join(lab, 'assets/js/viewer-body.js')));

// Joint origins (xyz, meters) on the sensor's parent link, or on the way to it, in the maker's file the mount numbers come from.
// If the lab model's numbers match, the mount numbers can be used as they are.
const FRAMES = {
  a2: { file: 'unitree_ros robots/a2_description/urdf/a2.urdf', joints: { FL_hip_joint: [0.25944, 0.075113, 0], RR_hip_joint: [-0.25944, -0.075113, 0] } },
  g1: { file: 'unitree_ros robots/g1_description/g1_29dof_rev_1_0.urdf', joints: { left_shoulder_pitch_joint: [0.0039563, 0.10022, 0.24778], right_shoulder_pitch_joint: [0.0039563, -0.10021, 0.24778] } },
  go2: { file: 'unitree_ros robots/go2_description/urdf/go2_description.urdf', joints: { FL_hip_joint: [0.1934, 0.0465, 0], RR_hip_joint: [-0.1934, -0.0465, 0] } },
  // The lab H1 (from MuJoCo Menagerie) names its joints without "_joint" at the end.
  h1: { file: 'unitree_ros robots/h1_description/urdf/h1.urdf', joints: { left_shoulder_pitch: [0.0055, 0.15535, 0.42999], right_shoulder_pitch: [0.0055, -0.15535, 0.42999] } },
  'r1-d': { file: 'unitree_ros robots/r1d_description/r1d.urdf', joints: { lift_mount_joint: [-0.13328, 0, 0.3288], front_left_caster_Yaw_joint: [0.17272, 0.13024, -0.0847] } },
  turtlebot4: { file: 'turtlebot4 turtlebot4_description/urdf/standard/turtlebot4.urdf.xacro', joints: { shell_link_joint: [0, 0, 0.0942], rplidar_joint: [-0.04, 0, 0.098715] } },
  'rosbot-xl': { file: 'rosbot_ros rosbot_description config/rosbot_xl/autonomy.yaml and urdf/rosbot_xl', joints: { body_to_cover_joint: [0, 0, 0.08345], cover_to_rplidar_joint: [-0.01, 0, 0] } },
  'mpo-700': { file: 'neobotix-docs.de, MPO-700 mechanical properties, positions of sensors', joints: { lidar_1_joint: [0.36, 0, 0.181] }, second: { lidar_2_joint: [-0.36, 0, 0.181] } },
  'rb-watcher': { file: 'robotnik_description robots/rbwatcher/rbwatcher.urdf.xacro', joints: { top_3d_laser_base_joint: [-0.11924, 0, 0.38609] } },
  'turtlebot3-burger': { file: 'turtlebot3 turtlebot3_description/urdf/turtlebot3_burger.urdf (wheel joints, on a base link 1 cm above the floor)', joints: { wheel_left_joint: [0, 0.08, 0.033], wheel_right_joint: [0, -0.08, 0.033] } },
  andino: { file: 'andino andino_description/urdf/andino.urdf.xacro and its config', joints: { left_wheel_joint: [0.048661, 0.064, 0.011253], right_wheel_joint: [0.048661, -0.064, 0.011253] } },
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
  return { robot, scene, holder };
}

let fails = 0;
const report = (ok, text) => { if (!ok) fails++; console.log(`  ${ok ? 'PASS' : 'FAIL'} ${text}`); };
const floorFromWorld = new V.Matrix4().makeRotationX(Math.PI / 2);

// shapes: rays with a known answer against each kind of shape, also when it hangs above the floor.
{
  console.log('shapes');
  const at = (x, y, z) => new V.Matrix4().makeTranslation(x, y, z);
  const one = new Float32Array(4);
  const hit = (from, dir, shape) => {
    const d = new V.Vector3(...dir).normalize();
    const n = S.scan(Float32Array.of(d.x, d.y, d.z), at(...from), [], [{ ...shape, id: 7 }], { range: 50, blind: 0 }, one);
    return n && one[3] === 7 ? Math.hypot(one[0] - from[0], one[1] - from[1], one[2] - from[2]) : Infinity;
  };
  const box = { shape: 'box', x: 2, y: 0, z: 0.5, sx: 1, sy: 1, sz: 0.5 };
  const pole = { shape: 'pole', x: 2, y: 0, z: 0.5, r: 0.25, h: 0.5 };
  const ball = { shape: 'ball', x: 2, y: 0, z: 1, r: 0.25 };
  for (const [name, got, want] of [
    ['box, side', hit([0, 0, 0.75], [1, 0, 0], box), 1.5],
    ['box, passes under it', hit([0, 0, 0.4], [1, 0, 0], box), Infinity],
    ['box, from below', hit([2, 0, 0.1], [0, 0, 1], box), 0.4],
    ['pole, side', hit([0, 0, 0.75], [1, 0, 0], pole), 1.75],
    ['pole, passes over it', hit([0, 0, 1.1], [1, 0, 0], pole), Infinity],
    ['pole, top', hit([2, 0, 2], [0, 0, -1], pole), 1],
    ['pole, bottom', hit([2, 0, 0.1], [0, 0, 1], pole), 0.4],
    ['ball, side', hit([0, 0, 1], [1, 0, 0], ball), 1.75],
    ['ball, passes beside it', hit([0, 0.3, 1], [1, 0, 0], ball), Infinity],
    ['ball, behind the ray', hit([4, 0, 1], [1, 0, 0], ball), Infinity],
  ]) report(got === want || Math.abs(got - want) < 1e-4, `${name}: ${got}, geometry says ${want}`);
}

// One entry for each sensor: a robot with two (`second` in config.js) comes twice, and its room and panel are checked once.
const sensors = [], only = process.argv.slice(2);
for (const slug of fs.readdirSync(path.join(lab, 'robots')).sort()) {
  const cfgFile = path.join(lab, 'robots', slug, 'config.js');
  const cfg = (await import(pathToFileURL(cfgFile))).default;
  if (!cfg.lidar || (only.length && !only.includes(slug))) continue;
  if (cfg.lidar.second) sensors.push({ slug, cfgFile, cfg, s: { ...cfg.lidar, ...cfg.lidar.second }, isSecond: true });
  sensors.push({ slug, cfgFile, cfg, s: cfg.lidar });
}

for (const { slug, cfgFile, cfg, s, isSecond } of sensors) {
  console.log(`${slug}: ${s.name}${isSecond ? ', the second one' : ''}`);
  const { robot, scene, holder } = await loadRobot(cfgFile, cfg);
  const link = robot.links[s.parent];
  if (!link) { report(false, `no link named "${s.parent}"`); continue; }

  // frame
  const f = FRAMES[slug];
  if (!f) report(false, 'no frame check in FRAMES for this robot');
  else {
    const onTheWay = (joint) => { for (let n = link; n; n = n.parent) if (n === joint) return true; return false; };
    for (const [j, want] of Object.entries(isSecond ? f.second : f.joints)) {
      const joint = robot.joints[j];
      const got = joint ? joint.position.toArray() : null;
      const ok = got && (joint.parent === link || onTheWay(joint)) && got.every((v, i) => Math.abs(v - want[i]) < 0.001);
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

  // rays: run sweeps in the room, then check every hit in the sensor's own frame.
  const flat = S.isFlat(s);
  const room = ROOM_SHAPES.map((sh, i) => ({ ...sh, id: i + 1 }));
  for (const [size, count] of flat ? [['2D', 360]] : [['computer', 5000], ['phone', 2000]]) {
    const dirs = S.sensorRays(s, count, 3);
    const out = new Float32Array(count * 4);
    let n = 0, ms = Infinity;
    for (let rep = 0; rep < 3; rep++) { // the first run warms up the JavaScript engine
      const t0 = performance.now();
      n = S.scan(dirs, sensor, parts, room, s, out);
      ms = Math.min(ms, performance.now() - t0);
    }
    let bad = 0, off2d = 0, onRobot = 0, onFloor = 0;
    const p = new V.Vector3();
    for (let i = 0; i < n; i++) {
      if (out[i * 4 + 3] === S.HIT_ROBOT) onRobot++; else if (out[i * 4 + 3] === S.HIT_FLOOR) onFloor++;
      p.set(out[i * 4], out[i * 4 + 1], out[i * 4 + 2]).applyMatrix4(toSensor);
      const d = p.length(), el = Math.asin(p.z / d) / (Math.PI / 180);
      if (d < s.blind - 1e-4 || d > s.range + 1e-4 || el < s.vFov[0] - 0.01 || el > s.vFov[1] + 0.01) bad++;
      if (s.vFov[0] === s.vFov[1] && Math.abs(out[i * 4 + 2] - origin.z) > 0.001) off2d++;
    }
    report(bad === 0, `rays (${size}): ${n} of ${count} hit something (robot ${onRobot}, floor ${onFloor}, room ${n - onRobot - onFloor}), ${bad} outside the field of view, blind zone or range`);
    if (flat) report(off2d === 0, `2D: ${off2d} hits off the sensor's height`);
    console.log(`  INFO time (${size}): ${ms.toFixed(1)} ms per sweep here`);
  }

  // robot: the same rays with three.js's Raycaster, against the robot only.
  {
    const dirs = S.sensorRays(s, flat ? 360 : 1500, 1), out = new Float32Array(4);
    const caster = new V.Raycaster();
    const worldFromFloor = floorFromWorld.clone().invert();
    const from = origin.clone().applyMatrix4(worldFromFloor);
    let same = 0, other = 0;
    for (let i = 0; i < dirs.length; i += 3) {
      const d = new V.Vector3(dirs[i], dirs[i + 1], dirs[i + 2]).transformDirection(sensor);
      const n = S.scan(dirs.slice(i, i + 3), sensor, parts, [], { ...s, blind: 0 }, out);
      const mine = n && out[3] === S.HIT_ROBOT ? Math.hypot(out[0] - origin.x, out[1] - origin.y, out[2] - origin.z) : null;
      caster.set(from, d.transformDirection(worldFromFloor));
      for (const m of meshes) m.material.side = 2; // both sides, as the scan does
      const theirs = caster.intersectObjects(meshes, false)[0];
      const floor = out[3] === S.HIT_FLOOR && n; // the scan stops at the floor, the Raycaster does not know about it
      if (mine === null ? !theirs || floor : theirs && Math.abs(theirs.distance - mine) < 1e-3) same++; else other++;
    }
    report(other === 0, `robot: ${same} of ${same + other} rays end where three.js finds them`);
  }

  // room: every shape is clear of the robot at its start pose.
  {
    const body = new V.Box3().setFromObject(robot).applyMatrix4(floorFromWorld);
    const inside = ROOM_SHAPES.filter((sh) => {
      const [hx, hy] = sh.shape === 'box' ? [sh.sx / 2, sh.sy / 2] : [sh.r, sh.r];
      return sh.x + hx > body.min.x && sh.x - hx < body.max.x && sh.y + hy > body.min.y && sh.y - hy < body.max.y;
    });
    report(inside.length === 0, `room: ${inside.length} of ${ROOM_SHAPES.length} shapes touch the robot`);
  }

  // shadow: a 1 m high wall 1.5 m to the right, 2 m long. A floor dot past it whose line of sight
  // crosses the wall's face would mean a ray went through the wall.
  {
    const wall = { shape: 'box', id: 1, x: origin.x, y: origin.y - 1.5, sx: 2, sy: 0.1, sz: 1 };
    const dirs = S.sensorRays(s, flat ? 360 : 5000);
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

  // box: straight in front of the sensor (toward the robot's front), at its height.
  const fwd = new V.Vector3(1, 0, 0);
  const dist = 1.2, half = 0.15;
  const c = origin.clone().addScaledVector(fwd, dist + half);
  const box = { shape: 'box', id: 1, x: c.x, y: c.y, sx: 0.3, sy: 0.3, sz: origin.z + 0.3 };
  // One ray, aimed at the box's near face, in the sensor's frame.
  const aim = fwd.clone().transformDirection(toSensor);
  const one = new Float32Array(4);
  const hits = S.scan(Float32Array.of(aim.x, aim.y, aim.z), sensor, [], [box], s, one);
  const got = hits ? Math.hypot(one[0] - origin.x, one[1] - origin.y, one[2] - origin.z) : NaN;
  const want = dist;
  report(Math.abs(got - want) < 0.002, `box: hit at ${got.toFixed(3)} m, geometry says ${want.toFixed(3)} m`);

  if (isSecond) continue;
  const jointNames = () => Object.keys(robot.joints).filter((n) => robot.joints[n].jointType !== 'fixed');
  const pose = () => Object.fromEntries(jointNames().map((n) => [n, robot.joints[n].angle]));
  const homePose = pose();

  checkWalk({ robot, scene, holder, cfg, homePose, report });

  // move and panel: the room, the arrow buttons and the panel in a fake page, with a small stand-in for the viewer.
  const { document, window } = parseHTML('<!doctype html><html><body><button id="resetPose"></button><div id="viewport"><span class="viewer-actions"></span></div><div id="p"></div></body></html>');
  globalThis.document = document;
  globalThis.window = Object.assign(window, { matchMedia: () => ({ matches: false }) });
  globalThis.MutationObserver = class { observe() {} };
  const L = await import(pathToFileURL(path.join(lab, 'assets/js/lidar.js')));
  const frameFns = [], seen = { robot: true, dark: 0, note: '', stage: 'robot' };
  let place = { x: 0, y: 0, turn: 0 }, wanted = false;
  const locked = new Map();
  const frame = () => { wanted = false; frameFns.forEach((fn) => fn()); };
  const standing = holder.position.y;
  const viewer = {
    robot, scene, room: null, jointNames, pose, homePose: () => homePose,
    onReady: (fn) => fn(viewer), onFrame: (fn) => frameFns.push(fn), redraw: () => { wanted = true; }, render: () => {},
    openRoom: () => { seen.stage = 'room'; }, closeRoom: () => { seen.stage = 'robot'; viewer.setPlace({ x: 0, y: 0, turn: 0 }); },
    getView: () => [-3, 3, 3, 0, 0, 0], fromAbove: () => false, stopAll: () => {}, locks: () => locked,
    showNote: (text) => { seen.note = text; }, showRobot: (on) => { seen.robot = on; }, setDark: (light) => { seen.dark = light; },
    setPose: (values) => { for (const [n, v] of Object.entries(values)) robot.setJointValue(n, v); },
    bodyPoints: (poses) => bodyPoints(robot, holder, poses),
    place: () => ({ ...place }),
    setPlace: ({ x, y, turn, drop = 0 }) => { place = { x, y, turn }; holder.position.set(x, standing - drop, -y); holder.rotation.z = turn; scene.updateMatrixWorld(true); wanted = true; },
  };
  addRoom(viewer, cfg);

  // mode
  const pad = document.querySelector('.move-pad'), box3D = document.querySelector('.room-switches'), shapes3D = scene.getObjectByName('room');
  const allHidden = () => pad.hidden && box3D.hidden && !shapes3D.visible && seen.stage === 'robot';
  const closedAtFirst = allHidden();
  viewer.room.open();
  report(closedAtFirst && !pad.hidden && !box3D.hidden && shapes3D.visible && seen.stage === 'room', 'mode: the room is closed at first, and opens');

  // move
  {
    const send = (way, type) => { const e = new window.Event(type); Object.assign(e, { button: 0, pointerId: 1 }); document.querySelector(`.move-${way}`).dispatchEvent(e); };
    const frames = async (until) => { for (let i = 0; i < 1000 && !until(); i++) { frame(); await new Promise((res) => setTimeout(res, 4)); } };
    const { room } = viewer;
    const wait = (ms) => { const end = performance.now() + ms; return () => performance.now() > end; };
    send('left', 'pointerdown'); await frames(wait(700)); send('left', 'pointerup'); await frames(() => !wanted);
    // The spot it turns around stays in place: the middle between wheels that do not steer (Andino), or else its own middle.
    const plain = cfg.room.drive && cfg.room.drive.kind === 'plain' ? cfg.room.drive.wheels : [];
    const middle = plain.reduce((sum, w) => sum + w.x, 0) / (plain.length || 1);
    const away = Math.hypot(place.x + middle * Math.cos(place.turn) - middle, place.y + middle * Math.sin(place.turn));
    report(place.turn > 0.1 && away < 1e-6, `move: Turn left turns it on the spot (${place.turn.toFixed(2)} rad)`);
    document.getElementById('resetPose').dispatchEvent(new window.Event('click')); await frames(() => !wanted);
    report(!place.x && !place.y && !place.turn, 'move: Reset brings it back');
    room.addObstacle('box'); // 1.3 m in front, 0.5 m wide
    const front = Math.max(...bodyPoints(robot, holder).filter((_, i) => i % 3 === 0));
    send('forward', 'pointerdown'); await frames(() => seen.note); send('forward', 'pointerup'); await frames(() => !wanted);
    const gap = 1.05 - (front + place.x);
    report(place.x > 0 && gap > 0 && /Box 1/.test(seen.note), `move: a box ahead stops it after ${place.x.toFixed(2)} m, ${(gap * 100).toFixed(0)} cm before it touches`);
    room.removeObstacle(room.obstacles[0]);
    viewer.setPlace({ x: 0, y: 0, turn: 0 });

    // drive
    const { drive } = cfg.room;
    if (drive) {
      const push = async (way, ms) => { const from = { ...place, pose: pose() }; send(way, 'pointerdown'); await frames(wait(ms)); send(way, 'pointerup'); await frames(() => !wanted); return from; };
      let from = await push('back', 600);
      report(place.x < -0.05 && drive.wheels.every((w) => pose()[w.roll] !== from.pose[w.roll]), `drive: every wheel turns while it goes back ${(-place.x).toFixed(2)} m`);
      if (canSlide(drive)) {
        from = await push('slideleft', 1200);
        report(place.y - from.y > 0.05 && Math.abs(place.x - from.x) < 1e-6 && !place.turn, `drive: Slide left moves it ${(place.y - from.y).toFixed(2)} m to its left, and it keeps facing forward`);
      } else report(!document.querySelector('.move-slideleft'), 'drive: it cannot slide, so it has no slide buttons');
      seen.note = '';
      locked.set(drive.wheels[0].roll, 0);
      from = await push('forward', 300);
      report(place.x === from.x && /locked/.test(seen.note), 'drive: with a locked wheel it stays where it is, and says why');
      locked.clear();
      viewer.setPose(homePose);
      viewer.setPlace({ x: 0, y: 0, turn: 0 });
    }
  }

  // panel
  const panel = document.getElementById('p');
  const api = L.openLidar(viewer, panel, s);
  const group = scene.getObjectByName('lidar');
  const geo = group.children[0].geometry;
  const dotCount = () => geo.drawRange.count;
  const click = (sel) => panel.querySelector(sel).dispatchEvent(new window.Event('click'));
  // Wait until no new sweep has come for a while.
  const settle = async () => {
    for (let v = -1; v !== geo.attributes.position.version;) { v = geo.attributes.position.version; await new Promise((res) => setTimeout(res, 400)); }
  };
  // Dots on the top half of a new box straight in front of the robot (1.3 m ahead).
  const onBox = () => {
    const p = geo.attributes.position.array; let c = 0;
    for (let i = 0; i < dotCount(); i++) if (Math.abs(p[i * 3] - 1.3) < 0.27 && Math.abs(p[i * 3 + 1]) < 0.27 && p[i * 3 + 2] > 0.1) c++;
    return c;
  };
  await settle();
  const filled = dotCount();
  report(filled > (flat ? 200 : 15000), `panel: fills up to ${filled} dots, then stops`);
  const before = onBox();
  click('[data-add="box"]'); await settle();
  const with1 = onBox();
  click('.lidar-list li [data-remove]'); await settle();
  report(before === 0 && onBox() === 0 && (slug === 'h1' || with1 > 5), `panel: dots on a new box ${before} -> ${with1}, and ${onBox()} after Remove (the H1 looks over it)`);
  // After a joint moves, the next frame starts new sweeps.
  const movable = viewer.jointNames()[0], v0 = geo.attributes.position.version, was = robot.joints[movable].angle;
  robot.setJointValue(movable, was + 0.2);
  frame(); await settle();
  report(geo.attributes.position.version > v0, `panel: new sweeps after ${movable} moves`);
  robot.setJointValue(movable, was);
  // The check box: only the dots go away, the room stays.
  const dots = group.children[0], cloud = box3D.querySelector('input');
  const tick = (on) => { cloud.checked = on; cloud.dispatchEvent(new window.Event('change')); };
  tick(false);
  report(!dots.visible && !seen.dark && !api.cloudOn && shapes3D.visible && seen.robot, 'panel: with the point cloud off, the room is there in its normal colors');
  const still = geo.attributes.position.version;
  robot.setJointValue(movable, was + 0.1); frame(); await settle();
  report(geo.attributes.position.version === still, 'panel: no sweeps while it is off');
  tick(true); await settle();
  report(dots.visible && seen.dark && dotCount() > filled * 0.9, `panel: and on again, with ${dotCount()} dots`);
  robot.setJointValue(movable, was);
  api.hide();
  viewer.setPlace({ x: 0.5, y: 0, turn: 1 });
  viewer.room.close();
  report(!group.visible && !seen.dark && seen.robot && allHidden() && !place.x && !place.turn, 'mode: turning it off brings the robot alone back, at its start spot');
  delete globalThis.document; delete globalThis.window; delete globalThis.MutationObserver;
}
console.log(fails ? `${fails} check(s) failed.` : 'All LiDAR checks pass.');
process.exit(fails ? 1 : 0);
