// The stereo camera: what the two cameras of a robot see, on the robots that really carry such a pair.
//
// "Camera mode" opens the room (room.js) with the robot in it, and this file's panel.
//
// What it shows:
// - The pictures of both cameras, live, drawn from where the maker's robot file puts them (config.js `cameras`).
// - The depth picture the pair makes from them, and the same spots as points in the 3D view, in their own colors.
// - The distance of one spot: press a picture to choose it. The ring in the second picture shows how far it shifted.
// - The two pictures on top of each other in red and cyan, for paper 3D glasses.
//
// What it does NOT show, so the page says "simulated": the lens (blur, bent edges), noise in the pictures, light
// that is too dark or too bright, and glass or mirrors. The depth is worked out from the 3D shapes, with the gaps
// and the error that two cameras have (stereo-math.js), and not by comparing the two pictures.
// The part the camera is mounted on is left out, as in the LiDAR view.
//
// Used by assets/js/panels.js (the "Camera mode" button).
import {
  Group, Mesh, PlaneGeometry, MeshStandardMaterial, Points, PointsMaterial, LineSegments, LineBasicMaterial, BufferGeometry,
  BufferAttribute, Matrix4, Color, PerspectiveCamera, SRGBColorSpace,
} from '../../vendor/lab-vendor.min.js';
import { meshGroups } from './lidar-scan.js';
import { eyePoses, halfSize, shiftAt, errorAt, createDepthJob } from './stereo-math.js';

// Sizes in pixels: the long side of a camera picture and of the depth picture. A phone gets smaller ones.
const COMPUTER = { picture: 400, depth: 200, pictureMs: 0 };
const PHONE = { picture: 280, depth: 120, pictureMs: 60 };
const WORK_MS = 7;         // how long to work on the depth picture before the page gets a turn
const LIFT = 0.004;        // points are drawn this far (meters) back toward the camera, so the surface does not hide them
const CONE = 1;            // meters: how far the lines that show the view reach
const SKY = '#cfd8e6';     // behind everything in the pictures

// Depth colors from near to far, as in many depth pictures. No depth is black.
const SCALE = ['#ff4b2b', '#ffe02e', '#1fe08a', '#00b7ff', '#3644c4'];
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const STEPS = Array.from({ length: 128 }, (_, i) => {
  const at = (i / 127) * (SCALE.length - 1), k = Math.min(SCALE.length - 2, Math.floor(at));
  const a = rgb(SCALE[k]), b = rgb(SCALE[k + 1]);
  return a.map((v, n) => Math.round(v + (b[n] - v) * (at - k)));
});

const meters = (z) => (z < 1 ? `${(z * 100).toFixed(z < 0.3 ? 1 : 0)} cm` : `${z.toFixed(2)} m`);

/**
 * @param {object} viewer    the robot viewer (robot-viewer.js)
 * @param {HTMLElement} panel
 * @param {object[]} list    the robot's `cameras` settings from config.js (see robots/stretch3/config.js)
 * @param {object} [start]   id: which camera to start with, cloud: false starts with the point cloud off
 */
