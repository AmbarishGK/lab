// The size comparison (compare.html): two robots side by side at one scale, next to the outline of a person.
//
// The robots stand in a row on the same floor, each at the start pose of its own page. From left to right:
//   person, first robot, second robot. With a robot hand in the pair, the outline of a person's hand stands between
//   the robots, because a hand is too small to compare with a whole person.
// Every size on the page is measured on the 3D model in that pose. The makers' sizes are in compare-robots.js.
// The address keeps the choice: ?a=<robot>&b=<robot>, and &from=side to see them from the side.
//
// Other files: load-robot.js (a robot model), compare-shapes.js (the outlines), viewer-stage.js (floor, lights, camera).
// For phones: frames are drawn only when something changes, there are no shadows on touch screens, and there is no
// collision check, so two robots here are about as much work to draw as one robot on its own page.
import { Box3, PCFShadowMap, SRGBColorSpace, Vector3, WebGLRenderer } from '../../vendor/lab-vendor.min.js';
import { createStage } from './viewer-stage.js';
import { isDark } from './viewer-format.js';
import { loadRobot, disposeRobot } from './load-robot.js';
import { personOutline, handOutline, PERSON, HAND } from './compare-shapes.js';
import { GROUPS, ROBOTS } from './compare-robots.js';

const SIDES = ['a', 'b'];
const FIRST_PAIR = { a: 'h1', b: 'go2' }; // shown when the address names no robots
const FOV = 20; // degrees. A narrow view from far away, so that near parts do not look much bigger than far ones
const ROW_GAP = 0.16; // meters between things in the row

const robotOf = (slug) => ROBOTS.find((r) => r.slug === slug);
const isHand = (r) => r.group === 'Hands';

// ---------- numbers and words (tools/check-compare.mjs tests these) ----------
/** A size in meters as text: "1.80 m", "45 cm", or "18.4 cm" below 30 cm. */
export function sizeText(m) {
  if (Math.round(m * 100) >= 100) return `${m.toFixed(2)} m`;
  return `${(m * 100).toFixed(m < 0.3 ? 1 : 0)} cm`;
}
// A size as its source gives it: not rounded to whole centimeters.
const exactText = (m) => (m >= 1 ? `${m.toFixed(2)} m` : `${Number((m * 100).toFixed(1))} cm`);

/** What the maker or another source says about a robot's size, as text. */
export function publishedText(robot) {
  const p = robot.published;
  if (!p) return '';
  const parts = [];
  if (p.reach) parts.push(`reaches ${exactText(p.reach)}`);
  if (p.height) parts.push(`${exactText(p.height)} ${isHand(robot) ? 'long' : 'tall'}`);
  if (p.width) parts.push(`${exactText(p.width)} wide`);
  if (p.length) parts.push(`${exactText(p.length)} ${isHand(robot) ? 'thick' : 'front to back'}`);
  const text = parts.join(', ') + (p.note ? ` (${p.note})` : '');
  return text[0].toUpperCase() + text.slice(1);
}

// The difference between two sizes: whole centimeters, or millimeters too when both are small.
const gapText = (big, small) => (big < 0.3 ? `${Number(((big - small) * 100).toFixed(1))} cm` : big - small < 1 ? `${Math.round((big - small) * 100)} cm` : sizeText(big - small));

/** "about as tall as the person", "10 cm taller than the person". The words fit the rounded sizes next to them. */
export function besideText(height, hand) {
  const [other, name, more, less, same] = hand
    ? [HAND, 'the hand outline', 'longer', 'shorter', 'long']
    : [PERSON, 'the person', 'taller', 'shorter', 'tall'];
  const diff = height - other;
  if (Math.abs(diff) < other * 0.02) return `about as ${same} as ${name}`;
  return `${gapText(Math.max(height, other), Math.min(height, other))} ${diff > 0 ? more : less} than ${name}`;
}

