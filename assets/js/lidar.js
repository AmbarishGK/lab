// The LiDAR: a simulated laser scanner on the robots that really carry one, shown as a point cloud.
//
// "LiDAR mode" opens the room (room.js) with the robot in it, and this file's panel. The "Point cloud"
// check box on the 3D view turns the dots on and off. Without them you see the room in its normal colors.
//
// What it shows:
// - The sensor sits where the maker's robot file puts it (config.js `lidar`: parent link, xyz, rpy).
// - Rays go out inside the sensor's real field of view, up to its real range, into the made-up room around the robot (room.js).
//   The point cloud only makes that room dark: the shapes and the camera stay as they were, so each dot is on something you see.
// - Each ray stops at the first thing it hits, and leaves a dot there. The color is the height of the dot
//   or its distance from the sensor. Dots on the robot itself are light grey.
// - Dots add up over several sweeps, as in robot tools that keep the last second or so of points.
//   When the robot or an obstacle moves, the dots on it are taken away and new sweeps fill in.
//   When nothing moves and the cloud is full, the sweeps stop, so a phone stays cool.
//
// What it does NOT show, so the page says "simulated": the sensor's real scan pattern and number of
// points, noise, and dark, shiny or see-through surfaces that send back little or no light.
// The part the sensor is mounted on (the head or the body) is left out of the scan.
//
// The math is in lidar-scan.js. Used by assets/js/panels.js (the "LiDAR mode" button).
import { Group, Mesh, SphereGeometry, MeshStandardMaterial, Points, PointsMaterial, BufferGeometry, BufferAttribute, Matrix4, Color, SRGBColorSpace } from '../../vendor/lab-vendor.min.js';
import { sensorRays, isFlat, mountMatrix, meshGroups, scan, HIT_ROBOT } from './lidar-scan.js';
import { KINDS } from './room.js';

// How many rays in one sweep, and how many sweeps stay on screen. A phone gets fewer.
const COMPUTER = { rays: 5000, sweeps: 15 };
const PHONE = { rays: 2000, sweeps: 12 };
const FLAT_RAYS = 1;       // a 2D sensor: rays in each degree of its ring
const SWEEP_MS = 100;      // time between sweeps (this view's own pace, not the real sensor's)
const LIFT = 0.005;        // dots are drawn this far (meters) back toward the sensor, so the surface they hit does not hide them
const FAR = 5;             // meters: the top of the color scale when the color is the distance

// The color scale from low (or near) to high (or far), as sRGB hex colors.
const SCALE = ['#3644c4', '#00b7ff', '#1fe08a', '#ffe02e', '#ff4b2b'];
const ROBOT_COLOR = '#c9ced8';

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
 * @param {boolean} [cloud]  false starts with the point cloud off
 */
