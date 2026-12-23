// LiDAR view: a simulated laser scanner on the robots that really carry one, shown as a point cloud.
//
// What it shows:
// - The sensor sits where the maker's robot file puts it (config.js `lidar`: parent link, xyz, rpy).
// - Rays go out inside the sensor's real field of view, up to its real range, into a made-up room (lidar-room.js).
// - Each ray stops at the first thing it hits, and leaves a dot there. The color is the height of the dot
//   or its distance from the sensor. Dots on the robot itself are light grey.
// - Dots add up over several sweeps, as in robot tools that keep the last second or so of points.
//   When the robot or an obstacle moves, the dots on it are taken away and new sweeps fill in.
//   When nothing moves and the cloud is full, the sweeps stop, so a phone stays cool.
//
// What it does NOT show, so the page says "simulated": the sensor's real scan pattern and number of
// points, noise, and dark, shiny or see-through surfaces that send back little or no light.
// The part the sensor is mounted on (the head or the body) is left out of the scan.
// The shapes only stop the rays: the robot's collision check does not know about them.
//
// The math is in lidar-scan.js. Used by assets/js/panels.js (the "Show LiDAR" button).
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, MeshStandardMaterial, Points, PointsMaterial, BufferGeometry, BufferAttribute, Matrix4, Color, SRGBColorSpace } from '../../vendor/lab-vendor.min.js';
import { sensorRays, isFlat, mountMatrix, meshGroups, scan, HIT_ROBOT, HIT_FLOOR } from './lidar-scan.js';
import { ROOM, ROOM_SHAPES } from './lidar-room.js';

// How many rays in one sweep, and how many sweeps stay on screen. A phone gets fewer.
const COMPUTER = { rays: 5000, sweeps: 15 };
const PHONE = { rays: 2000, sweeps: 12 };
const FLAT_RAYS = 360;     // a 2D sensor: one ring, 1 degree apart
const SWEEP_MS = 100;      // time between sweeps (this view's own pace, not the real sensor's)
const LIFT = 0.005;        // dots are drawn this far (meters) back toward the sensor, so the surface they hit does not hide them
const FAR = 5;             // meters: the top of the color scale when the color is the distance

// The color scale from low (or near) to high (or far), as sRGB hex colors.
const SCALE = ['#3644c4', '#00b7ff', '#1fe08a', '#ffe02e', '#ff4b2b'];
const ROBOT_COLOR = '#c9ced8';

// The obstacles you can add, in meters (see lidar-scan.js for the shapes).
const MAX_OBSTACLES = 8;
const KINDS = {
  box: { label: 'Box', make: (x, y) => ({ shape: 'box', x, y, z: 0, sx: 0.5, sy: 0.5, sz: 0.5 }) },
  pole: { label: 'Pole', make: (x, y) => ({ shape: 'pole', x, y, z: 0, r: 0.05, h: 1.5 }) },
  wall: { label: 'Wall', make: (x, y) => ({ shape: 'box', x, y, z: 0, sx: 0.1, sy: 1.5, sz: 1 }) }, // across the robot's path; Turn swaps
};
// Where "Add" puts a new obstacle: the first spot here that no other obstacle is near.
const SPOTS = [[1.3, 0], [1.2, -1.1], [1.2, 1.2], [-1.3, 0], [2.6, -1.5], [-1.2, -1.5], [-1, 1.5], [0, 1.6]];

const colorOf = (hex) => new Color().setStyle(hex, SRGBColorSpace);
// 64 steps of the color scale, mixed in sRGB (as the legend's CSS gradient does), then ready for three.js.
const STEPS = Array.from({ length: 64 }, (_, i) => {
  const at = (i / 63) * (SCALE.length - 1), k = Math.min(SCALE.length - 2, Math.floor(at));
  const part = (hex, n) => parseInt(hex.slice(1 + n * 2, 3 + n * 2), 16) / 255;
  const mix = [0, 1, 2].map((n) => part(SCALE[k], n) + (part(SCALE[k + 1], n) - part(SCALE[k], n)) * (at - k));
  return new Color().setRGB(...mix, SRGBColorSpace);
});