/** One sentence about the two heights. */
export function pairText(a, heightA, b, heightB) {
  const [tall, short, high, low] = heightA >= heightB ? [a, b, heightA, heightB] : [b, a, heightB, heightA];
  const times = high / low;
  if (times < 1.03) return `The ${tall.name} and the ${short.name} are about the same height here.`;
  if (times < 1.95) return `The ${tall.name} is ${gapText(high, low)} taller than the ${short.name} here.`;
  return `The ${tall.name} is about ${times < 9.95 ? Number(times.toFixed(1)) : Math.round(times)} times as tall as the ${short.name} here.`;
}

/** The two robots and the direction that an address asks for. Unknown names and the same robot twice are put right. */
export function readAddress(search) {
  const q = new URLSearchParams(search);
  const known = (slug) => (robotOf(slug) ? slug : null);
  let a = known(q.get('a')), b = known(q.get('b'));
  if (a && a === b) b = null;
  if (!a) a = b === FIRST_PAIR.a ? FIRST_PAIR.b : FIRST_PAIR.a;
  if (!b) b = a === FIRST_PAIR.b ? FIRST_PAIR.a : FIRST_PAIR.b;
  return { a, b, side: q.get('from') === 'side' };
}

// ---------- measuring and placing ----------
/** How far to turn a robot, in radians, so that you see its front (a hand: its palm) or its side. */
export const turnOf = (robot, side) => (((isHand(robot) ? 90 : robot.turn || 0) + (side ? 90 : 0)) * Math.PI) / 180;

/** The space a robot takes when it is turned that way. Only for a robot that is not in the scene yet. */
export function measure(group, turn) {
  group.position.set(0, 0, 0);
  group.rotation.z = turn;
  group.updateMatrixWorld(true);
  const box = new Box3().setFromObject(group, true); // true: from every point of the meshes, not from their boxes
  const size = box.getSize(new Vector3()), center = box.getCenter(new Vector3());
  return { length: size.x, width: size.y, height: size.z, middle: [center.x, center.y], bottom: box.min.z };
}

/** Puts things of these widths in a row, with the middle of the row at 0. Gives the middle of each one. */
export function rowOf(widths, gap = ROW_GAP) {
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  let at = -total / 2;
  return widths.map((w) => { const middle = at + w / 2; at += w + gap; return middle; });
}

