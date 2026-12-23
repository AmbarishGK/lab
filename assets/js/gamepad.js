// Game controller panel: a 3D controller that shows which stick or button moves which joint,
// and drives the robot from a real controller (browser Gamepad API) or from the 3D one.
//
// The joints are split into groups of up to 6 (the joint groups from the page, like "Front left leg").
// In each group: left stick (2 joints), right stick (2 joints), triggers (1 joint), D-pad left/right (1 joint).
// L1 / R1 pick the previous / next group. The buttons on the right side play, reset, change pose and save
// a pose in Teach mode. The 3D controller is built from simple shapes here (no model file, no logos),
// and this file loads only when the panel opens.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, Shape, ExtrudeGeometry, BoxGeometry, CylinderGeometry,
  SphereGeometry, MeshStandardMaterial, HemisphereLight, DirectionalLight, Raycaster, Vector2, SRGBColorSpace,
} from '../../vendor/lab-vendor.min.js';

// Colors for the 6 joint controls, also used in the list next to the controller.
export const SLOT_COLORS = ['#3c78d8', '#e8710a', '#1e8e3e', '#9334e6', '#12a4af', '#d01884'];
export const SLOTS = [
  { id: 'lx', name: 'Left stick', how: '← →' },
  { id: 'ly', name: 'Left stick', how: '↑ ↓' },
  { id: 'rx', name: 'Right stick', how: '← →' },
  { id: 'ry', name: 'Right stick', how: '↑ ↓' },
  { id: 'tr', name: 'L2 / R2', how: '' },
  { id: 'dp', name: 'D-pad', how: '← →' },
];
// Standard Gamepad API button numbers.
const B = { bottom: 0, right: 1, left: 2, top: 3, l1: 4, r1: 5, l2: 6, r2: 7, up: 12, down: 13, dleft: 14, dright: 15 };
const ACTIONS = [
  { b: B.bottom, name: 'Bottom button (× or A)', what: 'Play or stop the motion' },
  { b: B.right, name: 'Right button (○ or B)', what: 'Back to the start pose' },
  { b: B.top, name: 'Top button (△ or Y)', what: 'Next pose' },
  { b: B.left, name: 'Left button (□ or X)', what: 'Save the pose in Teach mode' },
  { b: B.l1, name: 'L1 / R1', what: 'Previous / next joint group' },
];
const DEAD = 0.15;

/**
 * Splits joints into groups of up to 6 for the controller. The page's own groups stay
 * together: a big group is cut into even parts (7 joints become 4 + 3), and small groups
 * next to each other share one controller group when they fit (the fingers of a small hand).
 */
export function jointGroups(joints) {
  const runs = [];
  for (const j of joints) {
    const last = runs[runs.length - 1];
    if (last && last.key === j.group) last.joints.push(j);
    else runs.push({ key: j.group, joints: [j] });
  }
  const blocks = [];
  for (const r of runs) {
    const k = Math.ceil(r.joints.length / 6), size = Math.ceil(r.joints.length / k);
    for (let i = 0; i < k; i++) {
      const part = r.joints.slice(i * size, (i + 1) * size);
      if (!part.length) continue;
      const name = r.key ? (k > 1 ? `${r.key} (part ${i + 1})` : r.key) : '';
      blocks.push({ names: [name], whole: k === 1 && !!r.key, joints: part });
    }
  }
  const out = [];
  for (const b of blocks) {
    const last = out[out.length - 1];
    if (last && last.whole && b.whole && last.joints.length + b.joints.length <= 6) {
      last.joints.push(...b.joints);
      last.names.push(...b.names);
    } else out.push({ ...b, names: [...b.names], joints: [...b.joints] });
  }
  for (const g of out) {
    const a = g.joints[0].num, z = g.joints[g.joints.length - 1].num;
    g.nums = a === z ? `J${a}` : `J${a} to J${z}`;
    const n = g.names.filter(Boolean);
    g.title = !n.length ? `Joints ${a} to ${z}` : n.length === 1 ? n[0] : n.length === 2 ? `${n[0]} and ${n[1]}` : `${n[0]} to ${n[n.length - 1]}`;
    delete g.names;
    delete g.whole;
  }
  return out;
}

