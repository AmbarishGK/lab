// LiDAR view: a simulated laser scanner on the robots that really carry one, plus obstacles to place around the robot.
//
// What it shows:
// - The sensor sits where the maker's robot file puts it (config.js `lidar`: parent link, xyz, rpy).
// - Rays go out on an even grid inside the sensor's real field of view, up to its real range.
// - Each ray stops at the first thing it hits: a part of the robot, an obstacle, or the floor.
//   Each hit is a dot: grey on the robot itself, and from red (near) to blue (far) on the rest.
// - The scan runs again when the robot moves (slider, drag, poses, Play motion, Teach mode,
//   game controller) or an obstacle moves, at most UPDATE_HZ times a second.
//
// What it does NOT show, so the page says "simulated, not real sensor data":
// the sensor's real scan pattern (MID-360 and L2 use a pattern that does not repeat), noise,
// dark, shiny or see-through surfaces that send back little or no light, sun, rain and dust.
// The part the sensor is mounted on (the head or the body) is left out of the scan.
// The obstacles only stop the rays: the robot's collision check does not know about them.
//
// The math is in lidar-scan.js. Used by assets/js/panels.js (the "Show LiDAR" button).
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, MeshStandardMaterial, Points, PointsMaterial, BufferGeometry, BufferAttribute, Matrix4 } from '../../vendor/lab-vendor.min.js';
import { sensorRays, mountMatrix, meshGroups, scan, HIT_ROBOT } from './lidar-scan.js';

const UPDATE_HZ = 10;      // most scans per second (this view's limit, not the real sensor's frame rate)
const MAX_OBSTACLES = 8;
const FAR_COLOR = 6;       // meters: dots this far away or more are fully blue
const ROOM = 3;            // obstacles can be placed up to this many meters from the robot
const LIFT = 0.005;        // dots are drawn this far (meters) back toward the sensor, so the surface they hit does not hide them
// The three kinds of obstacle, in meters (see lidar-scan.js for the shapes).
const KINDS = {
  box: { label: 'Box', make: (x, y) => ({ shape: 'box', x, y, sx: 0.5, sy: 0.5, sz: 0.5 }) },
  pole: { label: 'Pole', make: (x, y) => ({ shape: 'pole', x, y, r: 0.05, h: 1.5 }) },
  wall: { label: 'Wall', make: (x, y) => ({ shape: 'box', x, y, sx: 2, sy: 0.1, sz: 1 }) }, // 2 m long, along the robot's side; Turn swaps
};
// What is there when the panel first opens: a box in front, a pole to the front left, a wall to the right.
const START = [['box', 1.5, 0], ['pole', 1, 0.8], ['wall', 0, -2]];
// Where "Add" puts a new obstacle: the first spot here that no obstacle is near, so new ones do not land on top of each other.
const SPOTS = [[1, 0], [1, -1], [-1.5, 0], [0, 1.2], [-1, 1], [-1, -1], [2, 1], [2, -1], [0, -1.2], [-2, 0]];

// Dot color for a distance: red near, then yellow, then blue far away.
function colorAt(d, out, i) {
  const t = Math.min(1, d / FAR_COLOR);
  if (t < 0.5) { const k = t / 0.5; out[i] = 0.9; out[i + 1] = 0.25 + 0.55 * k; out[i + 2] = 0.2; }
  else { const k = (t - 0.5) / 0.5; out[i] = 0.9 - 0.7 * k; out[i + 1] = 0.8 - 0.35 * k; out[i + 2] = 0.2 + 0.7 * k; }
}

// The robot meshes the sensor can see: every mesh except the ones on the sensor's own link.
function visibleMeshes(robot, parentName) {
  const parent = robot.links[parentName];
  const onParent = (m) => { for (let n = m.parent; n; n = n.parent) if (n.isURDFLink) return n === parent; return false; };
  const list = [];
  robot.traverse((m) => { if (m.isMesh && !onParent(m)) list.push(m); });
  return list;
}

/**
 * @param {object} viewer   the robot viewer (robot-viewer.js)
 * @param {HTMLElement} panel
 * @param {object} s        the robot's `lidar` settings from config.js (see robots/go2/config.js)
 */