// ---------- the page ----------
export function startCompare() {
  const $ = (id) => document.getElementById(id);
  const viewport = $('viewport'), status = $('status');
  const selects = { a: $('robotA'), b: $('robotB') };
  const zoomButtons = [...document.querySelectorAll('[data-zoom]')];
  const turnButtons = [...document.querySelectorAll('[data-turn]')];

  const chosen = readAddress(location.search);     // { a, b, side }
  const shown = { a: null, b: null };              // the loaded robots: { robot, group, front, side } (front and side: see measure)
  let zoom = 'all';                                // what the camera shows: all, both, a or b
  const failed = new Set();

  const setStatus = (text, isError = false) => {
    status.textContent = text;
    status.hidden = !text;
    status.classList.toggle('is-error', isError);
  };

  // ---------- 3D (null on a device without it: the table still works) ----------
  const view = createView(viewport);
  if (!view) {
    setStatus('Your browser could not start 3D graphics (WebGL). The sizes are in the table below.', true);
    [...zoomButtons, ...turnButtons, $('resetView')].forEach((b) => { b.disabled = true; });
  }

  // ---------- the lists ----------
  for (const side of SIDES) {
    for (const group of GROUPS) {
      const list = document.createElement('optgroup');
      list.label = group === 'AMRs' ? 'Mobile robots (AMRs)' : group;
      for (const r of ROBOTS.filter((x) => x.group === group)) {
        const option = document.createElement('option');
        option.value = r.slug;
        option.textContent = r.name;
        list.append(option);
      }
      selects[side].append(list);
    }
    selects[side].addEventListener('change', () => choose(side, selects[side].value));
  }

  function choose(side, slug) {
    const other = side === 'a' ? 'b' : 'a';
    if (slug === chosen[other]) { swap(); return; } // the same robot twice says nothing, so the two change places
    chosen[side] = slug;
    refresh();
  }
  function swap() {
    [chosen.a, chosen.b] = [chosen.b, chosen.a];
    [shown.a, shown.b] = [shown.b, shown.a];
    refresh();
  }

  // ---------- loading ----------
  const progress = {}; // side -> "3 of 21 files"
  async function load(side) {
    const slug = chosen[side], robot = robotOf(slug);
    const stillWanted = () => chosen[side] === slug && !(shown[side] && shown[side].robot === robot);
    let group = null;
    try {
      group = await loadRobot(slug, (n, total) => {
        if (stillWanted()) { progress[side] = `${robot.name}, ${n} of ${total} files`; sayLoading(); }
      });
    } catch (err) {
      console.error(err);
      if (stillWanted()) { failed.add(slug); show(); }
      return;
    }
    if (!stillWanted()) { disposeRobot(group); return; } // another robot was picked while this one loaded
    const entry = { robot, group, front: measure(group, turnOf(robot, false)), side: measure(group, turnOf(robot, true)) };
    remove(side);
    shown[side] = entry;
    show();
  }
  function remove(side) {
    const old = shown[side];
    if (!old) return;
    if (view) view.takeAway(old.group);
    disposeRobot(old.group);
    shown[side] = null;
  }
  function sayLoading() {
    const waiting = SIDES.filter((s) => !shown[s] && progress[s]).map((s) => progress[s]);
    if (view && !failed.size) setStatus(waiting.length ? `Loading ${waiting.join(' and ')}` : '');
  }

  const saveAddress = () => history.replaceState(null, '', `?a=${chosen.a}&b=${chosen.b}${chosen.side ? '&from=side' : ''}`);

  /** Brings the page in line with what is chosen: the lists, the address, the models. */
  function refresh() {
    failed.clear();
    const { a, b } = chosen;
    selects.a.value = a;
    selects.b.value = b;
    saveAddress();
    document.title = `${robotOf(a).name} and ${robotOf(b).name}, size comparison | Robot Lab`;
    zoom = isHand(robotOf(a)) && isHand(robotOf(b)) ? 'both' : 'all'; // two hands are too small to see beside a whole person
    $('copyStatus').textContent = '';
    for (const s of SIDES) {
      if (shown[s] && shown[s].robot.slug !== chosen[s]) remove(s);
      progress[s] = '';
      if (!shown[s]) load(s);
    }
    show();
  }

  // ---------- showing ----------
  function show() {
    if (failed.size) {
      setStatus(`Could not load ${[...failed].map((s) => robotOf(s).name).join(' and ')}. Check your connection and reload the page.`, true);
    } else sayLoading();
    turnButtons.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.turn === 'side') === chosen.side)));
    for (const b of zoomButtons) {
      const z = b.dataset.zoom;
      b.setAttribute('aria-pressed', String(z === zoom));
      if (z === 'a' || z === 'b') b.textContent = robotOf(chosen[z]).name;
    }
    fillTable();
    if (view && shown.a && shown.b) {
      view.place(shown, chosen.side);
      view.lookAt(zoom);
      viewport.classList.add('is-ready');
    } else viewport.classList.remove('is-ready');
  }

  // The table under the 3D view: one column for each robot.
  function fillTable() {
    const row = (id, text) => SIDES.forEach((s) => { $(`${id}-${s}`).textContent = text(shown[s], robotOf(chosen[s])); });
    row('height', (e) => (e ? sizeText(e.front.height) : '…'));
    row('width', (e) => (e ? sizeText(e.front.width) : '…'));
    row('length', (e) => (e ? sizeText(e.front.length) : '…'));
    row('beside', (e, r) => (e ? besideText(e.front.height, isHand(r)) : '…'));
    for (const s of SIDES) {
      const r = robotOf(chosen[s]), link = document.createElement('a');
      link.href = `robots/${r.slug}/`;
      link.textContent = r.name;
      $(`name-${s}`).replaceChildren(link);
      const cell = $(`published-${s}`);
      cell.textContent = publishedText(r) || 'We found no published size.';
      if (r.published) {
        const source = document.createElement('a');
        source.href = r.published.source;
        source.textContent = `Source: ${new URL(r.published.source).hostname.replace(/^www\./, '')}`;
        cell.append(source);
      }
    }
    $('pairText').textContent = shown.a && shown.b
      ? pairText(shown.a.robot, shown.a.front.height, shown.b.robot, shown.b.front.height) : '';
  }

  // ---------- buttons ----------
  zoomButtons.forEach((b) => b.addEventListener('click', () => { zoom = b.dataset.zoom; show(); }));
  turnButtons.forEach((b) => b.addEventListener('click', () => {
    chosen.side = b.dataset.turn === 'side';
    saveAddress();
    show();
  }));
  $('swap').addEventListener('click', swap);
  $('resetView').addEventListener('click', () => { if (view) view.stage.resetView(); });
  $('copyLink').addEventListener('click', async () => {
    let copied = true;
    try { await navigator.clipboard.writeText(location.href); } catch { copied = false; }
    $('copyStatus').textContent = copied ? 'Link copied. It opens these two robots.' : 'Copy the link from the address bar.';
  });

  refresh();
  return { chosen, shown, view }; // for testing in the browser console
}

