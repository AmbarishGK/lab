// Robot viewer: loads a URDF with urdf-loader and three.js, builds one slider per joint.
// Plain ES module, no build step. Third-party code lives in vendor/.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Group, Box3, Vector3,
  HemisphereLight, DirectionalLight, Mesh, PlaneGeometry, CircleGeometry, ShadowMaterial, GridHelper,
  MeshStandardMaterial, LoadingManager, PCFShadowMap, SRGBColorSpace,
  Raycaster, Vector2,
  OrbitControls, GLTFLoader, MeshoptDecoder, URDFLoader
} from '../../vendor/lab-vendor.min.js';
import { createCollisionChecker } from './collision.js';
import { motionSteps, MOVE_MS, HOLD_MS, prefersLessMotion } from './motion.js';

const DEG = 180 / Math.PI;
const fmtDeg = (rad) => {
  const d = rad * DEG;
  return (Math.abs(d) < 0.05 ? 0 : d).toFixed(1) + '°';
};
// Sliding (prismatic) joints move in meters; show millimeters.
const fmtMm = (m) => {
  const mm = m * 1000;
  return (Math.abs(mm) < 0.05 ? 0 : mm).toFixed(1) + ' mm';
};
const isSliding = (joint) => joint.jointType === 'prismatic';
const fmtJoint = (joint, v) => (isSliding(joint) ? fmtMm(v) : fmtDeg(v));
// Padlock icons for the lock buttons (the button's aria-label says what it does).
const LOCK_PATH = 'M5 11h14v10H5z';
const LOCK_OPEN = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="${LOCK_PATH}" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const LOCK_SHUT = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="${LOCK_PATH}" fill="currentColor" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const homeValue = (o, joint) => {
  const v = o.home && joint.name in o.home ? o.home[joint.name] : 0;
  return Math.min(joint.limit.upper, Math.max(joint.limit.lower, v));
};
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

/**
 * @param {object} o
 * @param {HTMLElement} o.viewport    element that holds the canvas
 * @param {HTMLElement} o.sliders     element to put the joint sliders in
 * @param {HTMLElement} o.status      loading / error message element
 * @param {string}      o.urdf        URL of the URDF file (relative to the page)
 * @param {object}      o.joints      { urdfJointName: { label, help, group } }; group adds a heading above the slider
 * @param {Array}       o.presets     [{ id, label, values: { jointName: radians } }]
 * @param {HTMLElement} o.presetBar   element to put preset buttons in
 * @param {HTMLElement} o.resetButton button that returns every joint to the start pose (o.home, or 0)
 * @param {HTMLElement} o.resetView   button that returns the camera to the start view
 * @param {number[]}    o.viewDir     camera direction from the robot, in three.js (Y-up) axes
 * @param {HTMLElement} [o.note]      message shown in the 3D view when a move is stopped
 * @param {HTMLElement} [o.dofCount]  element that shows how many joints (DOF) the robot has
 * @param {string} [o.dofText]  text for that element, when the plain joint count would mislead
 *   (for example '7 DOF + gripper', since an arm's DOF usually leaves out the gripper)
 * @param {HTMLInputElement} [o.collisionToggle]  checkbox: stop moves that make the robot hit itself or the floor
 * @param {HTMLInputElement} [o.numbersToggle]    checkbox: show joint numbers in the 3D view
 * @param {HTMLInputElement} [o.floorToggle]      checkbox: show a solid floor under the robot (remembered in this browser)
 * @param {HTMLElement} [o.viewButtons] buttons with data-view="front|side|top|under" that move the camera
 * @param {HTMLButtonElement} [o.underButton] the "under" view button (turned off while the solid floor is on)
 * @param {HTMLElement} [o.sliderHint]   line under the sliders, shown while more joints are below
 * @param {object}      [o.collision] { voxel, ignore, floor, floorMargin } passed to createCollisionChecker
 * @param {object}      [o.linkLabels] { urdfLinkName: 'plain name' } used in messages
 * @param {object}      [o.home]      start pose { jointName: value }, also used by the Reset button (default: all 0)
 * @param {boolean}     [o.meshColors] use the colors stored in the GLB meshes instead of the URDF material colors
 * @param {string}      [o.floorName] what the floor is called in messages (default 'table')
 */