/** Joint speed for full stick: radians (or meters) per second. */
export const rateFor = (j) => (j.sliding ? Math.max(0.02, (j.upper - j.lower) * 0.8) : 1.6);

/** Reads the first connected controller into { axes[4], buttons{} }, or null. */
function readPad() {
  const pads = (navigator.getGamepads && navigator.getGamepads()) || [];
  for (const p of pads) {
    if (!p || !p.connected) continue;
    const v = (i) => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
    const buttons = {};
    for (let i = 0; i < p.buttons.length; i++) buttons[i] = v(i);
    return { id: p.id, standard: p.mapping === 'standard', axes: [0, 1, 2, 3].map((i) => p.axes[i] || 0), buttons };
  }
  return null;
}
const dz = (x) => (Math.abs(x) < DEAD ? 0 : (x - Math.sign(x) * DEAD) / (1 - DEAD));

// ---------- the 3D controller ----------
export function buildController() {
  const root = new Group();
  const body = new MeshStandardMaterial({ color: 0xe9ebf0, roughness: 0.6, metalness: 0 });
  const dark = new MeshStandardMaterial({ color: 0x2a2d35, roughness: 0.5, metalness: 0 });
  const mid = new MeshStandardMaterial({ color: 0x5b606c, roughness: 0.5, metalness: 0 });

  // Body outline: a wide top and two grips, one shape, given depth.
  const s = new Shape();
  s.moveTo(-5.2, 3.3);
  s.lineTo(5.2, 3.3);
  s.bezierCurveTo(7.2, 3.3, 8.0, 2.4, 8.3, 0.6);
  s.bezierCurveTo(8.7, -1.8, 9.0, -4.6, 7.6, -6.0);
  s.bezierCurveTo(6.5, -7.0, 5.0, -6.6, 4.5, -5.2);
  s.bezierCurveTo(4.0, -3.8, 3.4, -2.8, 2.2, -2.7);
  s.lineTo(-2.2, -2.7);
  s.bezierCurveTo(-3.4, -2.8, -4.0, -3.8, -4.5, -5.2);
  s.bezierCurveTo(-5.0, -6.6, -6.5, -7.0, -7.6, -6.0);
  s.bezierCurveTo(-9.0, -4.6, -8.7, -1.8, -8.3, 0.6);
  s.bezierCurveTo(-8.0, 2.4, -7.2, 3.3, -5.2, 3.3);
  const shell = new Mesh(new ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.6, bevelSegments: 4, curveSegments: 14 }), body);
  shell.position.z = -1.0;
  root.add(shell);
  const FRONT = 1.75;

  const parts = {}; // control id -> { obj, mats, ... }
  const pickables = [];
  const tag = (mesh, id) => { mesh.userData.ctrl = id; pickables.push(mesh); return mesh; };
  const addAt = (mesh, x, y, z = FRONT) => { mesh.position.set(x, y, z); root.add(mesh); return mesh; };
  const cyl = (r, h, mat) => { const m = new Mesh(new CylinderGeometry(r, r, h, 28), mat); m.rotation.x = Math.PI / 2; return m; };

  // Touch pad (plain, no marks).
  addAt(new Mesh(new BoxGeometry(5.0, 2.6, 0.25), dark), 0, 1.55, FRONT - 0.05);

  // Sticks: a ring and a cap that tilts.
  for (const [id, x] of [['ls', -2.5], ['rs', 2.5]]) {
    // The round well around the stick shows the left/right joint's color, the cap the up/down joint's.
    const ringMat = new MeshStandardMaterial({ color: 0x2a2d35, roughness: 0.5, metalness: 0 });
    addAt(tag(cyl(1.3, 0.2, ringMat), id), x, -1.2, FRONT - 0.02);
    const pivot = new Group();
    pivot.position.set(x, -1.2, FRONT);
    const stem = cyl(0.35, 0.6, mid); stem.position.z = 0.3;
    const cap = cyl(0.85, 0.35, dark.clone()); cap.position.z = 0.75;
    pivot.add(stem, tag(cap, id));
    root.add(pivot);
    parts[id] = { pivot, ringMat };
  }

  // D-pad.
  const dpad = { [B.up]: [0, 0.85], [B.down]: [0, -0.85], [B.dleft]: [-0.85, 0], [B.dright]: [0.85, 0] };
  for (const [b, [dx, dy]] of Object.entries(dpad)) {
    const mat = mid.clone();
    const m = tag(new Mesh(new BoxGeometry(dx ? 0.95 : 0.75, dx ? 0.75 : 0.95, 0.35), mat), `b${b}`);
    addAt(m, -5.4 + dx, 1.05 + dy, FRONT + 0.1);
    parts[`b${b}`] = { obj: m, mat, z: FRONT + 0.1 };
  }
  // Face buttons (plain, no symbols).
  const face = { [B.top]: [0, 0.95], [B.bottom]: [0, -0.95], [B.left]: [-0.95, 0], [B.right]: [0.95, 0] };
  for (const [b, [dx, dy]] of Object.entries(face)) {
    const mat = mid.clone();
    const m = tag(cyl(0.45, 0.35, mat), `b${b}`);
    addAt(m, 5.4 + dx, 1.05 + dy, FRONT + 0.1);
    parts[`b${b}`] = { obj: m, mat, z: FRONT + 0.1 };
  }
  // Two small middle buttons.
  addAt(new Mesh(new BoxGeometry(0.35, 0.7, 0.25), mid), -3.45, 2.55, FRONT);
  addAt(new Mesh(new BoxGeometry(0.35, 0.7, 0.25), mid), 3.45, 2.55, FRONT);
  // Bumpers (L1, R1) and triggers (L2, R2) on the top edge.
  for (const [b, x] of [[B.l1, -5.6], [B.r1, 5.6]]) {
    const mat = mid.clone();
    const m = tag(new Mesh(new BoxGeometry(3.2, 0.55, 1.1), mat), `b${b}`);
    addAt(m, x, 3.75, 0.9);
    parts[`b${b}`] = { obj: m, mat, y: 3.75 };
  }
  for (const [b, x] of [[B.l2, -5.6], [B.r2, 5.6]]) {
    const mat = dark.clone();
    const pivot = new Group();
    pivot.position.set(x, 3.6, -0.6);
    const m = tag(new Mesh(new BoxGeometry(2.8, 1.3, 0.9), mat), `b${b}`);
    m.position.set(0, 0.5, -0.2);
    pivot.add(m);
    root.add(pivot);
    parts[`b${b}`] = { pivot, mat };
  }
  // A small light dot, like a player light (no logo).
  const dot = new Mesh(new SphereGeometry(0.12, 12, 8), new MeshStandardMaterial({ color: 0x7aa7ff, emissive: 0x3c58a6, emissiveIntensity: 0.6 }));
  addAt(dot, 0, -1.6, FRONT - 0.05);
  return { root, parts, pickables };
}