const shared = (a, b) => Math.max(0, Math.min(a.x + a.wide, b.x + b.wide) - Math.max(a.x, b.x))
  * Math.max(0, Math.min(a.y + a.high, b.y + b.high) - Math.max(a.y, b.y)); // the area that two boxes share

/** Finds a place for every label, so that they cover each other and the robots as little as possible.
 *  `things` and `sizes` (of the labels) go by id: person, a, hand, b. All boxes are { x, y, wide, high } in pixels.
 *  Gives { x, y, line } for each id. `line` is how long the line from the label down to its thing is, 0 for none. */
export function placeAll(things, sizes, view) {
  const list = Object.values(things);
  let best = null;
  // The label that is placed first gets the best place. Most of the time the first order is fine.
  for (const order of [['person', 'hand', 'a', 'b'], ['person', 'b', 'hand', 'a'], ['person', 'a', 'hand', 'b']]) {
    const places = {}, taken = [];
    let cost = 0;
    for (const id of order.filter((i) => things[i])) {
      places[id] = bestPlace(things[id], sizes[id], list, taken, view);
      cost += places[id].cost;
    }
    if (!best || cost < best.cost) best = { cost, places };
    if (cost < 200) break;
  }
  return best.places;
}

/** The place for one label: tries places above its thing and to the sides, and takes the one with the lowest cost.
 *  `taken` has the labels placed before, and gets this one too. */
function bestPlace(thing, { wide, high }, things, taken, view) {
  const { middle } = thing, EDGE = 8, STEP = 6;
  const lowest = view.high - high - 36; // the hint about the floor squares is under it
  const highest = 4, normal = Math.max(highest, middle.y - high - 6); // normal: right above its thing
  let best = null;
  for (let side = 8 - wide / 2; side <= wide / 2 - 8; side += STEP) { // the thing stays under its label
    const x = Math.max(EDGE, Math.min(view.wide - wide - EDGE, middle.x - wide / 2 + side));
    for (let y = normal + 16 * STEP; y >= highest; y -= STEP) {
      if (y > lowest && y > normal) continue;
      const label = { x, y, wide, high };
      const line = { x: middle.x - 2, y: y + high, wide: 4, high: Math.max(0, middle.y - y - high) };
      let cost = Math.abs(y - normal) + Math.abs(x + wide / 2 - middle.x) / 2;
      for (const t of things) {
        cost += (400 * shared(label, t)) / (t.wide * t.high); // hides a part of a robot
        const above = t !== thing && y < t.middle.y && t.middle.x > x - 4 && t.middle.x < x + wide + 4;
        if (above) cost += 60; // in the way of another label's line
      }
      for (const t of taken) if (shared(label, t) || shared(line, t) || shared(label, t.line)) cost += 10000;
      if (!best || cost < best.cost) best = { x, y, cost, line };
    }
  }
  taken.push({ x: best.x - 2, y: best.y - 2, wide: wide + 4, high: high + 4, line: best.line });
  return { x: best.x, y: best.y, cost: best.cost, line: best.line.high > 12 ? best.line.high - 2 : 0 };
}