export function createRobotViewer(o) {
  const setStatus = (text, isError = false) => {
    o.status.textContent = text;
    o.status.hidden = !text;
    o.status.classList.toggle('is-error', isError);
  };

  // ---------- renderer ----------
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    setStatus('Your browser could not start 3D graphics (WebGL). Try another browser or device.', true);
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.domElement.setAttribute('aria-label', '3D view of the robot. Drag to turn, pinch or scroll to zoom.');
  renderer.domElement.setAttribute('role', 'img');
  o.viewport.prepend(renderer.domElement);
  // A phone can take the 3D graphics away from a page (for example when many tabs are open).
  // Say so, instead of leaving an empty view, and draw again when the graphics come back.
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // this lets the browser give the graphics back later
    setStatus('The 3D view stopped because the browser needed the graphics memory. Wait a moment, or reload the page.', true);
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    setStatus(isReady ? '' : 'Loading model…');
    requestRender();
  });

  // ---------- scene ----------
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.01, 20);
  const hemi = new HemisphereLight(0xffffff, 0x8a8f9c, 1.6);
  scene.add(hemi);
  const key = new DirectionalLight(0xffffff, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  const fill = new DirectionalLight(0xffffff, 0.6);
  scene.add(fill);

  const shadowMat = new ShadowMaterial({ opacity: 0.18 });
  const ground = new Mesh(new PlaneGeometry(4, 4), shadowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  let grid = null;

  // Optional solid floor (the "Show a solid floor" check box). When it is on,
  // it takes the shadows and the see-through shadow plane is hidden.
  const floorMat = new MeshStandardMaterial({ color: 0xdde1e9, roughness: 0.95, metalness: 0 });
  const solidFloor = new Mesh(new CircleGeometry(1, 96), floorMat);
  solidFloor.rotation.x = -Math.PI / 2;
  solidFloor.receiveShadow = true;
  solidFloor.visible = false;
  scene.add(solidFloor);
  let stageOn = true;
  const solidOn = () => !!o.floorToggle && o.floorToggle.checked;
  function updateStage() {
    solidFloor.visible = stageOn && solidOn();
    ground.visible = stageOn && !solidOn();
    if (grid) grid.visible = stageOn;
    controls.maxPolarAngle = solidOn() ? ABOVE_FLOOR : ANY_ANGLE;
    controls.update(); // moves the camera back above a solid floor if it was under it
    if (o.underButton) {
      o.underButton.disabled = solidOn();
      o.underButton.title = solidOn() ? 'Turn off the solid floor to look from under the robot' : '';
    }
    requestRender();
  }
  const FLOOR_KEY = 'lab-solid-floor';
  if (o.floorToggle) {
    try { const v = localStorage.getItem(FLOOR_KEY); if (v !== null) o.floorToggle.checked = v === '1'; } catch { /* no storage */ }
    o.floorToggle.addEventListener('change', () => {
      try { localStorage.setItem(FLOOR_KEY, o.floorToggle.checked ? '1' : '0'); } catch { /* no storage */ }
      updateStage();
    });
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.screenSpacePanning = true;
  // Stay above a solid floor. With the see-through floor you may look from under the robot.
  const ABOVE_FLOOR = Math.PI * 0.495, ANY_ANGLE = Math.PI * 0.995;
  controls.maxPolarAngle = ABOVE_FLOOR;

  // ---------- render on demand (keeps phones cool and smooth) ----------
  let frameReq = 0;
  let tween = null;
  let motion = null; // the Play motion loop, see "Play motion" below
  const requestRender = () => { if (!frameReq) frameReq = requestAnimationFrame(frame); };
  function frame(now) {
    frameReq = 0;
    if (!inView()) { /* paused: draw, but do not move */ }
    else if (tween) stepTween(now);
    else if (motion) stepMotion(now);
    const moving = controls.update();
    renderer.render(scene, camera);
    updateTags();
    // While the robot holds a pose in Play motion, a timer wakes the loop instead of drawing every frame.
    // A move pauses while the 3D view is off screen or the tab is hidden, and goes on when it is back.
    if (moving || ((tween || (motion && motion.holdUntil === null)) && inView())) requestRender();
  }
  controls.addEventListener('change', requestRender);

  // ---------- pause while the 3D view is not seen (saves battery on phones) ----------
  let onScreen = true;
  let pausedAt = null;
  const inView = () => onScreen && !document.hidden;
  function syncPause() {
    const now = performance.now();
    if (!inView()) { if (pausedAt === null) pausedAt = now; return; }
    if (pausedAt === null) return;
    // Shift the clocks by the paused time, so a move goes on from where it stopped.
    const gap = now - pausedAt;
    pausedAt = null;
    if (tween && tween.start !== null) tween.start += gap;
    if (motion && motion.holdUntil !== null) motion.holdUntil += gap;
    requestRender();
  }
  if (typeof IntersectionObserver === 'function') {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      syncPause();
    }).observe(o.viewport);
  }
  document.addEventListener('visibilitychange', syncPause);

  const resize = () => {
    const w = o.viewport.clientWidth, h = o.viewport.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
  };
  new ResizeObserver(resize).observe(o.viewport);

  // ---------- theme ----------
  function applyTheme() {
    const dark = isDark();
    shadowMat.opacity = dark ? 0.4 : 0.18;
    hemi.groundColor.set(dark ? 0x4a4f5c : 0x8a8f9c);
    floorMat.color.set(dark ? 0x3a3f4a : 0xdde1e9);
    if (grid) {
      grid.material.color = new Color(dark ? 0x4a5062 : 0xc9cfdc);
      grid.material.opacity = dark ? 0.5 : 0.6;
    }
    requestRender();
  }
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- loading ----------
  const manager = new LoadingManager();
  const gltf = new GLTFLoader(manager);
  gltf.setMeshoptDecoder(MeshoptDecoder);
  const loader = new URDFLoader(manager);
  loader.parseCollision = false;
  // Meshes are GLB (converted from the upstream mesh files, see SOURCE.md).
  loader.loadMeshCb = (path, _manager, urdfMaterial, done) => {
    gltf.load(path, (res) => {
      // URDF colors are written as sRGB values; urdf-loader stores them as-is.
      const c = urdfMaterial ? urdfMaterial.color : new Color(0.8, 0.8, 0.8);
      const urdfColor = new Color().setRGB(c.r, c.g, c.b, SRGBColorSpace);
      res.scene.traverse((m) => {
        if (!m.isMesh) return;
        // Models converted from MJCF keep one color per part inside the GLB (already linear).
        const color = o.meshColors && m.material && m.material.color ? m.material.color.clone() : urdfColor;
        m.material = new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true });
        m.castShadow = true;
      });
      done(res.scene);
    }, undefined, (err) => done(null, err));
  };

  let robot = null;
  let checker = null;
  let loadFailed = false;
  const holder = new Group();
  holder.rotation.x = -Math.PI / 2; // URDF is Z-up, three.js is Y-up
  scene.add(holder);
  const sliders = new Map();       // joint name -> { joint, input, output, num, label, row, lockButton }
  // Locked joints: joint name -> the value it is held at. A locked joint does not move,
  // whatever moves the robot (slider, drag, keys, game controller, poses, Play motion).
  const locks = new Map();
  const lockListeners = [];
  const jointMeshes = new Map();   // joint name -> meshes that move with this joint's own link

  manager.onProgress = (_url, loaded, total) => {
    if (!loadFailed) setStatus(`Loading model… ${loaded} of ${total} files`);
  };
  manager.onError = (url) => {
    loadFailed = true;
    setStatus('Could not load the robot model. Check your connection and reload the page.', true);
    console.error('Failed to load', url);
  };
  manager.onLoad = () => {
    if (loadFailed || !robot) return;
    // Measure at the start pose, even if a slider was moved while the meshes were loading.
    atStartPose(frameRobot);
    // Build the collision check after the first frame is on screen (it takes a moment on phones).
    setTimeout(() => {
      try {
        checker = atStartPose(() => createCollisionChecker(robot, o.collision || {}));
      } catch (err) {
        console.warn('Collision check is off: could not build it.', err);
        checker = null;
        if (o.collisionToggle) o.collisionToggle.disabled = true;
      }
    }, 60);
    setStatus('');
    o.viewport.classList.add('is-ready');
    requestRender();
    isReady = true;
    readyCallbacks.splice(0).forEach(runReady);
  };
  let isReady = false;
  const readyCallbacks = [];
  // An error in a page's own code must not stop the robot from loading.
  const runReady = (f) => { try { f(api); } catch (err) { console.error(err); } };

  setStatus('Loading model…');
  loader.load(o.urdf, (r) => {
    robot = r;
    holder.add(robot);
    buildSliders();
  }, undefined, () => {
    loadFailed = true;
    setStatus('Could not load the robot model. Check your connection and reload the page.', true);
  });

  // Run fn with every joint at the start pose, then put the joints back where they were.
  function atStartPose(fn) {
    const was = new Map();
    for (const [name, s] of sliders) {
      was.set(name, s.joint.angle);
      robot.setJointValue(name, homeValue(o, s.joint));
    }
    try {
      return fn();
    } finally {
      for (const [name, v] of was) robot.setJointValue(name, v);
      holder.updateMatrixWorld(true);
    }
  }

  // Fit the camera and floor to the robot, at its start pose.
  let homeView = null;
  function frameRobot() {
    holder.updateMatrixWorld(true);
    const box = new Box3().setFromObject(holder);
    holder.position.y -= box.min.y;                  // stand on the floor
    holder.updateMatrixWorld(true);
    box.setFromObject(holder);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const radius = Math.max(size.x, size.y, size.z);

    grid = new GridHelper(radius * 4, 16);
    grid.material.transparent = true;
    grid.material.depthWrite = false;
    grid.position.y = radius * 0.001; // just above the solid floor, so the lines stay sharp
    scene.add(grid);
    ground.scale.setScalar(radius * 2);
    solidFloor.scale.setScalar(radius * 2);
    updateStage();

    key.position.set(radius * 1.5, radius * 3, radius * 2);
    key.target.position.set(center.x, 0, center.z);
    const s = key.shadow.camera;
    s.left = s.bottom = -radius * 1.6; s.right = s.top = radius * 1.6;
    s.near = 0.01; s.far = radius * 8;
    s.updateProjectionMatrix();
    fill.position.set(-radius * 2, radius, -radius);

    const target = new Vector3(center.x, size.y * 0.42, center.z);
    const dir = new Vector3(...(o.viewDir || [1, 0.6, 1])).normalize();
    const dist = radius / Math.tan((camera.fov * Math.PI / 180) / 2) * 0.78;
    homeView = { target, pos: target.clone().addScaledVector(dir, dist) };
    controls.minDistance = radius * 0.6;
    controls.maxDistance = radius * 8;
    camera.near = radius / 100; camera.far = radius * 40;
    camera.updateProjectionMatrix();
    resetView();
    applyTheme();
  }
  function resetView() {
    if (!homeView) return;
    camera.position.copy(homeView.pos);
    controls.target.copy(homeView.target);
    controls.update();
    requestRender();
  }

  // ---------- sliders ----------
  function movableJoints() {
    // Tree order, from the base out to the tip.
    const list = [];
    robot.traverse((c) => {
      // A mimic joint (one that copies another joint, like the second Panda finger) gets no slider.
      if (c.isURDFJoint && c.jointType !== 'fixed' && !c.isURDFMimicJoint && !c.mimicJoint) list.push(c);
    });
    return list;
  }

  function collectLinkMeshes(joint) {
    // Meshes of the link this joint moves, but not of the links further out.
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (ch.isURDFJoint) continue;
        if (ch.isMesh) out.push(ch);
        walk(ch);
      }
    };
    joint.children.filter((c) => c.isURDFLink).forEach(walk);
    return out;
  }

  let activeJoint = null;
  function highlight(name, on) {
    // Meshes may still be loading on the first touch, so collect lazily.
    let list = jointMeshes.get(name);
    if (!list || !list.length) { list = collectLinkMeshes(robot.joints[name]); jointMeshes.set(name, list); }
    const em = isDark() ? 0x6f8fe0 : 0x3c58a6;
    list.forEach((m) => { m.material.emissive.setHex(on ? em : 0x000000); m.material.emissiveIntensity = on ? 0.35 : 0; });
    activeJoint = on ? name : (activeJoint === name ? null : activeJoint);
    const tag = tags.get(name);
    if (tag) tag.classList.toggle('is-active', on);
    requestRender();
  }

  // ---------- collision: stop a move before the robot hits itself or the floor ----------
  const blocking = () => !!checker && (!o.collisionToggle || o.collisionToggle.checked);
  const label = (link) => (o.linkLabels && o.linkLabels[link]) || link.replace(/_link$/, '').replace(/_/g, ' ');

  function describe(hit) {
    if (hit.pairs.length) {
      const [a, b] = hit.pairs[0];
      return `Stopped here: the ${label(b)} would hit the ${label(a)}.`;
    }
    if (hit.floor.length) return `Stopped here: the ${label(hit.floor[0])} would go into the ${o.floorName || 'table'}.`;
    return '';
  }

  let noteTimer = 0;
  function showNote(text) {
    if (!o.note) return;
    o.note.textContent = text;
    o.note.hidden = !text;
    clearTimeout(noteTimer);
    if (text) noteTimer = setTimeout(() => { o.note.hidden = true; }, 3000);
  }

  // ---------- blinking parts ----------
  // A part blinks red to show why it did not move: fast when it would hit something
  // (the collision check is on), slower while it is held still by a joint lock.
  const BLINK_HIT = 90, BLINK_LOCK = 300; // ms per on or off step
  const blinks = new Map(); // mesh -> { until, period }
  let blinkTimer = 0;
  function blinkMeshes(meshes, ms, period) {
    const until = performance.now() + ms;
    for (const m of meshes) {
      const b = blinks.get(m);
      if (b) { b.until = Math.max(b.until, until); b.period = Math.min(b.period, period); }
      else blinks.set(m, { until, period });
    }
    if (!blinkTimer && blinks.size) blinkTimer = setInterval(blinkTick, 40);
    blinkTick();
  }
  function blinkTick() {
    const now = performance.now();
    for (const [m, b] of blinks) {
      const on = now < b.until && Math.floor(now / b.period) % 2 === 0;
      m.material.emissive.setHex(on ? 0xd32f2f : 0x000000);
      m.material.emissiveIntensity = on ? 0.6 : 0;
      if (now >= b.until) blinks.delete(m);
    }
    if (!blinks.size) {
      clearInterval(blinkTimer);
      blinkTimer = 0;
      if (activeJoint) highlight(activeJoint, true);
    }
    requestRender();
  }
  const linkMeshes = (n) => {
    const link = robot.links[n], meshes = [];
    if (!link) return meshes;
    const walk = (node) => { for (const ch of node.children) { if (ch.isURDFJoint) continue; if (ch.isMesh) meshes.push(ch); walk(ch); } };
    walk(link);
    return meshes;
  };
  // Parts that would hit: fast blink.
  function flashLinks(names) {
    blinkMeshes(names.flatMap(linkMeshes), 900, BLINK_HIT);
  }
  // Locked parts held back from a move: slow blink for ms.
  function blinkLocked(jointNames, ms) {
    const meshes = [];
    for (const n of jointNames) {
      let list = jointMeshes.get(n);
      if (!list || !list.length) { list = collectLinkMeshes(robot.joints[n]); jointMeshes.set(n, list); }
      meshes.push(...list);
    }
    blinkMeshes(meshes, Math.max(ms, 600), BLINK_LOCK);
  }

  function reportHit(hit) {
    showNote(describe(hit));
    const names = new Set();
    hit.pairs.slice(0, 1).forEach(([a, b]) => { names.add(a); names.add(b); });
    if (!hit.pairs.length) hit.floor.forEach((n) => names.add(n));
    flashLinks([...names]);
  }

  // Keep the slider, the angle text and the screen-reader text in step with the joint.
  function syncSlider(name) {
    const s = sliders.get(name);
    const v = s.joint.angle;
    s.input.value = String(v);
    s.output.textContent = fmtJoint(s.joint, v);
    s.input.setAttribute('aria-valuetext', isSliding(s.joint) ? `${(v * 1000).toFixed(1)} millimeters` : `${(v * DEG).toFixed(1)} degrees`);
  }

  // Order in which joints were last moved by hand, so Reset can undo the latest first.
  const lastMoved = new Map();
  let moveCount = 0;
  function setJoint(name, rad) {
    const s = sliders.get(name);
    if (!s) return;
    if (locks.has(name)) {
      if (Math.abs(rad - locks.get(name)) > 1e-9) {
        showNote(`J${s.num} ${s.label} is locked. Unlock it to move it.`);
        blinkLocked([name], 600);
      }
      syncSlider(name);
      return;
    }
    const lo = s.joint.limit.lower, hi = s.joint.limit.upper;
    let v = Math.min(hi, Math.max(lo, rad));
    const prev = s.joint.angle;
    if (v !== prev) lastMoved.set(name, ++moveCount);
    robot.setJointValue(name, v);
    if (blocking() && v !== prev && checker.collides()) {
      // Was the robot already touching before this move? Then do not trap it there.
      robot.setJointValue(name, prev);
      const wasFree = !checker.collides();
      if (wasFree) {
        // Find the last free angle between prev and v.
        let free = prev, bad = v;
        for (let i = 0; i < 14; i++) {
          const mid = (free + bad) / 2;
          robot.setJointValue(name, mid);
          if (checker.collides()) bad = mid; else free = mid;
        }
        // Name the parts that touch first, just past the stop.
        robot.setJointValue(name, bad);
        const hit = checker.check();
        robot.setJointValue(name, free);
        reportHit(hit);
      } else {
        robot.setJointValue(name, v);
      }
    }
    syncSlider(name);
    requestRender();
  }

  // Move several joints at once (used by presets). Returns false if the move was stopped.
  // check = false skips the collision check (for moves that are already known to be clear).
  function setPose(values, check = true) {
    const checking = check && blocking();
    const prev = new Map();
    for (const [name, s] of sliders) prev.set(name, s.joint.angle);
    const wasFree = !checking || !checker.collides();
    for (const [name, v] of Object.entries(values)) {
      const s = sliders.get(name);
      if (s && !locks.has(name)) robot.setJointValue(name, Math.min(s.joint.limit.upper, Math.max(s.joint.limit.lower, v)));
    }
    let ok = true;
    if (checking && wasFree && checker.collides()) {
      const hit = checker.check({ stopAtFirst: true });
      for (const [name, v] of prev) robot.setJointValue(name, v);
      reportHit(hit);
      ok = false;
    }
    for (const name of sliders.keys()) syncSlider(name);
    requestRender();
    return ok;
  }

  function buildSliders() {
    o.sliders.textContent = '';
    let group = null;
    for (const joint of movableJoints()) {
      const name = joint.name;
      const info = (o.joints && o.joints[name]) || {};
      const lo = joint.limit.lower, hi = joint.limit.upper;
      const id = `joint-${name}`;
      // Optional headings for long joint lists (legs, arms, fingers).
      if (!info.group) group = null;
      else if (info.group !== group) {
        group = info.group;
        const h = document.createElement('h3');
        h.className = 'joint-group';
        h.textContent = group;
        o.sliders.appendChild(h);
      }

      const row = document.createElement('div');
      row.className = 'joint';
      const num = sliders.size + 1;
      row.innerHTML = `
        <div class="joint-top">
          <label for="${id}"><span class="joint-num" aria-hidden="true">J${num}</span><span class="visually-hidden">Joint ${num}:</span> <span class="joint-label"></span> <code class="joint-name"></code></label>
          <span class="joint-right">
            <output for="${id}" class="joint-value"></output>
            <button type="button" class="lock-button" aria-pressed="false">${LOCK_OPEN}</button>
          </span>
        </div>
        <input type="range" id="${id}" step="any">
        <div class="joint-limits" aria-hidden="true"><span></span><span></span></div>`;
      row.querySelector('.joint-label').textContent = info.label || name;
      row.querySelector('.joint-name').textContent = name;
      const [loEl, hiEl] = row.querySelectorAll('.joint-limits span');
      loEl.textContent = fmtJoint(joint, lo);
      hiEl.textContent = fmtJoint(joint, hi);

      const input = row.querySelector('input');
      // Exact URDF limits, in radians. Degrees are for display only.
      input.min = String(lo);
      input.max = String(hi);
      input.value = String(homeValue(o, joint));
      input.dataset.joint = name;
      if (info.help) input.title = info.help;
      const output = row.querySelector('output');
      const lockButton = row.querySelector('.lock-button');
      const label = info.label || name;
      sliders.set(name, { joint, input, output, num, label, row, lockButton });
      lockButton.setAttribute('aria-label', `Lock J${num} ${label}`);
      lockButton.title = 'Lock this joint where it is';
      lockButton.addEventListener('click', () => setLock(name, !locks.has(name)));

      input.addEventListener('input', () => { stopAll(); setJoint(name, parseFloat(input.value)); });
      // step="any" keeps the exact limits; give the keyboard 1° and 10° steps (1 and 10 mm when sliding).
      input.addEventListener('keydown', (e) => {
        const cur = parseFloat(input.value);
        const one = isSliding(joint) ? 0.001 : 1 / DEG, ten = isSliding(joint) ? 0.01 : 10 / DEG;
        const map = { ArrowRight: one, ArrowUp: one, ArrowLeft: -one, ArrowDown: -one, PageUp: ten, PageDown: -ten };
        let next = null;
        if (e.key in map) next = cur + map[e.key];
        else if (e.key === 'Home') next = lo;
        else if (e.key === 'End') next = hi;
        if (next === null) return;
        e.preventDefault();
        stopAll();
        setJoint(name, next);
      });
      const on = () => highlight(name, true), off = () => highlight(name, false);
      input.addEventListener('focus', on);
      input.addEventListener('blur', off);
      input.addEventListener('pointerenter', on);
      input.addEventListener('pointerleave', () => { if (document.activeElement !== input) off(); });

      o.sliders.appendChild(row);
      setJoint(name, parseFloat(input.value));
      addTag(name, num, info.label || name);
    }
    if (o.dofCount) o.dofCount.textContent = o.dofText || `${sliders.size} DOF`;
    addLockHint();
    buildPresets();
    updateHint();
  }

  // The slider list scrolls inside its own box. While more joints are below,
  // show a short line that says so; hide it once the list is at its end.
  function updateHint() {
    if (!o.sliderHint) return;
    const s = o.sliders;
    o.sliderHint.hidden = s.scrollHeight - s.clientHeight - s.scrollTop < 4;
  }
  if (o.sliderHint) {
    o.sliders.addEventListener('scroll', updateHint, { passive: true });
    new ResizeObserver(updateHint).observe(o.sliders);
  }

  // ---------- joint numbers in the 3D view ----------
  const tags = new Map(); // joint name -> element
  const tagLayer = document.createElement('div');
  tagLayer.className = 'joint-tags';
  tagLayer.setAttribute('aria-hidden', 'true'); // the same numbers are on the sliders
  o.viewport.appendChild(tagLayer);
  const tagPos = new Vector3();
  function addTag(name, num, text) {
    const el = document.createElement('span');
    el.className = 'joint-tag';
    el.textContent = String(num);
    el.title = `J${num} ${text}`;
    tagLayer.appendChild(el);
    tags.set(name, el);
  }
  const showTags = () => !o.numbersToggle || o.numbersToggle.checked;
  function updateTags() {
    tagLayer.hidden = !showTags() || !o.viewport.classList.contains('is-ready');
    if (tagLayer.hidden || !robot) return;
    const w = o.viewport.clientWidth, h = o.viewport.clientHeight;
    for (const [name, el] of tags) {
      robot.joints[name].getWorldPosition(tagPos).project(camera);
      const behind = tagPos.z > 1;
      el.hidden = behind;
      if (!behind) el.style.transform = `translate(${((tagPos.x + 1) / 2 * w).toFixed(1)}px, ${((1 - tagPos.y) / 2 * h).toFixed(1)}px)`;
    }
  }
  if (o.numbersToggle) o.numbersToggle.addEventListener('change', requestRender);
  if (o.collisionToggle) o.collisionToggle.addEventListener('change', () => showNote(''));

  // ---------- joint locks ----------
  // A short line above the sliders says what the lock buttons do, and an
  // "Unlock all" button shows under the poses while any joint is locked.
  let unlockAll = null;
  function addLockHint() {
    if (!o.sliders.parentNode.querySelector('.lock-hint')) {
      const hint = document.createElement('p');
      hint.className = 'lock-hint';
      hint.textContent = 'Press the lock next to a joint to hold it where it is. You can lock more than one. Poses, Play motion and dragging still move the other joints, and a locked part blinks red when a move wants to turn it.';
      o.sliders.parentNode.insertBefore(hint, o.sliders);
    }
    if (o.presetBar && !unlockAll) {
      unlockAll = document.createElement('button');
      unlockAll.type = 'button';
      unlockAll.className = 'button-outline unlock-all';
      unlockAll.textContent = 'Unlock all';
      unlockAll.hidden = true;
      unlockAll.addEventListener('click', () => { for (const name of [...locks.keys()]) setLock(name, false); });
      o.presetBar.parentNode.appendChild(unlockAll);
    }
  }
  function setLock(name, on) {
    const s = sliders.get(name);
    if (!s || on === locks.has(name)) return;
    stopAll();
    if (on) locks.set(name, s.joint.angle); else locks.delete(name);
    s.input.disabled = on;
    s.row.classList.toggle('is-locked', on);
    s.lockButton.setAttribute('aria-pressed', String(on));
    s.lockButton.innerHTML = on ? LOCK_SHUT : LOCK_OPEN;
    s.lockButton.setAttribute('aria-label', `${on ? 'Unlock' : 'Lock'} J${s.num} ${s.label}`);
    s.lockButton.title = on ? 'Unlock this joint' : 'Lock this joint where it is';
    if (unlockAll) unlockAll.hidden = !locks.size;
    showNote(on ? `J${s.num} ${s.label} is locked at ${fmtJoint(s.joint, s.joint.angle)}.` : '');
    lockListeners.forEach((f) => { try { f(new Map(locks)); } catch (err) { console.error(err); } });
  }
  // Joints that a pose would have to move away from where they are locked.
  // values: { joint: value }; joints not named go to the start pose, as in goTo.
  const LOCK_TOL = 0.5 / DEG; // half a degree (or half a millimeter): close enough to count as the same
  function lockConflicts(values) {
    const out = [];
    for (const [name, v] of locks) {
      const s = sliders.get(name);
      const lo = s.joint.limit.lower, hi = s.joint.limit.upper;
      const want = Math.min(hi, Math.max(lo, name in values ? values[name] : homeValue(o, s.joint)));
      const tol = isSliding(s.joint) ? 0.0005 : LOCK_TOL;
      if (Math.abs(want - v) > tol) out.push({ s, want, at: v });
    }
    return out;
  }
  // Say which locked joints a move wanted to turn, and that they stay where they are.
  function sayHeld(what, list) {
    const c = list[0];
    const more = list.length > 1 ? ` (and ${list.length - 1} more locked joint${list.length > 2 ? 's' : ''})` : '';
    showNote(`J${c.s.num} ${c.s.label} is locked, so it stays at ${fmtJoint(c.s.joint, c.at)}${more}. ${what} has it at ${fmtJoint(c.s.joint, c.want)}. The other joints still move.`);
  }

  // ---------- presets and reset ----------
  function stopTween() { tween = null; }
  function stepTween(now) {
    if (tween.start === null) tween.start = now;
    const t = Math.min(1, (now - tween.start) / tween.ms);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const [a, b] = tween.legs[tween.leg];
    const values = {};
    for (const name of Object.keys(a)) values[name] = a[name] + (b[name] - a[name]) * e;
    if (!setPose(values, tween.check)) { const done = tween.onEnd; tween = null; if (done) done(false); return; }
    if (t >= 1) {
      tween.leg += 1;
      tween.start = null;
      if (tween.leg >= tween.legs.length) { const done = tween.onEnd; tween = null; if (done) done(true); }
    }
  }
  // Does the straight move from pose a to pose b stay clear of collisions?
  // Leaves the robot at pose a. 12 steps is enough for the presets and keeps phones quick.
  function pathFree(a, b, steps = 12) {
    let free = true;
    for (let i = 1; i <= steps && free; i++) {
      const t = i / steps;
      for (const name of sliders.keys()) robot.setJointValue(name, a[name] + (b[name] - a[name]) * t);
      free = !checker.collides();
    }
    for (const name of sliders.keys()) robot.setJointValue(name, a[name]);
    return free;
  }
  // A way back to the start pose that stays clear, as a list of poses (the first is
  // `from`, the last is `home`), or null if none was found. Tries the straight move
  // first. If that hits, it brings joints home one at a time, last moved first (like
  // undoing your slider moves), and tries the rest together again after every step.
  // Only joints away from home are tried. The straight way is always checked in full;
  // the joint by joint search gives up after `ms` milliseconds so a big robot never
  // freezes the page. Leaves the robot at `from`.
  function wayHome(from, home, ms = 150) {
    let deadline = Infinity;
    const late = () => performance.now() > deadline;
    const clear = (pose) => {
      for (const name of sliders.keys()) robot.setJointValue(name, pose[name]);
      return !checker.collides();
    };
    // Same as pathFree, but looks at the end pose first and stops when time is up.
    const free = (a, b, steps = 12) => {
      if (!clear(b)) return false;
      for (let i = 1; i < steps; i++) {
        if (late()) return false;
        const t = i / steps, p = {};
        for (const name of sliders.keys()) p[name] = a[name] + (b[name] - a[name]) * t;
        if (!clear(p)) return false;
      }
      return true;
    };
    const way = [from];
    let cur = from, found = false;
    const away = () => [...sliders.keys()].filter((n) => Math.abs(cur[n] - home[n]) > 1e-9)
      .sort((x, y) => (lastMoved.get(y) || 0) - (lastMoved.get(x) || 0));
    for (let left = away(); !late(); left = away()) {
      if (!left.length || free(cur, home)) { found = true; break; }
      if (deadline === Infinity) deadline = performance.now() + ms;
      let moved = false;
      for (const name of left) {
        if (late()) break;
        const next = { ...cur, [name]: home[name] };
        if (free(cur, next)) { way.push(next); cur = next; moved = true; break; }
      }
      if (!moved) break;
    }
    for (const name of sliders.keys()) robot.setJointValue(name, from[name]);
    if (!found) return null;
    way.push(home);
    return way;
  }
  // Turn a list of poses into tween legs [[a, b], [b, c], ...].
  const legsOf = (way) => way.slice(1).map((b, i) => [way[i], b]);

  // opts.check: check for collisions on the way (default true).
  // opts.detour: may go through the start pose when the straight way would hit (default true).
  // opts.onEnd(ok): called when the move ends, ok is false if a collision stopped it.
  // opts.always: if no clear way is found, move straight there without the check
  // (only for a pose that is known to be clear, like the start pose).
  function goTo(values, ms = 700, opts = {}) {
    const { detour = true, onEnd = null, always = false, what = 'This pose', quiet = false } = opts;
    let { check = true } = opts;
    // Locked joints stay where they are; every other joint still goes to the pose.
    // The locked parts that the pose wanted to turn blink red while the rest moves.
    const held = locks.size ? lockConflicts(values) : [];
    if (held.length) {
      if (!quiet) sayHeld(what, held);
      blinkLocked(held.map((c) => c.s.joint.name), ms);
    }
    const from = {}, to = {}, home = {};
    for (const [name, s] of sliders) {
      const lo = s.joint.limit.lower, hi = s.joint.limit.upper;
      from[name] = s.joint.angle;
      home[name] = homeValue(o, s.joint);
      to[name] = locks.has(name) ? locks.get(name) : Math.min(hi, Math.max(lo, name in values ? values[name] : home[name]));
      if (locks.has(name)) home[name] = locks.get(name);
    }
    if (prefersLessMotion()) {
      const ok = setPose(to, check);
      if (onEnd) onEnd(ok);
      return;
    }
    // If the straight move would make the robot hit itself (for example a finger
    // passing through the thumb), go back through the start pose instead when that way is clear.
    let legs = [[from, to]];
    const toStart = Object.keys(to).every((n) => to[n] === home[n]);
    if (check && detour && blocking() && !checker.collides() && (toStart || !pathFree(from, to))) {
      // wayHome tries the straight way first, so going to the start pose needs no extra check.
      const toHome = wayHome(from, home);
      if (toHome && (toStart || pathFree(home, to))) {
        legs = [...legsOf(toHome), [home, to]].filter(([a, b]) => Object.keys(a).some((n) => Math.abs(a[n] - b[n]) > 1e-9));
        if (!legs.length) legs = [[from, to]];
      } else if (always) {
        check = false;
      }
    }
    for (const name of sliders.keys()) robot.setJointValue(name, from[name]);
    // Keep the whole move about as long as one straight move, however many legs it has.
    const legMs = legs.length > 1 ? Math.max(160, Math.round(ms * 1.4 / legs.length)) : ms;
    tween = { legs, leg: 0, ms: legMs, start: null, check, onEnd };
    requestRender();
  }
  // Reset: back to the start pose (o.home, or all joints at 0), always.
  // The start pose is clear, so Reset never stops part way: if no clear way back
  // was found, it moves straight there without the collision check.
  function resetPose() {
    stopMotion();
    stopTween();
    if (!robot) return;
    // The way was checked in steps, so a tiny touch between two steps can still stop
    // the move. Then finish it without the check.
    goTo({}, 700, { always: true, quiet: true, onEnd: (ok) => { if (!ok) { showNote(''); goTo({}, 300, { check: false, quiet: true }); } } });
    if (locks.size) showNote('Locked joints stay where they are. Press Unlock all to free them.');
  }
  function buildPresets() {
    if (!o.presetBar) return;
    o.presetBar.textContent = '';
    for (const p of o.presets || []) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'button-outline';
      b.textContent = p.label;
      b.dataset.preset = p.id;
      b.addEventListener('click', () => { stopMotion(); goTo(p.values, 700, { what: `The ${p.label} pose` }); });
      o.presetBar.appendChild(b);
    }
  }
  if (o.resetButton) o.resetButton.addEventListener('click', resetPose);

  // ---------- Play motion ----------
  // The robot moves through its poses in a loop until you press Stop, move a slider,
  // or pick a pose. Turning the camera does not stop it.
  // Each move in the loop is checked for collisions the first time it plays. Once it has
  // played without a stop, later loops skip the check, so big robots (H2 Plus) move smoothly.
  const steps = motionSteps(o);
  const playButton = o.playButton;
  let playListeners = [];
  const tellPlay = () => playListeners.forEach((f) => { try { f(!!motion); } catch (err) { console.error(err); } });
  function syncPlayButton() {
    if (!playButton) return;
    // The label says what the button does next. The symbol is hidden from screen readers.
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = motion ? '■' : '▶';
    playButton.replaceChildren(icon, document.createTextNode(motion ? ' Stop motion' : ' Play motion'));
    playButton.classList.toggle('is-playing', !!motion);
  }
  function syncPlay() { syncPlayButton(); tellPlay(); }
  function playStep(i, fromLastStep) {
    const m = motion, step = m.steps[i];
    // A move from the last step's pose is the same move every loop; the first move starts from wherever the robot is.
    const known = fromLastStep && m.clean.has(i);
    const checked = !known && blocking();
    goTo(step.values, step.ms, {
      quiet: true,
      check: !known,
      detour: !fromLastStep,
      onEnd: (ok) => {
        if (motion !== m) return;
        m.atStep = ok;
        if (ok && fromLastStep && checked && blocking()) m.clean.add(i);
      },
    });
  }
  // play() runs the robot's own motion; play(list) runs a list of { values, ms, hold } (Teach mode).
  function play(list) {
    const own = Array.isArray(list) ? list.filter((st) => st && st.values) : steps;
    if (own.length < 2 || !robot) return;
    if (motion) stopMotion();
    showNote('');
    if (locks.size && own.some((st) => lockConflicts(st.values).length)) {
      showNote('Locked joints stay where they are while the motion plays. They blink when the motion wants to turn them.');
    }
    motion = { steps: own.map((st) => ({ values: st.values, ms: st.ms ?? MOVE_MS, hold: st.hold ?? HOLD_MS })), i: 0, holdUntil: null, timer: 0, atStep: false, clean: new Set(), custom: own !== steps };
    playStep(0, false);
    syncPlay();
    requestRender();
  }
  function stopMotion() {
    if (!motion) return;
    clearTimeout(motion.timer);
    motion = null;
    syncPlay();
  }
  function stopAll() { stopTween(); stopMotion(); }
  function stepMotion(now) {
    // With "reduce motion" on, the robot jumps between poses, so it stays longer at each one.
    if (motion.holdUntil === null) {
      const hold = motion.steps[motion.i].hold;
      motion.holdUntil = now + (prefersLessMotion() ? Math.max(hold, 1500) : hold);
    }
    if (now < motion.holdUntil) {
      clearTimeout(motion.timer);
      motion.timer = setTimeout(requestRender, motion.holdUntil - now);
      return;
    }
    const fromLastStep = motion.atStep;
    motion.i = (motion.i + 1) % motion.steps.length;
    motion.holdUntil = null;
    motion.atStep = false;
    playStep(motion.i, fromLastStep);
  }
  if (playButton && steps.length) {
    playButton.addEventListener('click', () => (motion ? stopMotion() : play()));
    // Show the button once the robot has loaded.
    readyCallbacks.push(() => { syncPlayButton(); playButton.hidden = false; });
  }
  if (o.resetView) o.resetView.addEventListener('click', resetView);

  // ---------- drag a part to move its joint ----------
  // Press on a part and drag: the joint that moves that part turns (or slides) with the pointer.
  // Press on the base or on empty space to turn the view as before. A check box can turn this off;
  // it starts off on touch screens, where one finger usually turns the view.
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const tmpA = new Vector3(), tmpB = new Vector3(), tmpC = new Vector3();
  let drag = null;
  const dragOn = () => !o.dragToggle || o.dragToggle.checked;
  if (o.dragToggle) o.dragToggle.checked = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  function rayFrom(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }
  // The movable joint that moves the part under the pointer, or null (base, empty space).
  function pickPart(e) {
    if (!robot || !isReady) return null;
    rayFrom(e);
    const hit = raycaster.intersectObject(holder, true).find((h) => h.object.isMesh);
    if (!hit) return null;
    for (let n = hit.object; n && n !== holder; n = n.parent) {
      if (!n.isURDFJoint) continue;
      // via: the joint that moves this part; mult: how much it turns for one unit of the slider joint.
      if (sliders.has(n.name)) return { name: n.name, via: n.name, mult: 1, mesh: hit.object, point: hit.point };
      if (n.mimicJoint && sliders.has(n.mimicJoint)) return { name: n.mimicJoint, via: n.name, mult: n.multiplier ?? 1, mesh: hit.object, point: hit.point };
    }
    return null;
  }
  const toScreen = (v, out) => {
    const r = renderer.domElement.getBoundingClientRect();
    tmpC.copy(v).project(camera);
    return out.set((tmpC.x + 1) / 2 * r.width, (1 - tmpC.y) / 2 * r.height);
  };
  const sA = new Vector2(), sB = new Vector2();
  // How far, in pixels, the grabbed point moves on screen for one radian (or one meter) of the joint.
  // For a part moved by a mimic joint (a finger joint that follows another), this is per unit of the slider joint.
  function screenRate(d) {
    const joint = robot.joints[d.via];
    const axis = tmpA.copy(joint.axis).transformDirection(joint.matrixWorld);
    const p = d.mesh.localToWorld(tmpB.copy(d.local));
    toScreen(p, sA);
    if (joint.jointType === 'prismatic') {
      toScreen(p.addScaledVector(axis, 0.01), sB);
      return sB.sub(sA).multiplyScalar(100 * d.mult);
    }
    const pivot = new Vector3().setFromMatrixPosition(joint.matrixWorld);
    const r = p.clone().sub(pivot);
    r.addScaledVector(axis, -r.dot(axis)); // part of the lever arm across the axis
    const t = axis.clone().cross(r);       // way the point moves when the joint turns
    toScreen(p.addScaledVector(t, 0.01), sB);
    return sB.sub(sA).multiplyScalar(100 * d.mult);
  }
  o.viewport.addEventListener('pointerdown', (e) => {
    if (drag) { e.stopPropagation(); return; } // a second finger while dragging does nothing
    if (!dragOn() || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.target !== renderer.domElement) return;
    const hit = pickPart(e);
    if (!hit) return;
    if (locks.has(hit.name)) {
      const s = sliders.get(hit.name);
      e.stopPropagation(); // the view does not turn either
      e.preventDefault();
      showNote(`J${s.num} ${s.label} is locked. Unlock it to move it.`);
      blinkLocked([hit.name], 600);
      return;
    }
    e.stopPropagation(); // the view does not turn
    e.preventDefault();
    stopAll();
    clearHover();
    drag = { ...hit, id: e.pointerId, x: e.clientX, y: e.clientY, local: hit.mesh.worldToLocal(hit.point.clone()) };
    o.viewport.setPointerCapture(e.pointerId);
    renderer.domElement.style.cursor = 'grabbing';
    highlight(drag.name, true);
  }, true);
  o.viewport.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      const rate = screenRate(drag);
      const len2 = Math.max(rate.lengthSq(), 30 * 30); // stops wild jumps when the move is along the view line
      const joint = robot.joints[drag.name];
      setJoint(drag.name, joint.angle + (dx * rate.x + dy * rate.y) / len2);
      return;
    }
    if (e.pointerType === 'mouse' && !e.buttons && dragOn()) hover(e);
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    highlight(drag.name, false);
    drag = null;
    renderer.domElement.style.cursor = '';
  };
  o.viewport.addEventListener('pointerup', endDrag);
  o.viewport.addEventListener('pointercancel', endDrag);
  o.viewport.addEventListener('lostpointercapture', endDrag);
  // With a mouse, a part that can be dragged lights up and the pointer changes (checked at most 10 times a second).
  let hoverAt = 0, hovered = null;
  function clearHover() {
    if (hovered && activeJoint === hovered) highlight(hovered, false);
    hovered = null;
    renderer.domElement.style.cursor = '';
  }
  function hover(e) {
    const now = performance.now();
    if (now - hoverAt < 100) return;
    hoverAt = now;
    const hit = pickPart(e);
    const name = hit ? hit.name : null;
    if (name === hovered) return;
    clearHover();
    if (name && !activeJoint) { hovered = name; highlight(name, true); }
    renderer.domElement.style.cursor = name ? 'move' : '';
  }
  renderer.domElement.addEventListener('pointerleave', () => { if (!drag) clearHover(); });
  // The hint under the view says what a drag does now.
  const hintLong = o.viewport.querySelector('.hint-long'), hintShort = o.viewport.querySelector('.hint-short');
  const hintText = hintLong ? hintLong.textContent : '', hintShortText = hintShort ? hintShort.textContent : '';
  function syncDragHint() {
    const on = dragOn() && !!o.dragToggle;
    if (hintLong) hintLong.textContent = on ? 'Drag a part to move it · Drag empty space to turn · Scroll to zoom' : hintText;
    if (hintShort) hintShort.textContent = on ? 'Drag a part to move it · Drag around it to turn' : hintShortText;
  }
  syncDragHint();
  if (o.dragToggle) o.dragToggle.addEventListener('change', () => { clearHover(); syncDragHint(); });

  // Named camera views. URDF x points to the robot's front and y to its left;
  // in the 3D scene they are +x and -z (y is up).
  const VIEW_DIRS = { front: [1, 0, 0], side: [0, 0, -1], top: [0.001, 1, 0], under: [0.001, -1, 0] };
  function showView(name) {
    if (!homeView || !VIEW_DIRS[name]) return;
    if (name === 'under' && solidOn()) return;
    const dist = homeView.pos.distanceTo(homeView.target);
    const dir = new Vector3(...VIEW_DIRS[name]).normalize();
    controls.target.copy(homeView.target);
    camera.position.copy(homeView.target).addScaledVector(dir, dist);
    controls.update();
    requestRender();
  }
  if (o.viewButtons) {
    o.viewButtons.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
  }
  const round3 = (x) => Math.round(x * 1000) / 1000;

  const api = {
    get robot() { return robot; },
    setJoint, setPose, goTo, resetView,
    // Joint locks: setLock(name, on), locks() -> Map(name -> value), onLockChange(f(map)).
    setLock,
    locks: () => new Map(locks),
    onLockChange: (f) => { lockListeners.push(f); },
    // Play motion: start, stop, and whether it is playing.
    play, stop: stopMotion,
    get playing() { return !!motion; },
    // True only for the robot's own motion (not a Teach mode list), for share links.
    get playingOwn() { return !!motion && !motion.custom; },
    // f(playing) runs when Play motion starts or stops.
    onPlayChange: (f) => { playListeners.push(f); },
    // Joint list for other panels: [{ name, label, group, num, lower, upper, sliding }].
    joints: () => [...sliders].map(([name, sl], i) => {
      const info = (o.joints && o.joints[name]) || {};
      return { name, label: info.label || name, group: info.group || '', num: i + 1, lower: sl.joint.limit.lower, upper: sl.joint.limit.upper, sliding: isSliding(sl.joint) };
    }),
    // Move one joint by a small step (keeps the collision check). Returns the new value.
    nudge: (name, delta) => {
      const sl = sliders.get(name);
      if (!sl || !delta) return sl ? sl.joint.angle : 0;
      stopAll();
      setJoint(name, sl.joint.angle + delta);
      return sl.joint.angle;
    },
    highlight: (name, on) => { if (robot && sliders.has(name)) highlight(name, on); },
    presets: () => (o.presets || []).map((p) => ({ id: p.id, label: p.label })),
    // Go to a preset by id, or to the start pose with 'home'.
    goToPreset: (id) => {
      stopMotion();
      if (id === 'home') { resetPose(); return; }
      const p = (o.presets || []).find((x) => x.id === id);
      if (p) goTo(p.values);
    },
    get collision() { return checker; },
    jointNames: () => [...sliders.keys()],
    // Current pose and start pose, { jointName: value }.
    pose: () => Object.fromEntries([...sliders].map(([n, sl]) => [n, sl.joint.angle])),
    homePose: () => Object.fromEntries([...sliders].map(([n, sl]) => [n, homeValue(o, sl.joint)])),
    // Camera as [x, y, z, targetX, targetY, targetZ], and back.
    getView: () => [...camera.position.toArray(), ...controls.target.toArray()].map(round3),
    setView: (v) => {
      if (!Array.isArray(v) || v.length !== 6 || !v.every(Number.isFinite)) return;
      camera.position.set(v[0], v[1], v[2]);
      controls.target.set(v[3], v[4], v[5]);
      controls.update();
      requestRender();
    },
    showView,
    // Turn the solid floor on or off without saving the choice (used for shared links).
    setFloor: (on) => { if (o.floorToggle) { o.floorToggle.checked = !!on; updateStage(); } },
    // Run f(api) once the model is loaded and framed (now, if it already is).
    onReady: (f) => { if (isReady) runReady(f); else readyCallbacks.push(f); },
    // Hide the floor grid, shadow and solid floor, for clean images of the robot.
    showStage: (on) => { stageOn = on; updateStage(); },
    render: () => renderer.render(scene, camera),
  };
  return api;
}