/**
 * Opens the panel: 3D controller, list of what each control does, and the drive loop.
 * teach(): returns the Teach mode handle (or opens it), for the save button.
 */
export function openGamepad(viewer, panel, { teach } = {}) {
  if (panel.pad) { panel.pad.resume(); return panel.pad; }
  const joints = viewer.joints();
  const groups = jointGroups(joints);
  const presets = viewer.presets();
  let gi = 0, presetI = -1;

  panel.textContent = '';
  const h = document.createElement('h2'); h.className = 'panel-title'; h.textContent = 'Game controller';
  const note = document.createElement('p'); note.className = 'panel-note';
  note.textContent = 'Connect a game controller (PlayStation, Xbox or another) by cable or Bluetooth and press any button on it. Or use the controller below: drag a stick, or press a button. Each colored control moves the joint of the same color in the list.';
  const status = document.createElement('p'); status.className = 'panel-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const groupRow = document.createElement('div'); groupRow.className = 'panel-row pad-groups';
  const prevB = document.createElement('button'); prevB.type = 'button'; prevB.className = 'button-outline is-small'; prevB.textContent = '◀ L1'; prevB.setAttribute('aria-label', 'Previous joint group (L1)');
  const nextB = document.createElement('button'); nextB.type = 'button'; nextB.className = 'button-outline is-small'; nextB.textContent = 'R1 ▶'; nextB.setAttribute('aria-label', 'Next joint group (R1)');
  const groupName = document.createElement('strong'); groupName.className = 'pad-group-name';
  groupRow.append(prevB, groupName, nextB);
  const wrap = document.createElement('div'); wrap.className = 'pad-wrap';
  const stage = document.createElement('div'); stage.className = 'pad-stage';
  const map = document.createElement('ul'); map.className = 'pad-map';
  wrap.append(stage, map);
  const acts = document.createElement('ul'); acts.className = 'pad-actions';
  ACTIONS.forEach((a) => { const li = document.createElement('li'); li.innerHTML = '<strong></strong> '; li.querySelector('strong').textContent = a.name + ':'; li.append(a.what); acts.appendChild(li); });
  panel.append(h, note, status, groupRow, wrap, acts);

  // ----- 3D -----
  let renderer = null;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch { /* no WebGL: the list still works with a real controller */ }
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 2, 0.1, 100);
  camera.position.set(0, 9, 26);
  camera.lookAt(0, -1.2, 0);
  scene.add(new HemisphereLight(0xffffff, 0x8a8f9c, 1.7));
  const sun = new DirectionalLight(0xffffff, 1.6); sun.position.set(4, 8, 10); scene.add(sun);
  const ctl = buildController();
  scene.add(ctl.root);
  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', '3D game controller. The colored sticks, triggers and D-pad move the joints in the list next to it.');
    stage.appendChild(renderer.domElement);
  }
  const fit = () => {
    if (!renderer) return;
    const w = stage.clientWidth || 300, hh = stage.clientHeight || 200;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh;
    // Keep the whole controller in view on narrow screens.
    const k = w / hh < 1.6 ? 1.6 / (w / hh) : 1;
    camera.position.set(0, 9 * k, 26 * k);
    camera.lookAt(0, -1.2, 0);
    camera.updateProjectionMatrix();
    draw();
  };
  let drawQ = 0;
  function draw() { if (renderer && !drawQ) drawQ = requestAnimationFrame(() => { drawQ = 0; renderer.render(scene, camera); }); }
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(stage);

  // ----- what each control does -----
  const items = [];
  function showGroup() {
    const g = groups[gi];
    groupName.textContent = `${g.title} · ${g.nums} · group ${gi + 1} of ${groups.length}`;
    prevB.disabled = nextB.disabled = groups.length < 2;
    map.textContent = '';
    items.length = 0;
    SLOTS.forEach((slot, i) => {
      const j = g.joints[i];
      const li = document.createElement('li');
      const sw = document.createElement('span'); sw.className = 'pad-swatch'; sw.style.background = j ? SLOT_COLORS[i] : 'transparent';
      const what = document.createElement('span'); what.className = 'pad-what'; what.textContent = slot.how ? `${slot.name} ${slot.how}` : slot.name;
      const who = document.createElement('span'); who.className = 'pad-who';
      who.textContent = j ? `J${j.num} ${j.label}` : 'not used in this group';
      if (!j) li.classList.add('is-unused');
      li.append(sw, what, who);
      map.appendChild(li);
      items.push(li);
    });
    // Color the controls on the 3D controller to match.
    const tint = (part, i) => {
      if (!part) return;
      const used = !!g.joints[i];
      const mat = part.ringMat || part.mat;
      mat.color.set(used ? SLOT_COLORS[i] : part.ringMat ? 0x2a2d35 : 0x5b606c);
    };
    tint(ctl.parts.ls, 0); // the well shows the left/right joint color; the cap (below) the up/down one
    tint(ctl.parts.rs, 2);
    ctl.parts.ls.pivot.children[1].material.color.set(g.joints[1] ? SLOT_COLORS[1] : 0x2a2d35);
    ctl.parts.rs.pivot.children[1].material.color.set(g.joints[3] ? SLOT_COLORS[3] : 0x2a2d35);
    tint(ctl.parts[`b${B.l2}`], 4); tint(ctl.parts[`b${B.r2}`], 4);
    tint(ctl.parts[`b${B.dleft}`], 5); tint(ctl.parts[`b${B.dright}`], 5);
    draw();
  }
  const moveGroup = (d) => { gi = (gi + d + groups.length) % groups.length; lit.forEach((n) => viewer.highlight(n, false)); lit.clear(); showGroup(); };
  prevB.addEventListener('click', () => moveGroup(-1));
  nextB.addEventListener('click', () => moveGroup(1));

  // ----- the on-screen controller as input -----
  const virt = { axes: [0, 0, 0, 0], buttons: {} };
  const ray = new Raycaster(), ndc = new Vector2();
  const held = new Map(); // finger (pointerId) -> { id, x, y }: the control it holds and where it pressed
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(ctl.pickables, false)[0];
    return hit ? hit.object.userData.ctrl : null;
  }
  if (renderer) {
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => {
      const id = pick(e);
      // One finger per control: a second finger on the same stick does nothing.
      if (!id || [...held.values()].some((h) => h.id === id)) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      held.set(e.pointerId, { id, x: e.clientX, y: e.clientY });
      if (id[0] === 'b') virt.buttons[+id.slice(1)] = 1;
      wake();
    });
    el.addEventListener('pointermove', (e) => {
      const h = held.get(e.pointerId);
      if (!h) { if (e.pointerType === 'mouse') el.style.cursor = pick(e) ? 'pointer' : ''; return; }
      if (h.id[0] === 'b') return;
      const k = h.id === 'ls' ? 0 : 2;
      const dx = (e.clientX - h.x) / 45, dy = (e.clientY - h.y) / 45;
      const len = Math.hypot(dx, dy), s = len > 1 ? 1 / len : 1;
      virt.axes[k] = dx * s; virt.axes[k + 1] = dy * s;
      wake();
    });
    const up = (e) => {
      const h = held.get(e.pointerId);
      if (!h) return;
      if (h.id[0] === 'b') virt.buttons[+h.id.slice(1)] = 0;
      else { const k = h.id === 'ls' ? 0 : 2; virt.axes[k] = 0; virt.axes[k + 1] = 0; }
      held.delete(e.pointerId);
      wake();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  // ----- drive loop -----
  let raf = 0, last = 0, open = true, padId = '', padStd = true, drawn = '';
  const prevBtn = {};
  const lit = new Set();
  function sayStatus() {
    status.textContent = !padId
      ? 'No controller found yet. Connect one and press any button on it, or use the one below.'
      : `Controller connected: ${padId.replace(/\s*\(.*$/, '').slice(0, 60)}.` + (padStd ? '' : ' Your browser does not know its button layout, so some buttons may not match the picture.');
  }
  function wake() { if (open && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function pressed(b, real) { return Math.max(virt.buttons[b] || 0, real ? real.buttons[b] || 0 : 0) > 0.5; }
  function tick(now) {
    raf = 0;
    if (!open) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const real = readPad();
    const id = real ? real.id : '';
    if (id !== padId) { padId = id; padStd = !real || real.standard; sayStatus(); }
    const ax = [0, 1, 2, 3].map((i) => dz(Math.abs(virt.axes[i]) > Math.abs(real ? real.axes[i] : 0) ? virt.axes[i] : (real ? real.axes[i] : 0)));
    const trig = Math.max(virt.buttons[B.r2] || 0, real ? real.buttons[B.r2] || 0 : 0) - Math.max(virt.buttons[B.l2] || 0, real ? real.buttons[B.l2] || 0 : 0);
    const dpad = (pressed(B.dright, real) ? 1 : 0) - (pressed(B.dleft, real) ? 1 : 0);
    // Stick up is a negative axis value; up should move the joint forward (+).
    const amounts = [ax[0], -ax[1], ax[2], -ax[3], dz(trig), dpad];
    const g = groups[gi];
    const moving = new Set();
    amounts.forEach((a, i) => {
      const j = g.joints[i];
      items[i] && items[i].classList.toggle('is-active', !!(j && a));
      if (!j || !a) return;
      viewer.nudge(j.name, a * rateFor(j) * dt);
      moving.add(j.name);
    });
    for (const n of lit) if (!moving.has(n)) { viewer.highlight(n, false); lit.delete(n); }
    for (const n of moving) if (!lit.has(n)) { viewer.highlight(n, true); lit.add(n); }

    // Buttons: act once per press.
    const edge = (b) => { const p = pressed(b, real); const was = !!prevBtn[b]; prevBtn[b] = p; return p && !was; };
    if (edge(B.l1)) moveGroup(-1);
    if (edge(B.r1)) moveGroup(1);
    if (edge(B.bottom)) { if (viewer.playing) viewer.stop(); else viewer.play(); }
    if (edge(B.right)) { presetI = -1; viewer.goToPreset('home'); }
    if (edge(B.top) && presets.length) { presetI = (presetI + 1) % presets.length; viewer.goToPreset(presets[presetI].id); }
    if (edge(B.left) && teach) teach();
    [B.up, B.down].forEach(edge);

    // Show the inputs on the 3D controller.
    const tilt = 0.45;
    ctl.parts.ls.pivot.rotation.set(ax[1] * tilt, ax[0] * tilt, 0);
    ctl.parts.rs.pivot.rotation.set(ax[3] * tilt, ax[2] * tilt, 0);
    for (const [key, part] of Object.entries(ctl.parts)) {
      if (key[0] !== 'b') continue;
      const b = +key.slice(1);
      const v = Math.max(virt.buttons[b] || 0, real ? real.buttons[b] || 0 : 0);
      if (part.pivot) part.pivot.rotation.x = v * 0.5;
      else if (part.y !== undefined) part.obj.position.y = part.y - v * 0.2;
      else if (part.z !== undefined) part.obj.position.z = part.z - v * 0.2;
    }
    // Draw the small 3D controller only when something on it moved.
    const shown = ax.map((x) => x.toFixed(2)).join() + Object.keys(ctl.parts).map((k) => (k[0] === 'b' ? Math.max(virt.buttons[+k.slice(1)] || 0, real ? real.buttons[+k.slice(1)] || 0 : 0).toFixed(2) : '')).join();
    if (shown !== drawn) { drawn = shown; draw(); }
    const active = real || held.size || moving.size;
    if (active) raf = requestAnimationFrame(tick);
  }
  window.addEventListener('gamepadconnected', wake);
  window.addEventListener('gamepaddisconnected', () => { padId = ''; sayStatus(); wake(); });

  panel.pad = {
    resume() { open = true; wake(); fit(); },
    pause() {
      open = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      // Let go of the on-screen controls, so nothing is still pushed when the panel opens again.
      held.clear(); virt.axes.fill(0); virt.buttons = {};
      lit.forEach((n) => viewer.highlight(n, false)); lit.clear();
    },
  };
  sayStatus();
  showGroup();
  fit();
  wake();
  return panel.pad;
}