// The 3D view: the robots and the outlines in a row, their labels, and the camera.
// Returns null when the browser has no 3D graphics.
function createView(viewport) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  // Shadows draw every model twice, so not on phones and tablets.
  renderer.shadowMap.enabled = !window.matchMedia('(pointer: coarse)').matches;
  renderer.shadowMap.type = PCFShadowMap;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D view of the two robots and the outline of a person. The table below has the sizes.');
  viewport.prepend(canvas);
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); // lets the browser give the graphics back
  canvas.addEventListener('webglcontextrestored', () => requestRender());

  let frame = 0;
  const requestRender = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const stage = createStage({ canvas, requestRender });
  const { scene, camera, controls, holder } = stage; // things in `holder` have z up, things in `scene` have y up
  camera.fov = FOV;
  controls.addEventListener('change', requestRender);

  // Everything in the row: { object, at (its middle, to the right), width, height, length, label (name and height) }
  const outlines = { person: personOutline(), hand: handOutline() };
  scene.add(outlines.person, outlines.hand);
  const row = { person: null, a: null, hand: null, b: null };
  const labels = {};
  for (const id of Object.keys(row)) {
    labels[id] = document.createElement('span');
    labels[id].className = `compare-label${outlines[id] ? ' is-outline' : ''}`;
    labels[id].setAttribute('aria-hidden', 'true'); // the table says the same
    viewport.append(labels[id]);
  }
  const colorOutlines = () => {
    for (const o of Object.values(outlines)) o.setColor(isDark() ? 0x8bb8ff : 0x3c58a6);
    requestRender();
  };
  new MutationObserver(colorOutlines).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  colorOutlines();

  /** Stands the two robots and the outlines on the floor, side by side. */
  function place(shown, fromSide) {
    const withHand = isHand(shown.a.robot) || isHand(shown.b.robot);
    const outlineOf = (id, width, height, name) => ({ object: outlines[id], width, height, length: 0.1, label: [name, sizeText(height)] });
    row.person = outlineOf('person', PERSON * 0.36, PERSON, 'Person');
    row.hand = withHand ? outlineOf('hand', HAND * 0.68, HAND, "Person's hand") : null;
    outlines.hand.visible = withHand;
    for (const id of SIDES) {
      const { robot, group, front, side } = shown[id], box = fromSide ? side : front;
      row[id] = { object: group, width: box.width, height: box.height, length: box.length, isHand: isHand(robot), label: [robot.name, sizeText(box.height)] };
      group.rotation.z = turnOf(robot, fromSide);
      holder.add(group);
    }
    const ids = Object.keys(row).filter((id) => row[id]);
    const middles = rowOf(ids.map((id) => row[id].width));
    ids.forEach((id, i) => {
      const thing = row[id], at = middles[i];
      thing.at = at;
      if (outlines[id]) { thing.object.position.set(0, 0, -at); return; } // to the right is -z in the scene
      const box = fromSide ? shown[id].side : shown[id].front;
      thing.object.position.set(-box.middle[0], at - box.middle[1], -box.bottom); // and y in the holder
    });
  }

  /** Takes one robot out of the row, when another one was picked in its place. */
  function takeAway(group) {
    holder.remove(group);
    for (const id of SIDES) if (row[id] && row[id].object === group) row[id] = null;
    requestRender();
  }

  /** Moves the camera to see everything ('all'), both robots ('both') or one of them ('a' or 'b'). */
  let last = null; // the zoom that is shown, to fit it again when the 3D view changes its shape
  function lookAt(zoom) {
    const isIn = (id) => {
      if (zoom === 'all') return true;
      if (id === 'person') return false;
      if (id === 'hand') return zoom === 'both' || row[zoom].isHand;
      return zoom === 'both' || id === zoom;
    };
    const things = Object.entries(row).filter(([id, t]) => t && isIn(id)).map(([, t]) => t);
    const left = Math.min(...things.map((t) => t.at - t.width / 2)), right = Math.max(...things.map((t) => t.at + t.width / 2));
    const height = Math.max(...things.map((t) => t.height)), depth = Math.max(...things.map((t) => t.length));
    const slope = Math.tan((FOV * Math.PI) / 360), shape = viewport.clientWidth / viewport.clientHeight || 1.5;
    // 1.4 and 1.12 leave room for the labels at the top and a margin at the sides. 0.52 puts a bit more of the room at the top.
    const distance = depth / 2 + Math.max((height * 1.4) / 2 / slope, ((right - left) * 1.12) / 2 / slope / shape);
    // openRoom (viewer-stage.js) fits the floor, the lights and the camera. Its floor squares are half a meter wide.
    const all = Object.values(row).filter(Boolean);
    const floor = Math.ceil(Math.max(...all.map((t) => Math.abs(t.at) + t.width / 2)) + 0.5);
    const deep = Math.ceil(Math.max(...all.map((t) => t.length)) / 2 + 0.5);
    stage.openRoom({ x: [-deep, deep], y: [-floor, floor], target: [0, height * 0.52, -(left + right) / 2], dir: [1, 0.1, 0], distance });
    if (!last) stage.resetView(); // no flight to the first view
    last = zoom;
    requestRender();
  }

  const corner = new Vector3();
  function draw() {
    frame = 0;
    stage.stepGlide();
    const moving = controls.update();
    // The outlines are flat, so they always turn to the camera.
    for (const o of Object.values(outlines)) o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
    renderer.render(scene, camera);
    placeLabels();
    if (moving) requestRender();
  }

  // The name on one line and the height under it.
  function setLabel(el, name, height) {
    if (el.dataset.text === name + height) return;
    el.dataset.text = name + height;
    const strong = document.createElement('strong');
    strong.textContent = height;
    el.replaceChildren(name, strong);
  }

  /** Where a thing of the row is in the 3D view, in pixels. `middle` is where its label points to. Null when it is out of view. */
  function onScreen(thing, w, h) {
    const px = () => ({ x: ((corner.x + 1) / 2) * w, y: ((1 - corner.y) / 2) * h });
    corner.set(0, thing.height, -thing.at).project(camera);
    if (Math.abs(corner.x) > 0.98 || corner.z > 1) return null;
    const middle = px(), corners = [];
    for (const x of [-0.5, 0.5]) for (const y of [0, 1]) for (const z of [-0.5, 0.5]) {
      corner.set(x * thing.length, y * thing.height, z * thing.width - thing.at).project(camera);
      corners.push(px());
    }
    const xs = corners.map((c) => c.x), ys = corners.map((c) => c.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { middle, x, y, wide: Math.max(...xs) - x, high: Math.max(...ys) - y };
  }

  // Each label sits above its thing. When it would cover something there, it moves up or to a side,
  // and a thin line shows what it belongs to. On a phone, small robots next to a big one need this.
  function placeLabels() {
    const w = viewport.clientWidth, h = viewport.clientHeight, things = {}, sizes = {};
    for (const [id, el] of Object.entries(labels)) {
      const thing = row[id] && onScreen(row[id], w, h);
      el.hidden = !thing;
      if (!thing) continue;
      setLabel(el, ...row[id].label);
      things[id] = thing;
      sizes[id] = { wide: el.offsetWidth, high: el.offsetHeight };
    }
    for (const [id, { x, y, line }] of Object.entries(placeAll(things, sizes, { wide: w, high: h }))) {
      labels[id].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      labels[id].style.setProperty('--line', `${line.toFixed(1)}px`);
      labels[id].style.setProperty('--line-at', `${(things[id].middle.x - x).toFixed(1)}px`);
    }
  }

  let shape = 0;
  new ResizeObserver(() => {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // For example, a phone was turned on its side. While a robot loads, the next lookAt fits the new shape.
    if (last && row.a && row.b && Math.abs(w / h - shape) > 0.1) lookAt(last);
    shape = w / h;
    requestRender();
  }).observe(viewport);

  return { stage, row, renderer, place, takeAway, lookAt };
}