export function openLidar(viewer, panel, s) {
  if (panel.lidar) { panel.lidar.show(); return panel.lidar; }
  const robot = viewer.robot;
  const phone = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const dirs = sensorRays(s, phone);
  const rayCount = dirs.length / 3;

  panel.innerHTML = `
    <h2 class="panel-title">LiDAR view</h2>
    <p class="panel-note"><strong>Simulated, not real sensor data.</strong>
      This ${s.name} sits ${s.where}, where ${s.mountSource} puts it. ${s.fovText} ${s.rangeText}
      Here it sends ${rayCount.toLocaleString('en-US')} rays on an even grid; each dot is where one ray hit something: red is near, blue is far. Zoom out to see the dots far away.</p>
    <p class="panel-note">Not shown: the real scan pattern${s.realPattern ? ` (${s.realPattern})` : ''}, noise, and surfaces
      that are dark, shiny or see-through. The part the sensor is mounted on is left out.
      The obstacles only stop the rays: the robot can still move through them. Source: <a href="${s.sourceUrl}" rel="noopener">${s.sourceName}</a>.</p>
    <div class="lidar-add" role="group" aria-label="Add an obstacle">
      <span class="opt-label">Add</span>
      ${Object.entries(KINDS).map(([k, v]) => `<button type="button" class="button-outline is-small" data-add="${k}">${v.label}</button>`).join('')}
    </div>
    <ul class="lidar-list"></ul>
    <p class="lidar-result"></p>`;
  // The count is not a live region on purpose: it changes up to UPDATE_HZ times a second while the robot moves,
  // which a screen reader would read out again and again.
  const list = panel.querySelector('.lidar-list');
  const result = panel.querySelector('.lidar-result');

  // ---------- 3D objects ----------
  // A group in the floor frame (z up, floor at z = 0), so obstacles and dots use the same numbers as lidar-scan.js.
  const floorFrame = new Group();
  floorFrame.name = 'lidar';
  floorFrame.rotation.x = -Math.PI / 2;
  viewer.scene.add(floorFrame);
  const floorFromWorld = new Matrix4().makeRotationX(Math.PI / 2); // world (y up) to floor frame

  const dotGeo = new BufferGeometry();
  const dots = new Points(dotGeo, new PointsMaterial({ size: s.pointSize || (phone ? 2.5 : 3), sizeAttenuation: false, vertexColors: true, depthWrite: false }));
  dots.raycast = () => {}; // dots never catch a click or a drag
  floorFrame.add(dots);
  const hitBuf = new Float32Array(rayCount * 4);
  const posBuf = new Float32Array(rayCount * 3), colBuf = new Float32Array(rayCount * 3);
  dotGeo.setAttribute('position', new BufferAttribute(posBuf, 3));
  dotGeo.setAttribute('color', new BufferAttribute(colBuf, 3));

  // A small orange ball where the sensor is, drawn on top so it shows through the head.
  const marker = new Mesh(new SphereGeometry(0.02, 12, 8), new MeshStandardMaterial({ color: 0xff8a00, depthTest: false }));
  marker.renderOrder = 10;
  marker.raycast = () => {};
  floorFrame.add(marker);

  const obMat = new MeshStandardMaterial({ color: 0x8b95a8, roughness: 0.8, transparent: true, opacity: 0.6 });
  const obstacles = []; // { kind, ob (the shape for lidar-scan.js), mesh }
  let count = { box: 0, pole: 0, wall: 0 };

  function placeMesh(o) {
    const { ob, mesh } = o;
    if (ob.shape === 'box') { mesh.scale.set(ob.sx, ob.sy, ob.sz); mesh.position.set(ob.x, ob.y, ob.sz / 2); }
    else { mesh.scale.set(ob.r, ob.r, ob.h); mesh.position.set(ob.x, ob.y, ob.h / 2); }
  }
  function addObstacle(kind, x, y) {
    if (obstacles.length >= MAX_OBSTACLES) return;
    const ob = KINDS[kind].make(x, y);
    // Unit-size shapes, scaled to the obstacle's size. The cylinder is turned to stand up (z).
    const geo = ob.shape === 'box' ? new BoxGeometry(1, 1, 1) : new CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2);
    const mesh = new Mesh(geo, obMat);
    mesh.raycast = () => {}; // obstacles do not catch a drag (the view turns instead)
    const o = { kind, name: `${KINDS[kind].label} ${++count[kind]}`, ob, mesh };
    placeMesh(o);
    floorFrame.add(mesh);
    obstacles.push(o);
    drawList();
    changed();
  }
  function removeObstacle(o) {
    floorFrame.remove(o.mesh);
    o.mesh.geometry.dispose();
    const at = obstacles.indexOf(o);
    obstacles.splice(at, 1);
    drawList();
    // The button that had the focus is gone: go to the next obstacle's Remove, or to Add.
    const left = list.querySelectorAll('[data-remove]');
    (left[Math.min(at, left.length - 1)] || panel.querySelector('[data-add]')).focus();
    changed();
  }

  // ---------- the obstacle list: two sliders each (forward and left), Turn for walls, Remove ----------
  const fmt = (v) => `${v >= 0 ? '' : '−'}${Math.abs(v).toFixed(2)} m`;
  function drawList() {
    list.innerHTML = '';
    for (const o of obstacles) {
      const li = document.createElement('li');
      li.innerHTML = `<span class="lidar-name">${o.name}</span>
        <label>Forward <input type="range" min="${-ROOM}" max="${ROOM}" step="0.05" value="${o.ob.x}" data-axis="x"> <output>${fmt(o.ob.x)}</output></label>
        <label>Left <input type="range" min="${-ROOM}" max="${ROOM}" step="0.05" value="${o.ob.y}" data-axis="y"> <output>${fmt(o.ob.y)}</output></label>
        <span class="lidar-buttons">
          ${o.kind === 'wall' ? '<button type="button" class="button-outline is-small" data-turn>Turn</button>' : ''}
          <button type="button" class="button-outline is-small" data-remove>Remove</button>
        </span>`;
      li.querySelectorAll('input[type=range]').forEach((input) => {
        input.setAttribute('aria-label', `${o.name}: ${input.dataset.axis === 'x' ? 'forward' : 'left'} (meters from the robot)`);
        input.addEventListener('input', () => {
          o.ob[input.dataset.axis] = parseFloat(input.value);
          input.nextElementSibling.textContent = fmt(o.ob[input.dataset.axis]);
          placeMesh(o);
          changed();
        });
      });
      const turn = li.querySelector('[data-turn]');
      if (turn) turn.addEventListener('click', () => { [o.ob.sx, o.ob.sy] = [o.ob.sy, o.ob.sx]; placeMesh(o); changed(); });
      li.querySelector('[data-remove]').addEventListener('click', () => removeObstacle(o));
      list.append(li);
    }
    panel.querySelectorAll('[data-add]').forEach((b) => { b.disabled = obstacles.length >= MAX_OBSTACLES; });
  }
  function freeSpot() {
    const near = ([x, y]) => obstacles.some((o) => Math.hypot(o.ob.x - x, o.ob.y - y) < 0.6);
    return SPOTS.find((p) => !near(p)) || SPOTS[0];
  }
  panel.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addObstacle(b.dataset.add, ...freeSpot())));

  // ---------- scanning ----------
  const sensorLink = robot.links[s.parent];
  const mount = mountMatrix(s);
  let parts = null;          // mesh groups, built once (lidar-scan.js meshGroups)
  let open = true, lastScan = -Infinity, lastPose = '', timer = 0, obstaclesMoved = true;

  // Build the triangle groups a few meshes at a time, so the page stays responsive on a phone.
  async function prepare() {
    result.textContent = 'Getting the LiDAR ready…';
    const meshes = visibleMeshes(robot, s.parent);
    const out = [];
    for (let i = 0; i < meshes.length; i++) {
      out.push(meshGroups(meshes[i]));
      if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
    }
    parts = out;
  }

  const poseKey = () => viewer.jointNames().map((n) => robot.joints[n].angle.toFixed(4)).join(',');
  function changed() { obstaclesMoved = true; due(); viewer.render(); }

  // Run a scan now if one is due, or set a timer for when it will be.
  function due() {
    if (!open || !parts) return;
    const key = poseKey();
    if (key === lastPose && !obstaclesMoved) return;
    const wait = lastScan + 1000 / UPDATE_HZ - performance.now();
    if (wait <= 0) { runScan(key); return; }
    if (!timer) timer = setTimeout(() => { timer = 0; due(); viewer.render(); }, wait);
  }

  function runScan(key) {
    lastScan = performance.now();
    lastPose = key;
    obstaclesMoved = false;
    robot.parent.updateMatrixWorld(true);
    const sensor = new Matrix4().multiplyMatrices(floorFromWorld, sensorLink.matrixWorld).multiply(mount);
    const now = parts.map((g) => ({ groups: g, toFloor: new Matrix4().multiplyMatrices(floorFromWorld, g.mesh.matrixWorld) }));
    const n = scan(dirs, sensor, now, obstacles.map((o) => o.ob), s, hitBuf);
    const ox = sensor.elements[12], oy = sensor.elements[13], oz = sensor.elements[14];
    marker.position.set(ox, oy, oz);
    let onRobot = 0;
    for (let i = 0; i < n; i++) {
      const x = hitBuf[i * 4], y = hitBuf[i * 4 + 1], z = hitBuf[i * 4 + 2];
      const d = Math.hypot(x - ox, y - oy, z - oz), k = d > LIFT ? (d - LIFT) / d : 1;
      posBuf.set([ox + (x - ox) * k, oy + (y - oy) * k, oz + (z - oz) * k], i * 3);
      if (hitBuf[i * 4 + 3] === HIT_ROBOT) { colBuf.set([0.62, 0.64, 0.68], i * 3); onRobot++; }
      else colorAt(d, colBuf, i * 3);
    }
    dotGeo.setDrawRange(0, n);
    dotGeo.attributes.position.needsUpdate = true;
    dotGeo.attributes.color.needsUpdate = true;
    dotGeo.computeBoundingSphere();
    result.textContent = `${n.toLocaleString('en-US')} of ${rayCount.toLocaleString('en-US')} rays hit something in range`
      + (onRobot ? ` (${onRobot.toLocaleString('en-US')} on the robot itself, in grey).` : '.');
  }

  // The viewer calls this just before it draws a frame, so a new scan shows in the same frame.
  viewer.onFrame(() => due());

  const api = {
    show() { open = true; floorFrame.visible = true; lastPose = ''; due(); viewer.render(); },
    hide() { open = false; floorFrame.visible = false; clearTimeout(timer); timer = 0; viewer.render(); },
  };
  panel.lidar = api;
  for (const [kind, x, y] of START) addObstacle(kind, x, y);
  prepare().then(() => { lastPose = ''; due(); viewer.render(); }).catch((err) => {
    console.error(err);
    result.textContent = 'The LiDAR view could not start on this device.';
  });
  return api;
}