export function openStereo(viewer, panel, list, { id = list[0].id, cloud: cloudAtStart = true } = {}) {
  if (panel.stereo) { panel.stereo.show(); return panel.stereo; }
  const { robot, room } = viewer;
  const phone = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const size = phone ? PHONE : COMPUTER;

  const choice = (name, label, items) => `<span class="opt-group" role="group" aria-label="${label}">
      <span class="opt-label">${label}</span>
      ${items.map(([value, text], i) => `<button type="button" class="button-outline is-small" data-${name}="${value}" aria-pressed="${i === 0}">${text}</button>`).join('')}
    </span>`;
  panel.innerHTML = `
    <h2 class="panel-title">Stereo camera</h2>
    <div class="stereo-pictures">
      <figure data-tile="first"><div class="stereo-frame"><canvas role="img"></canvas><i class="stereo-ring"></i></div><figcaption></figcaption></figure>
      <figure data-tile="second"><div class="stereo-frame"><canvas role="img"></canvas><i class="stereo-ring"></i></div><figcaption></figcaption></figure>
      <figure data-tile="glasses" hidden><div class="stereo-frame"><canvas role="img" aria-label="Both pictures in one, for 3D glasses"></canvas></div><figcaption>For red and cyan paper glasses: red on the left eye</figcaption></figure>
      <figure data-tile="depth"><div class="stereo-frame"><canvas role="img"></canvas><i class="stereo-ring"></i></div><figcaption>Depth <span class="stereo-scale" style="background: linear-gradient(to right, ${SCALE.join(', ')})"></span> <span data-text="ends"></span></figcaption></figure>
    </div>
    <p class="stereo-spot"></p>
    <div class="lidar-options">
      ${list.length > 1 ? choice('camera', 'Camera', list.map((c) => [c.id, c.label])) : ''}
      ${choice('pictures', 'Pictures', [['both', 'Side by side'], ['glasses', '3D glasses']])}
      <label class="check"><input type="checkbox" data-show="robot" checked> Show the robot</label>
    </div>
    <p class="panel-note"><strong>Simulated, not real camera pictures.</strong> <span data-text="sees"></span></p>
    <p class="panel-note">Use the <strong>Point cloud</strong> check box on the 3D view to turn the points on or off. The orange and blue lines show what each camera can see.</p>
    <details class="lidar-about">
      <summary>About this camera and what is simulated</summary>
      <p class="panel-note" data-text="about"></p>
      <p class="panel-note">Two cameras see a near thing in two different places, and a far thing in almost the same place. That shift gives the distance.
        Black in the depth picture means that only one of the cameras sees the spot, or that it is too close.
        Far things come out rougher, because their shift is smaller.</p>
      <p class="panel-note">The room is made up. The depth is worked out from the 3D shapes, with the gaps and the error of a real pair, and not by comparing the two pictures.
        Not shown: lens blur and bent edges, picture noise, bad light, plain walls that a real pair finds hard to match, and glass or mirrors.
        The part the camera is mounted on is left out.</p>
    </details>`;
  const text = (name) => panel.querySelector(`[data-text="${name}"]`);
  const tile = Object.fromEntries([...panel.querySelectorAll('[data-tile]')].map((el) => [el.dataset.tile, el]));
  const draw = Object.fromEntries(Object.entries(tile).map(([name, el]) => [name, el.querySelector('canvas').getContext('2d', { willReadFrequently: name !== 'glasses' })]));
  const spotText = panel.querySelector('.stereo-spot');

  // ---------- 3D objects, in the floor frame (z up, floor at z = 0) ----------
  const floorFrame = new Group();
  floorFrame.name = 'stereo';
  floorFrame.rotation.x = -Math.PI / 2;
  viewer.scene.add(floorFrame);
  floorFrame.updateMatrixWorld(true); // the first pictures are drawn before the scene's first frame
  const floorFromWorld = new Matrix4().makeRotationX(Math.PI / 2); // world (y up) to floor frame

  const most = size.depth * size.depth;
  const cloudGeo = new BufferGeometry();
  const cloudPos = new Float32Array(most * 3), cloudCol = new Float32Array(most * 3);
  cloudGeo.setAttribute('position', new BufferAttribute(cloudPos, 3));
  cloudGeo.setAttribute('color', new BufferAttribute(cloudCol, 3));
  cloudGeo.setDrawRange(0, 0);
  const cloud = new Points(cloudGeo, new PointsMaterial({ size: phone ? 3.5 : 2.5, sizeAttenuation: false, vertexColors: true }));
  // The lines that show what each camera can see: one color per camera.
  const cones = ['#ff8a00', '#19b5c9'].map((color) => {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(16 * 3), 3));
    const lines = new LineSegments(geo, new LineBasicMaterial({ color: new Color(color) }));
    lines.matrixAutoUpdate = false;
    return lines;
  });
  // The floor in the camera pictures. The 3D view's own floor can be see-through, and a real one is not.
  const floor = new Mesh(new PlaneGeometry(30, 30), new MeshStandardMaterial({ color: new Color('#aeb4c0'), roughness: 0.95, metalness: 0 }));
  floor.position.z = -0.001;
  floor.receiveShadow = true;
  floor.visible = false;
  floorFrame.add(cloud, ...cones, floor);
  for (const o of [cloud, ...cones, floor]) { o.frustumCulled = false; o.raycast = () => {}; } // they never catch a drag

  const eye = new PerspectiveCamera(50, 1, 0.01, 40);
  eye.matrixAutoUpdate = false;
  // A three.js camera looks along its own -z with y up; a picture frame has x forward, y left and z up.
  const LOOK = new Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);

  // ---------- the chosen camera ----------
  let cam, poses, link, parts, w, h, pw, ph;
  const groups = new Map(); // mesh -> its boxes (meshGroups), made once
  let toDo = [];            // meshes that still need their boxes
  let open = false;
  let picturesAt = 0;       // when the pictures were last drawn
  let picturesOld = true;   // something changed since then
  let depthOld = true;      // something changed since the last depth picture was started
  let job = null, timer = 0;
  let result = null;        // the last depth picture that is ready
  let spot = [0.5, 0.5];    // the chosen spot in the first picture, 0 to 1 from the left and from the top
  let lastKey = '';

  function choose(c) {
    cam = c;
    poses = eyePoses(c);
    link = robot.links[c.parent];
    // The parts the camera is mounted on are left out: it would only see them from the inside.
    const own = [c.parent, ...(c.skip || [])].map((name) => robot.links[name]);
    parts = [];
    robot.traverse((m) => {
      if (!m.isMesh) return;
      let n = m.parent;
      while (n && !n.isURDFLink) n = n.parent;
      if (!own.includes(n)) parts.push(m);
    });
    toDo = parts.filter((m) => !groups.has(m));
    const { w: hw, h: hh } = halfSize(c);
    const fit = (long) => [Math.round(long * Math.min(1, hw / hh)), Math.round(long * Math.min(1, hh / hw))];
    [pw, ph] = fit(size.picture);
    [w, h] = fit(size.depth);
    for (const name of ['first', 'second', 'glasses']) Object.assign(draw[name].canvas, { width: pw, height: ph });
    Object.assign(draw.depth.canvas, { width: w, height: h });
    panel.querySelector('.stereo-pictures').classList.toggle('is-tall', hh > hw);
    eye.fov = c.view[1];
    eye.aspect = pw / ph;
    eye.updateProjectionMatrix();
    c.names.forEach((name, i) => { tile[i ? 'second' : 'first'].querySelector('figcaption').textContent = name; });
    ['first', 'second'].forEach((name, i) => draw[name].canvas.setAttribute('aria-label', `Picture of the ${c.names[i].toLowerCase()}`));
    draw.depth.canvas.setAttribute('aria-label', 'Depth picture: red is near, blue is far, black has no depth');
    text('sees').textContent = c.sees;
    text('ends').textContent = `${meters(c.near)} to ${c.scale} m`;
    text('about').innerHTML = `This ${c.name} sits ${c.where}, where ${c.mountSource} puts it. ${c.fovText} ${c.rangeText}
      Source: <a href="${c.sourceUrl}" rel="noopener">${c.sourceName}</a>.`;
    // Four lines from the camera to the corners of its view, and the frame between them.
    const corner = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([y, z]) => [CONE * (c.cone || 1), y * hw * CONE * (c.cone || 1), z * hh * CONE * (c.cone || 1)]);
    const ends = corner.flatMap((p, i) => [[0, 0, 0], p, p, corner[(i + 1) % 4]]);
    for (const line of cones) { line.geometry.attributes.position.array.set(ends.flat()); line.geometry.attributes.position.needsUpdate = true; }
    // The 3D glasses need one picture for each eye, so not for cameras one above the other.
    const beside = !c.roll;
    panel.querySelectorAll('[data-pictures]').forEach((b) => { b.parentNode.hidden = !beside; });
    if (!beside) setPictures('both');
    clearTimeout(timer); timer = 0;
    job = result = null;
    cloudGeo.setDrawRange(0, 0);
    draw.depth.clearRect(0, 0, w, h);
    spot = [0.5, 0.5];
    showSpot();
    changed();
  }

  let pictures = 'both';
  function setPictures(which) {
    pictures = which;
    panel.querySelectorAll('[data-pictures]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pictures === which)));
    tile.first.hidden = tile.second.hidden = which === 'glasses';
    tile.glasses.hidden = which !== 'glasses';
  }

  // Where both cameras are right now, in the floor frame.
  function eyesNow() {
    robot.parent.updateMatrixWorld(true);
    const at = new Matrix4().multiplyMatrices(floorFromWorld, link.matrixWorld);
    return { first: at.clone().multiply(poses.first), second: at.multiply(poses.second) };
  }

  // ---------- the two pictures ----------
  function drawPictures(eyes) {
    const hidden = [cloud, ...cones];
    robot.traverse((m) => { if (m.isMesh && !parts.includes(m)) hidden.push(m); });
    const was = hidden.map((o) => o.visible);
    hidden.forEach((o) => { o.visible = false; });
    floor.visible = true;
    viewer.asSeen(() => {
      ['first', 'second'].forEach((name, i) => {
        eye.matrix.multiplyMatrices(floorFrame.matrixWorld, eyes[name]).multiply(LOOK);
        eye.updateMatrixWorld(true);
        draw[name].fillStyle = SKY;
        draw[name].fillRect(0, 0, pw, ph);
        viewer.drawInto(draw[name], eye, pw, ph, i > 0);
      });
    });
    hidden.forEach((o, i) => { o.visible = was[i]; });
    floor.visible = false;
    if (pictures === 'glasses') drawGlasses();
    picturesOld = false;
    picturesAt = performance.now();
  }
  // Red keeps only the first picture's red, cyan only the second one's green and blue. Added up, they make one picture.
  const cyan = document.createElement('canvas').getContext('2d');
  function drawGlasses() {
    const tint = (ctx, from, color) => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(from.canvas, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, pw, ph);
    };
    if (cyan.canvas.width !== pw || cyan.canvas.height !== ph) Object.assign(cyan.canvas, { width: pw, height: ph });
    tint(draw.glasses, draw.first, '#ff0000');
    tint(cyan, draw.second, '#00ffff');
    draw.glasses.globalCompositeOperation = 'lighter';
    draw.glasses.drawImage(cyan.canvas, 0, 0);
  }

  // ---------- the depth picture ----------
  const small = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function startJob(eyes) {
    const now = parts.map((m) => ({ groups: groups.get(m), toFloor: new Matrix4().multiplyMatrices(floorFromWorld, m.matrixWorld) }));
    job = createDepthJob(cam, w, h, eyes, now, room.shapes);
    job.eyes = eyes;
    // The colors of the points: the first picture, made as small as the depth picture.
    if (small.canvas.width !== w || small.canvas.height !== h) Object.assign(small.canvas, { width: w, height: h });
    small.drawImage(draw.first.canvas, 0, 0, w, h);
    job.colors = small.getImageData(0, 0, w, h).data;
    depthOld = false;
    work();
  }
  function work() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = 0;
      if (!open) return;
      if (toDo.length) {
        for (const end = performance.now() + WORK_MS; toDo.length && performance.now() < end;) { const m = toDo.pop(); groups.set(m, meshGroups(m)); }
        if (toDo.length) work(); else viewer.redraw();
        return;
      }
      if (!job) return;
      if (!job.step(WORK_MS)) { work(); return; }
      result = job;
      job = null;
      showResult();
      viewer.redraw(); // draws the points, and starts the next depth picture when something moved meanwhile
    }, 4);
  }
  function showResult() {
    const { depth, points, colors, eyes } = result;
    const image = draw.depth.createImageData(w, h);
    const color = new Color(), e = eyes.first.elements;
    let n = 0;
    for (let at = 0; at < w * h; at++) {
      const z = depth[at];
      image.data[at * 4 + 3] = 255;
      if (!z) continue;
      const c = STEPS[Math.min(127, Math.max(0, Math.round(((z - cam.near) / (cam.scale - cam.near)) * 127)))];
      image.data[at * 4] = c[0]; image.data[at * 4 + 1] = c[1]; image.data[at * 4 + 2] = c[2];
      for (let k = 0; k < 3; k++) cloudPos[n * 3 + k] = points[at * 3 + k] + (e[12 + k] - points[at * 3 + k]) * (LIFT / z);
      color.setRGB(colors[at * 4] / 255, colors[at * 4 + 1] / 255, colors[at * 4 + 2] / 255, SRGBColorSpace);
      cloudCol[n * 3] = color.r; cloudCol[n * 3 + 1] = color.g; cloudCol[n * 3 + 2] = color.b;
      n++;
    }
    draw.depth.putImageData(image, 0, 0);
    cloudGeo.setDrawRange(0, n);
    cloudGeo.attributes.position.needsUpdate = true;
    cloudGeo.attributes.color.needsUpdate = true;
    showSpot();
  }

  // ---------- the chosen spot ----------
  function showSpot() {
    const ring = (name, x, y) => {
      const el = tile[name].querySelector('.stereo-ring');
      el.hidden = !(x >= 0 && x <= 1 && y >= 0 && y <= 1);
      el.style.left = `${x * 100}%`;
      el.style.top = `${y * 100}%`;
    };
    ring('first', ...spot);
    ring('depth', ...spot);
    const at = Math.min(h - 1, Math.floor(spot[1] * h)) * w + Math.min(w - 1, Math.floor(spot[0] * w));
    const z = result ? result.depth[at] : 0;
    if (!z) {
      ring('second', -1, -1);
      spotText.textContent = result ? 'No depth at the ring: only one camera sees that spot, or it is out of range. Press a picture to choose another spot.' : 'Working out the depth…';
      return;
    }
    // As a part of the picture's width (or height, for cameras one above the other).
    const shift = shiftAt(cam, z) / cam.pixels;
    if (cam.roll) ring('second', spot[0], spot[1] - (shift * halfSize(cam).w) / halfSize(cam).h);
    else ring('second', spot[0] - shift, spot[1]);
    const off = errorAt(cam, z);
    spotText.textContent = `At the ring: ${meters(z)} away. It sits ${shiftAt(cam, z).toFixed(1)} pixels apart in the two pictures`
      + `, and the distance is good to about ${off < 0.01 ? `${Math.max(1, Math.round(off * 1000))} mm` : `${Math.round(off * 100)} cm`}. Press a picture to measure another spot.`;
  }
  for (const name of ['first', 'depth']) {
    draw[name].canvas.addEventListener('click', (e) => {
      const box = e.currentTarget.getBoundingClientRect();
      spot = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height].map((v) => Math.min(1, Math.max(0, v)));
      showSpot();
    });
    // From the keyboard: Tab to a picture, then the arrow keys move the ring.
    draw[name].canvas.tabIndex = 0;
    draw[name].canvas.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
      if (!step) return;
      e.preventDefault();
      spot = spot.map((v, i) => Math.min(1, Math.max(0, v + step[i])));
      showSpot();
    });
  }

  // ---------- keeping up with the robot ----------
  /** Something in the pictures changed. */
  function changed() {
    picturesOld = depthOld = true;
    if (open) viewer.redraw();
  }
  room.onChange(changed);
  new MutationObserver(changed).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const poseKey = () => [...Object.values(viewer.place()), ...viewer.jointNames().map((n) => robot.joints[n].angle)].map((v) => v.toFixed(4)).join(',');
  let late = 0;
  viewer.onFrame(() => { // just before each frame of the 3D view is drawn
    if (!open) return;
    const key = poseKey();
    if (key !== lastKey) picturesOld = depthOld = true;
    lastKey = key;
    const eyes = eyesNow();
    cones[0].matrix.copy(eyes.first); cones[1].matrix.copy(eyes.second);
    if (picturesOld) {
      const wait = size.pictureMs - (performance.now() - picturesAt);
      if (wait <= 0) drawPictures(eyes);
      else if (!late) late = setTimeout(() => { late = 0; if (open) viewer.redraw(); }, wait);
    }
    if (toDo.length) work();
    else if (depthOld && !job && !picturesOld) startJob(eyes);
  });

  // ---------- the panel's buttons ----------
  const press = (attribute, run) => panel.querySelectorAll(`[data-${attribute}]`).forEach((b) => b.addEventListener('click', () => {
    panel.querySelectorAll(`[data-${attribute}]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run(b.dataset[attribute]);
  }));
  press('camera', (id) => api.choose(id));
  press('pictures', (which) => { setPictures(which); showSpot(); changed(); });
  const cloudSwitch = room.addSwitch('Point cloud', () => look()), showRobot = panel.querySelector('[data-show="robot"]');
  cloudSwitch.input.checked = cloudAtStart;
  function look() {
    const cloudOn = open && cloudSwitch.input.checked;
    cloudSwitch.el.hidden = !open;
    cloud.visible = cloudOn;
    showRobot.parentNode.hidden = !cloudOn;
    // With the points on, the room turns dark, so the points stand out on the things they are on.
    viewer.sensorLook(cloudOn ? cam.light || 1 : 0);
    viewer.showRobot(!cloudOn || showRobot.checked);
    viewer.redraw();
  }
  showRobot.addEventListener('change', look);

  // ---------- open and close ----------
  const api = {
    get camera() { return cam.id; },
    get cloudOn() { return cloudSwitch.input.checked; },
    choose(id) {
      const c = list.find((x) => x.id === id);
      if (!c || c === cam) return;
      choose(c);
      look();
      panel.querySelectorAll('[data-camera]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.camera === id)));
    },
    show() {
      if (open) return;
      open = true;
      floorFrame.visible = true;
      look();
      changed();
    },
    hide() {
      if (!open) return;
      open = false;
      clearTimeout(timer); timer = 0;
      job = null;
      floorFrame.visible = false;
      look();
    },
  };
  panel.stereo = api;
  choose(list.find((c) => c.id === id) || list[0]);
  panel.querySelectorAll('[data-camera]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.camera === cam.id)));
  api.show();
  return api;
}