export function openLidar(viewer, panel, s, cloud = true) {
  if (panel.lidar) { panel.lidar.show(); return panel.lidar; }
  const { robot, room } = viewer;
  const viewport = document.getElementById('viewport');
  const phone = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const flat = isFlat(s);
  const size = phone ? PHONE : COMPUTER;
  // Where the sensor sits. Some robots carry two of the same kind: `second` in config.js has the other one's place.
  const mounts = s.second ? [s, s.second] : [s];
  const rayCount = flat ? (s.hFov[1] - s.hFov[0]) * FLAT_RAYS : size.rays; // of each sensor
  const keep = flat ? 1 : size.sweeps; // every ring of a 2D sensor is the same, so one is enough

  panel.innerHTML = `
    <h2 class="panel-title">LiDAR</h2>
    <p class="panel-note"><strong>Simulated, not real sensor data.</strong> ${s.sees}</p>
    <p class="panel-note">Use the <strong>Point cloud</strong> check box on the 3D view to turn the dots on or off. ${mounts.length > 1 ? 'The orange balls are the sensors.' : 'The orange ball is the sensor.'}
      <strong>Top</strong> shows the whole room, with an orange arrow for the way the robot faces.</p>
    <div class="lidar-options">
      ${flat ? '' : `<span class="opt-group" role="group" aria-label="Color of the dots">
        <span class="opt-label">Color</span>
        <button type="button" class="button-outline is-small" data-color="height" aria-pressed="true">Height</button>
        <button type="button" class="button-outline is-small" data-color="distance" aria-pressed="false">Distance</button>
      </span>`}
      <label class="check"><input type="checkbox" data-show="robot" checked> Show the robot</label>
      <label class="check"><input type="checkbox" data-show="room" checked> Show the objects</label>
    </div>
    <div class="opt-group" role="group" aria-label="Add an obstacle">
      <span class="opt-label">Add an obstacle</span>
      ${Object.entries(KINDS).map(([k, v]) => `<button type="button" class="button-outline is-small" data-add="${k}">${v.label}</button>`).join('')}
    </div>
    <ul class="lidar-list"></ul>
    <details class="lidar-about">
      <summary>About this sensor and what is simulated</summary>
      <p class="panel-note">${mounts.length > 1 ? `The two ${s.name} sit` : `This ${s.name} sits`} ${s.where}, where ${s.mountSource} puts ${mounts.length > 1 ? 'them' : 'it'}. ${s.fovText} ${s.rangeText}
        Source: <a href="${s.sourceUrl}" rel="noopener">${s.sourceName}</a>.</p>
      <p class="panel-note">The room is made up. ${flat
        ? `This view sends one ring of ${rayCount} rays${mounts.length > 1 ? ' from each' : ''}.`
        : `This view sends ${rayCount.toLocaleString('en-US')} rays in a sweep and keeps the last ${keep} sweeps. ${s.realPoints}`}
        Not shown: noise, and surfaces that are dark, shiny or see-through. The part the sensor is mounted on is left out.
        The robot's speed is made up too, and so are the steps of a robot with legs.</p>
    </details>
    <p class="lidar-result"></p>`;
  // The count is not a live region on purpose: it changes many times a second, which a screen reader would read out again and again.
  const list = panel.querySelector('.lidar-list');
  const result = panel.querySelector('.lidar-result');

  // The check box on the 3D view, and the color legend under it.
  const cloudSwitch = room.addSwitch('Point cloud', () => { update(); });
  cloudSwitch.input.checked = cloud;
  const legend = document.createElement('div');
  legend.className = 'lidar-legend';
  legend.innerHTML = `<span>Simulated LiDAR</span>
    <span class="lidar-scale" style="background: linear-gradient(to right, ${SCALE.join(', ')})"></span>
    <span class="lidar-ends"><span></span><span></span></span>`;
  cloudSwitch.el.append(legend);

  // ---------- 3D objects ----------
  // A group in the floor frame (z up, floor at z = 0), so shapes and dots use the same numbers as lidar-scan.js.
  const floorFrame = new Group();
  floorFrame.name = 'lidar';
  floorFrame.rotation.x = -Math.PI / 2;
  viewer.scene.add(floorFrame);
  const floorFromWorld = new Matrix4().makeRotationX(Math.PI / 2); // world (y up) to floor frame

  const dotGeo = new BufferGeometry();
  const most = rayCount * keep * mounts.length;
  const drawPos = new Float32Array(most * 3), drawCol = new Float32Array(most * 3);
  dotGeo.setAttribute('position', new BufferAttribute(drawPos, 3));
  dotGeo.setAttribute('color', new BufferAttribute(drawCol, 3));
  dotGeo.setDrawRange(0, 0);
  const dots = new Points(dotGeo, new PointsMaterial({ size: flat ? 5 : 2, sizeAttenuation: false, vertexColors: true }));
  dots.frustumCulled = false; // the dots are all around the robot, so there is nothing to win
  dots.raycast = () => {};    // dots never catch a click or a drag
  floorFrame.add(dots);

  // A small orange ball where the sensor is, drawn on top so it shows through the head.
  const markers = mounts.map(() => {
    const marker = new Mesh(new SphereGeometry(0.025, 12, 8), new MeshStandardMaterial({ color: 0x000000, emissive: 0xff8a00, depthTest: false }));
    marker.renderOrder = 10;
    marker.raycast = () => {};
    floorFrame.add(marker);
    return marker;
  });

  // ---------- the obstacles (they belong to the room, see room.js) ----------
  function removeObstacle(o) {
    const at = room.obstacles.indexOf(o);
    room.removeObstacle(o);
    drawList();
    // The button that had the focus is gone: go to the next obstacle's Remove, or to Add.
    const left = list.querySelectorAll('[data-remove]');
    (left[Math.min(at, left.length - 1)] || panel.querySelector('[data-add]')).focus();
  }

  // The obstacle list: two sliders each (forward and left), Turn for walls, Remove.
  const fmt = (v) => `${v >= 0 ? '' : '−'}${Math.abs(v).toFixed(2)} m`;
  function drawList() {
    list.innerHTML = '';
    for (const o of room.obstacles) {
      const slider = (label, axis) => `<label>${label} <input type="range" min="${room.size[axis][0]}" max="${room.size[axis][1]}" step="0.05" value="${o.shape[axis]}" data-axis="${axis}"> <output>${fmt(o.shape[axis])}</output></label>`;
      const li = document.createElement('li');
      li.innerHTML = `<span class="lidar-name">${o.label}</span>
        ${slider('Forward', 'x')}
        ${slider('Left', 'y')}
        <span class="lidar-buttons">
          ${o.kind === 'wall' ? '<button type="button" class="button-outline is-small" data-turn>Turn</button>' : ''}
          <button type="button" class="button-outline is-small" data-remove>Remove</button>
        </span>`;
      li.querySelectorAll('input[type=range]').forEach((input) => {
        const axis = input.dataset.axis;
        input.setAttribute('aria-label', `${o.label}: ${axis === 'x' ? 'forward' : 'left'} (meters from the robot's start spot)`);
        input.addEventListener('input', () => {
          o.shape[axis] = parseFloat(input.value);
          input.nextElementSibling.textContent = fmt(o.shape[axis]);
          room.changed(o.shape);
        });
      });
      const turn = li.querySelector('[data-turn]');
      if (turn) turn.addEventListener('click', () => { [o.shape.sx, o.shape.sy] = [o.shape.sy, o.shape.sx]; room.changed(o.shape); });
      li.querySelector('[data-remove]').addEventListener('click', () => removeObstacle(o));
      list.append(li);
    }
    panel.querySelectorAll('[data-add]').forEach((b) => { b.disabled = room.full; });
  }
  panel.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => { room.addObstacle(b.dataset.add); drawList(); }));

  // ---------- sweeps ----------
  const sensors = mounts.map((m) => ({ link: robot.links[m.parent], mount: mountMatrix(m) }));
  let parts = null;             // the robot's mesh groups for each sensor, built once (lidar-scan.js meshGroups)
  let open = false;             // the LiDAR is on
  let cloudOn = false;          // and so is its point cloud
  let sweepNo = 0;              // the next sweep's number
  let sweeps = [];              // the last `keep` sweeps of each sensor: { no, n, hits (x, y, z, what), from (the sensor's place) }
  let lastMove = 0;             // the first sweep made after the last move
  const movedAt = new Map();    // what moved (HIT_ROBOT or a shape's id) -> the first sweep made after it moved
  let lastPose = '', timer = 0, nextAt = 0; // nextAt: the earliest time for the next sweep
  const hitBuf = new Float32Array(rayCount * 4);

  // Build the triangle groups a few meshes at a time, so the page stays responsive on a phone.
  async function prepare() {
    result.textContent = 'Getting the LiDAR ready…';
    const seen = mounts.map((m) => visibleMeshes(robot, m.parent));
    const meshes = [...new Set(seen.flat())], groups = new Map(); // mesh -> its groups
    for (let i = 0; i < meshes.length; i++) {
      groups.set(meshes[i], meshGroups(meshes[i]));
      if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
    }
    parts = seen.map((list) => list.map((m) => groups.get(m)));
  }

  /** Something moved: its old dots are wrong now, and new sweeps are needed. */
  function moved(what) {
    movedAt.set(what, sweepNo);
    lastMove = sweepNo;
    next();
  }
  room.onChange(moved);
  const poseKey = () => [...Object.values(viewer.place()), ...viewer.jointNames().map((n) => robot.joints[n].angle)].map((v) => v.toFixed(4)).join(',');
  function checkPose() {
    if (open) placeMarker();
    if (!cloudOn || !parts) return;
    const key = poseKey();
    if (key !== lastPose) moved(HIT_ROBOT);
    lastPose = key;
  }
  viewer.onFrame(checkPose); // just before each frame is drawn

  // Plan the next sweep, until the cloud is full of sweeps made after the last move.
  function next() {
    if (!cloudOn || !parts || timer || sweepNo - lastMove >= keep) return;
    timer = setTimeout(() => {
      timer = 0;
      if (!cloudOn) return;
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

  // Each sensor's pose in the floor frame, right now.
  function sensorPoses() {
    robot.parent.updateMatrixWorld(true);
    return sensors.map(({ link, mount }) => new Matrix4().multiplyMatrices(floorFromWorld, link.matrixWorld).multiply(mount));
  }
  const placeMarker = () => { sensorPoses().forEach((pose, i) => markers[i].position.setFromMatrixPosition(pose)); };

  function sweep() {
    const rays = sensorRays(s, rayCount, sweepNo);
    sensorPoses().forEach((sensor, i) => {
      const now = parts[i].map((g) => ({ groups: g, toFloor: new Matrix4().multiplyMatrices(floorFromWorld, g.mesh.matrixWorld) }));
      const n = scan(rays, sensor, now, room.shapes, s, hitBuf);
      const e = sensor.elements;
      sweeps.push({ no: sweepNo, n, hits: hitBuf.slice(0, n * 4), from: [e[12], e[13], e[14]] });
      if (sweeps.length > keep * sensors.length) sweeps.shift();
    });
    sweepNo++;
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
  showRoom.addEventListener('change', () => { room.show(showRoom.checked); });

  // ---------- on and off ----------
  /** Shows what should be on the 3D view now: the LiDAR on or off, with or without its point cloud. */
  function update() {
    const was = cloudOn;
    cloudOn = open && cloudSwitch.input.checked;
    floorFrame.visible = open;
    dots.visible = cloudOn;
    legend.hidden = !cloudOn;
    cloudSwitch.el.hidden = !open;
    panel.querySelector('.lidar-options').hidden = !cloudOn;
    result.hidden = !cloudOn;
    if (cloudOn !== was) {
      viewport.classList.toggle('is-lidar', cloudOn); // dark background, no joint numbers (robot.css)
      viewer.setDark(cloudOn ? s.light || 1 : 0);
      room.setLidar(cloudOn, s.light);
    }
    // The dots can be seen without the robot or the objects. Without the dots, those are always there.
    room.show(!cloudOn || showRoom.checked);
    viewer.showRobot(!cloudOn || showRobot.checked);
    clearTimeout(timer); timer = 0;
    checkPose(); // the robot may have moved while the point cloud was off
    next();      // go on if the cloud was not full yet
  }
  const api = {
    show() { open = true; update(); },
    hide() { open = false; update(); },
    get cloudOn() { return cloudSwitch.input.checked; },
  };
  panel.lidar = api;
  drawList();
  drawLegend();
  api.show();
  prepare().then(checkPose).catch((err) => {
    console.error(err);
    result.textContent = 'The LiDAR could not start on this device.';
  });
  return api;
}