// The robot meshes the sensor can see: every mesh except the ones on the sensor's own link.
function visibleMeshes(robot, parentName) {
  const parent = robot.links[parentName];
  const onParent = (m) => { for (let n = m.parent; n; n = n.parent) if (n.isURDFLink) return n === parent; return false; };
  const list = [];
  robot.traverse((m) => { if (m.isMesh && !onParent(m)) list.push(m); });
  return list;
}

/**
 * @param {object} viewer    the robot viewer (robot-viewer.js)
 * @param {HTMLElement} panel
 * @param {object} s         the robot's `lidar` settings from config.js (see robots/go2/config.js)
 * @param {number[]} [view]  camera from a shared link, instead of the room's own start view
 */
export function openLidar(viewer, panel, s, view) {
  if (panel.lidar) { panel.lidar.show(); return panel.lidar; }
  const robot = viewer.robot;
  const viewport = document.getElementById('viewport');
  const phone = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const flat = isFlat(s);
  const size = phone ? PHONE : COMPUTER;
  const rayCount = flat ? FLAT_RAYS : size.rays;
  const keep = flat ? 1 : size.sweeps; // every ring of a 2D sensor is the same, so one is enough

  panel.innerHTML = `
    <h2 class="panel-title">LiDAR view</h2>
    <p class="panel-note"><strong>Simulated, not real sensor data.</strong> ${s.sees}</p>
    <div class="lidar-options">
      ${flat ? '' : `<span class="opt-group" role="group" aria-label="Color of the dots">
        <span class="opt-label">Color</span>
        <button type="button" class="button-outline is-small" data-color="height" aria-pressed="true">Height</button>
        <button type="button" class="button-outline is-small" data-color="distance" aria-pressed="false">Distance</button>
      </span>`}
      <label class="check"><input type="checkbox" data-show="robot" checked> Show the robot</label>
      <label class="check"><input type="checkbox" data-show="room"${flat ? ' checked' : ''}> Show the room itself</label>
    </div>
    <div class="opt-group" role="group" aria-label="Add an obstacle">
      <span class="opt-label">Add an obstacle</span>
      ${Object.entries(KINDS).map(([k, v]) => `<button type="button" class="button-outline is-small" data-add="${k}">${v.label}</button>`).join('')}
    </div>
    <ul class="lidar-list"></ul>
    <details class="lidar-about">
      <summary>About this sensor and what is simulated</summary>
      <p class="panel-note">This ${s.name} sits ${s.where}, where ${s.mountSource} puts it. ${s.fovText} ${s.rangeText}
        Source: <a href="${s.sourceUrl}" rel="noopener">${s.sourceName}</a>.</p>
      <p class="panel-note">The room is made up. ${flat
        ? 'This view sends one ring of 360 rays.'
        : `This view sends ${rayCount.toLocaleString('en-US')} rays in a sweep and keeps the last ${keep} sweeps. ${s.realPoints}`}
        Not shown: noise, and surfaces that are dark, shiny or see-through. The part the sensor is mounted on is left out.
        The robot can move through the room's shapes.</p>
    </details>
    <p class="lidar-result"></p>`;
  // The count is not a live region on purpose: it changes many times a second, which a screen reader would read out again and again.
  const list = panel.querySelector('.lidar-list');
  const result = panel.querySelector('.lidar-result');

  // The color legend, over the 3D view.
  const legend = document.createElement('div');
  legend.className = 'lidar-legend';
  legend.innerHTML = `<strong>Simulated LiDAR</strong>
    <span class="lidar-scale" style="background: linear-gradient(to right, ${SCALE.join(', ')})"></span>
    <span class="lidar-ends"><span></span><span></span></span>`;
  viewport.append(legend);

  // ---------- 3D objects ----------
  // A group in the floor frame (z up, floor at z = 0), so shapes and dots use the same numbers as lidar-scan.js.
  const floorFrame = new Group();
  floorFrame.name = 'lidar';
  floorFrame.rotation.x = -Math.PI / 2;
  viewer.scene.add(floorFrame);
  const floorFromWorld = new Matrix4().makeRotationX(Math.PI / 2); // world (y up) to floor frame

  const dotGeo = new BufferGeometry();
  const drawPos = new Float32Array(rayCount * keep * 3), drawCol = new Float32Array(rayCount * keep * 3);
  dotGeo.setAttribute('position', new BufferAttribute(drawPos, 3));
  dotGeo.setAttribute('color', new BufferAttribute(drawCol, 3));
  dotGeo.setDrawRange(0, 0);
  const dots = new Points(dotGeo, new PointsMaterial({ size: flat ? 5 : 2, sizeAttenuation: false, vertexColors: true }));
  dots.frustumCulled = false; // the dots are all around the robot, so there is nothing to win
  dots.raycast = () => {};    // dots never catch a click or a drag
  floorFrame.add(dots);

  // A small orange ball where the sensor is, drawn on top so it shows through the head.
  const marker = new Mesh(new SphereGeometry(0.025, 12, 8), new MeshStandardMaterial({ color: 0xff8a00, emissive: 0xff8a00, depthTest: false }));
  marker.renderOrder = 10;
  marker.raycast = () => {};
  floorFrame.add(marker);

  // The shapes themselves, see-through. The room is off at the start for a 3D sensor, so the dots stand out.
  // Obstacles you add always show, because the sensor may not see them (the H1 looks over low things near it).
  const shapeMat = new MeshStandardMaterial({ color: 0x9aa6bd, roughness: 0.9, transparent: true, opacity: 0.14, depthWrite: false });
  const roomGroup = new Group(), obstacleGroup = new Group();
  roomGroup.visible = flat;
  floorFrame.add(roomGroup, obstacleGroup);
  function placeMesh(mesh, sh) {
    if (sh.shape === 'box') { mesh.scale.set(sh.sx, sh.sy, sh.sz); mesh.position.set(sh.x, sh.y, sh.z + sh.sz / 2); }
    else if (sh.shape === 'pole') { mesh.scale.set(sh.r, sh.r, sh.h); mesh.position.set(sh.x, sh.y, sh.z + sh.h / 2); }
    else { mesh.scale.setScalar(sh.r); mesh.position.set(sh.x, sh.y, sh.z); }
  }
  // Unit-size models, scaled to each shape's size. The cylinder is turned to stand up (z).
  const UNIT = { box: new BoxGeometry(1, 1, 1), pole: new CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2), ball: new SphereGeometry(1, 24, 16) };
  function addShapeMesh(sh, group) {
    const mesh = new Mesh(UNIT[sh.shape], shapeMat);
    mesh.raycast = () => {}; // shapes do not catch a drag (the view turns instead)
    placeMesh(mesh, sh);
    group.add(mesh);
    return mesh;
  }

  // ---------- the room and the obstacles ----------
  // Every shape has an id. The dots on it carry the same id, so they can be taken away when it moves.
  let lastId = HIT_FLOOR;
  const roomShapes = ROOM_SHAPES.map((sh) => ({ ...sh, id: ++lastId }));
  roomShapes.forEach((sh) => addShapeMesh(sh, roomGroup));
  const obstacles = []; // { kind, name, shape, mesh }
  const count = { box: 0, pole: 0, wall: 0 };

  function addObstacle(kind) {
    const near = ([x, y]) => obstacles.some((o) => Math.hypot(o.shape.x - x, o.shape.y - y) < 0.6);
    const [x, y] = SPOTS.find((p) => !near(p)) || SPOTS[0];
    const shape = { ...KINDS[kind].make(x, y), id: ++lastId };
    obstacles.push({ kind, name: `${KINDS[kind].label} ${++count[kind]}`, shape, mesh: addShapeMesh(shape, obstacleGroup) });
    drawList();
    moved(shape.id);
  }
  function removeObstacle(o) {
    obstacleGroup.remove(o.mesh);
    const at = obstacles.indexOf(o);
    obstacles.splice(at, 1);
    drawList();
    // The button that had the focus is gone: go to the next obstacle's Remove, or to Add.
    const left = list.querySelectorAll('[data-remove]');
    (left[Math.min(at, left.length - 1)] || panel.querySelector('[data-add]')).focus();
    moved(o.shape.id);
  }

  // The obstacle list: two sliders each (forward and left), Turn for walls, Remove.
  const fmt = (v) => `${v >= 0 ? '' : '−'}${Math.abs(v).toFixed(2)} m`;
  function drawList() {
    list.innerHTML = '';
    for (const o of obstacles) {
      const slider = (label, axis) => `<label>${label} <input type="range" min="${ROOM[axis][0]}" max="${ROOM[axis][1]}" step="0.05" value="${o.shape[axis]}" data-axis="${axis}"> <output>${fmt(o.shape[axis])}</output></label>`;
      const li = document.createElement('li');
      li.innerHTML = `<span class="lidar-name">${o.name}</span>
        ${slider('Forward', 'x')}
        ${slider('Left', 'y')}
        <span class="lidar-buttons">
          ${o.kind === 'wall' ? '<button type="button" class="button-outline is-small" data-turn>Turn</button>' : ''}
          <button type="button" class="button-outline is-small" data-remove>Remove</button>
        </span>`;
      li.querySelectorAll('input[type=range]').forEach((input) => {
        const axis = input.dataset.axis;
        input.setAttribute('aria-label', `${o.name}: ${axis === 'x' ? 'forward' : 'left'} (meters from the robot)`);
        input.addEventListener('input', () => {
          o.shape[axis] = parseFloat(input.value);
          input.nextElementSibling.textContent = fmt(o.shape[axis]);
          placeMesh(o.mesh, o.shape);
          moved(o.shape.id);
        });
      });
      const turn = li.querySelector('[data-turn]');
      if (turn) turn.addEventListener('click', () => { [o.shape.sx, o.shape.sy] = [o.shape.sy, o.shape.sx]; placeMesh(o.mesh, o.shape); moved(o.shape.id); });
      li.querySelector('[data-remove]').addEventListener('click', () => removeObstacle(o));
      list.append(li);
    }
    panel.querySelectorAll('[data-add]').forEach((b) => { b.disabled = obstacles.length >= MAX_OBSTACLES; });
  }
  panel.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addObstacle(b.dataset.add)));

  // ---------- sweeps ----------
  const sensorLink = robot.links[s.parent];
  const mount = mountMatrix(s);
  let parts = null;             // the robot's mesh groups, built once (lidar-scan.js meshGroups)
  let open = false;
  let sweepNo = 0;              // the next sweep's number
  let sweeps = [];              // the last `keep` sweeps: { no, n, hits (x, y, z, what), from (the sensor's place) }
  let lastMove = 0;             // the first sweep made after the last move
  const movedAt = new Map();    // what moved (HIT_ROBOT or a shape's id) -> the first sweep made after it moved
  let lastPose = '', timer = 0, nextAt = 0; // nextAt: the earliest time for the next sweep
  const hitBuf = new Float32Array(rayCount * 4);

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

  /** Something moved: its old dots are wrong now, and new sweeps are needed. */
  function moved(what) {
    movedAt.set(what, sweepNo);
    lastMove = sweepNo;
    next();
  }
  const poseKey = () => viewer.jointNames().map((n) => robot.joints[n].angle.toFixed(4)).join(',');
  function checkPose() {
    if (!open || !parts) return;
    const key = poseKey();
    if (key !== lastPose) moved(HIT_ROBOT);
    lastPose = key;
  }
  viewer.onFrame(checkPose); // just before each frame is drawn

  // Plan the next sweep, until the cloud is full of sweeps made after the last move.
  function next() {
    if (!open || !parts || timer || sweepNo - lastMove >= keep) return;
    timer = setTimeout(() => {
      timer = 0;
      if (!open) return;
      const start = performance.now();
      sweep();
      drawDots();
      viewer.render();
      // On a slow phone, leave at least three times as long for the rest of the page.
      const end = performance.now();
      nextAt = Math.max(start + SWEEP_MS, end + 3 * (end - start));
      next();
    }, Math.max(0, nextAt - performance.now()));
  }

  function sweep() {
    robot.parent.updateMatrixWorld(true);
    const sensor = new Matrix4().multiplyMatrices(floorFromWorld, sensorLink.matrixWorld).multiply(mount);
    const now = parts.map((g) => ({ groups: g, toFloor: new Matrix4().multiplyMatrices(floorFromWorld, g.mesh.matrixWorld) }));
    const shapes = [...roomShapes, ...obstacles.map((o) => o.shape)];
    const n = scan(sensorRays(s, rayCount, sweepNo), sensor, now, shapes, s, hitBuf);
    const e = sensor.elements;
    marker.position.set(e[12], e[13], e[14]);
    sweeps.push({ no: sweepNo++, n, hits: hitBuf.slice(0, n * 4), from: [e[12], e[13], e[14]] });
    if (sweeps.length > keep) sweeps.shift();
  }

  // ---------- drawing the dots ----------
  let colorBy = flat ? 'distance' : 'height';
  const robotColor = colorOf(ROBOT_COLOR);
  function drawDots() {
    const top = colorBy === 'height' ? s.colorTop : FAR;
    let n = 0, onRobot = 0;
    for (const { no, n: hits, hits: h, from } of sweeps) {
      for (let i = 0; i < hits * 4; i += 4) {
        const what = h[i + 3];
        if (no < (movedAt.get(what) ?? 0)) continue; // the thing this dot was on has moved since
        const dx = h[i] - from[0], dy = h[i + 1] - from[1], dz = h[i + 2] - from[2];
        const d = Math.hypot(dx, dy, dz), k = 1 - LIFT / d;
        drawPos[n * 3] = from[0] + dx * k; drawPos[n * 3 + 1] = from[1] + dy * k; drawPos[n * 3 + 2] = from[2] + dz * k;
        const t = Math.max(0, Math.min(1, (colorBy === 'height' ? h[i + 2] : d) / top));
        const c = what === HIT_ROBOT ? robotColor : STEPS[Math.round(t * 63)];
        drawCol[n * 3] = c.r; drawCol[n * 3 + 1] = c.g; drawCol[n * 3 + 2] = c.b;
        if (what === HIT_ROBOT) onRobot++;
        n++;
      }
    }
    dotGeo.setDrawRange(0, n);
    dotGeo.attributes.position.needsUpdate = true;
    dotGeo.attributes.color.needsUpdate = true;
    result.textContent = `${n.toLocaleString('en-US')} dots`
      + (onRobot ? `, ${onRobot.toLocaleString('en-US')} of them on the robot itself (light grey).` : '.');
  }
  function drawLegend() {
    const [low, high] = legend.querySelectorAll('.lidar-ends span');
    low.textContent = colorBy === 'height' ? 'Floor' : 'Near';
    high.textContent = colorBy === 'height' ? `${s.colorTop} m high` : `${FAR} m away`;
  }
  panel.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => {
    colorBy = b.dataset.color;
    panel.querySelectorAll('[data-color]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    drawLegend();
    drawDots();
    viewer.render();
  }));
  const showRobot = panel.querySelector('[data-show="robot"]'), showRoom = panel.querySelector('[data-show="room"]');
  showRobot.addEventListener('change', () => { viewer.showRobot(showRobot.checked); });
  showRoom.addEventListener('change', () => { roomGroup.visible = showRoom.checked; viewer.render(); });

  // ---------- open and close ----------
  // The room's start view: from behind the robot, to its right and above. A narrow screen looks from farther away.
  function roomView() {
    const aspect = viewport.clientWidth / viewport.clientHeight || 1.5;
    return { target: [1.3, flat ? 0.4 : s.colorTop * 0.35, -0.1], dir: [-0.62, 0.68, 0.72], distance: 7.2 * Math.max(1, 1.45 / aspect), light: s.light || 1 };
  }
  let viewBefore = null;
  const api = {
    show(from = null) {
      if (open) return;
      open = true;
      viewBefore = from ? null : viewer.getView();
      floorFrame.visible = true;
      legend.hidden = false;
      viewport.classList.add('is-lidar'); // dark background, no joint numbers (robot.css)
      viewer.showRoom(roomView());
      viewer.showRobot(showRobot.checked);
      if (from) viewer.setView(from); else viewer.resetView();
      checkPose(); // the robot may have moved while the view was closed
      next();      // go on if the cloud was not full yet
    },
    hide() {
      if (!open) return;
      open = false;
      clearTimeout(timer); timer = 0;
      floorFrame.visible = false;
      legend.hidden = true;
      viewport.classList.remove('is-lidar');
      viewer.showRobot(true);
      viewer.showRoom(null);
      if (viewBefore) viewer.setView(viewBefore); else viewer.resetView();
    },
  };
  panel.lidar = api;
  drawList();
  drawLegend();
  api.show(view);
  prepare().then(checkPose).catch((err) => {
    console.error(err);
    result.textContent = 'The LiDAR view could not start on this device.';
  });
  return api;
}
