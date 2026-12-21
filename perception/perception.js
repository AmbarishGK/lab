// Live perception page: reads the station's read-only live server and draws its latest scene.
// Kept apart from the robot pages: it shares only the site styles and the bundled three.js.
//
// How it works: every POLL_MS the page asks the server for the latest result (/public/view).
// When the result is new it redraws the camera images, the object table and the stream
// monitor text, and at most every CLOUD_MS it also downloads the 3D point cloud.
// If the server does not answer, the page says it is offline and tries again every OFFLINE_RETRY_MS.
// Sections: helpers, 3D view, cameras / objects / stream monitor, polling, model choice, controls.
import * as THREE from '../vendor/lab-vendor.min.js';
import { OrbitControls } from '../vendor/lab-vendor.min.js';

// Local preview (python -m http.server + a proxy on the same origin) uses its own origin.
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API = LOCAL ? location.origin : 'https://live.ambarishgk.me';
const POLL_MS = 1500, CLOUD_MS = 3000, OFFLINE_RETRY_MS = 15000;
// Colors for the objects, in order (the 3D boxes, labels and table swatches use the same one).
const COLORS = [0xe6194b, 0x3cb44b, 0xe6b800, 0x0082c8, 0xf58230, 0x911eb4, 0x26c6c6, 0xf032e6];

const $ = s => document.querySelector(s);
// Page state.
//   source: 'live' (the lab cameras) or the server's test scene; kind: which camera image is shown.
//   lastKey: the result last drawn (sequence number, model and 6D mode), so a result is drawn once.
//   lastCloudKey, lastCloudT: the result whose 3D cloud was last downloaded, and when (-1: none yet).
//   online: null until the first answer, then true or false.
let source = 'live', kind = 'output', lastCloudKey = -1, lastCloudT = 0, online = null;
// The visitor's own model choice: null means the station's current setting.
let pick = { model: null, pose6d: null }, lastKey = '';
const MODEL_INFO = {
  depth: ['Depth only', 'no image model: anything standing up off the table'],
  'gdino-sam2': ['Grounding DINO + SAM 2', 'names from words like "cube", masks from SAM 2'],
  sam3: ['SAM 3', 'text prompts straight to masks'],
};
const POSE_INFO = { off: ['Off', 'position and turn from depth only'], refine: ['FoundationPose', 'full 6D rotation fit from image + depth'] };
function viewQuery() {
  return `source=${source}` + (pick.model ? `&model=${encodeURIComponent(pick.model)}` : '') +
    (pick.pose6d ? `&pose6d_mode=${encodeURIComponent(pick.pose6d)}` : '');
}

// ---------- small helpers
const cm = v => (v * 100).toFixed(1);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Seconds to a short age: "45 s", "12 min", "5 h", "4 days".
const ago = secs => secs < 120 ? `${secs} s` : secs < 7200 ? `${Math.round(secs / 60)} min`
  : secs < 172800 ? `${Math.round(secs / 3600)} h` : `${Math.round(secs / 86400)} days`;
// A server that never answers would leave the page on "Connecting…" for good, so give up after a while.
const FETCH_TIMEOUT_MS = 10000;
function fetchWithTimeout(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), FETCH_TIMEOUT_MS);
  return fetch(url, { cache: 'no-store', signal: ctl.signal }).finally(() => clearTimeout(t));
}
async function getJSON(path) {
  const r = await fetchWithTimeout(API + path);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
function setPressed(bar, attr, value) {
  bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === value)));
}
function setStatus(state, text) {
  const s = $('#status');
  s.dataset.state = state;
  $('#statusText').textContent = text;
}

// ---------- 3D view
const box = $('#view3d');
// Some browsers cannot start WebGL. Then the 3D view says so and the rest of the page still runs.
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (_) { renderer = null; }
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d10);
const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 20);
camera.up.set(0, 0, 1);  // robot frames are z-up
camera.position.set(-0.45, 0.35, 0.75);
scene.add(new THREE.AxesHelper(0.15));  // the arm base: x red, y green, z blue
const dynamic = new THREE.Group(); scene.add(dynamic);
let framedFor = null, needsRender = true, controls = null;
if (renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  box.appendChild(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.45, -0.2, -0.05);
  controls.update();
  controls.addEventListener('change', () => { needsRender = true; });
  const resize = () => {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h); camera.aspect = w / Math.max(h, 1); camera.updateProjectionMatrix(); needsRender = true;
  };
  new ResizeObserver(resize).observe(box); resize();
  renderer.setAnimationLoop(() => { if (needsRender) { renderer.render(scene, camera); needsRender = false; } });
} else {
  $('#v3note').textContent = 'Your browser could not start 3D graphics (WebGL), so the 3D view is off. The camera images and the table below still work.';
}

// A text label that always faces the camera (a sprite drawn from a small canvas).
function label(text, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 256; c.height = 48; g.font = '600 26px Inter, system-ui, sans-serif'; g.fillStyle = color; g.fillText(text, 4, 32);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(0.12, 0.0225, 1); return s;
}
// The edges of a box of size [x, y, z] meters, solid or dashed.
function boxLines(size, color, dashed) {
  const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(...size));
  const mat = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.008, gapSize: 0.006 })
    : new THREE.LineBasicMaterial({ color });
  const l = new THREE.LineSegments(geo, mat); if (dashed) l.computeLineDistances(); return l;
}
// A small wire pyramid where a camera is, from its 4x4 pose T (given row by row), plus its name.
function cameraMarker(T, name) {
  const m = new THREE.Matrix4().set(...T.flat()), s = 0.05, g = new THREE.Group();
  const f = [[-s, -s * 0.6], [s, -s * 0.6], [s, s * 0.6], [-s, s * 0.6]].map(([x, y]) => [x, y, s * 1.5]);
  const pts = f.flatMap(p => [[0, 0, 0], p]).concat(f.flatMap((p, i) => [p, f[(i + 1) % 4]]));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(...p))),
    new THREE.LineBasicMaterial({ color: 0x8a94a3 })));
  g.applyMatrix4(m);
  const l = label(name, '#8a94a3'); l.position.setFromMatrixPosition(m); l.position.z += 0.03;
  return [g, l];
}
// Frees the GPU memory of everything in a group and empties it (before each redraw).
function disposeGroup(g) {
  g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
  g.clear();
}

// Downloads the latest 3D scene (point cloud, camera positions, object boxes) and draws it.
async function update3d(seq) {
  if (!renderer) return;
  const sc = await getJSON(`/public/view/scene3d?${viewQuery()}`);
  const note = $('#v3note');
  if (!sc.points) {
    disposeGroup(dynamic); needsRender = true;
    note.hidden = false;
    note.textContent = source === 'live'
      ? 'The last frames came without depth, so there is nothing to place in 3D. The camera images below are still live.'
      : 'Waiting for the first scene…';
    $('#v3info').textContent = '';
    return;
  }
  const buf = await (await fetchWithTimeout(`${API}/public/view/cloud.bin?${viewQuery()}&s=${seq}`)).arrayBuffer();
  const n = Math.floor(buf.byteLength / 15);
  const xyz = new Float32Array(buf, 0, n * 3), rgb = new Uint8Array(buf, n * 12, n * 3);
  disposeGroup(dynamic);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3, true));
  dynamic.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.004, vertexColors: true })));
  if (framedFor !== source) {  // first scene from this source: look at the objects from above the arm base
    geo.computeBoundingBox();
    const pts = sc.objects.length ? sc.objects.map(o => new THREE.Vector3(...o.pos_m)) : null;
    const bb = pts ? new THREE.Box3().setFromPoints(pts) : geo.boundingBox;
    const c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    const r = Math.max(size.x, size.y) + 0.35;
    controls.target.copy(c);
    camera.position.set(c.x - 0.9 * r, c.y + 0.35 * r, c.z + 0.9 * r);
    controls.update(); framedFor = source;
  }
  sc.cameras.forEach(c => dynamic.add(...cameraMarker(c.T, c.name)));
  sc.objects.forEach((o, i) => {
    const col = COLORS[i % COLORS.length], b = boxLines(o.size_m, col, false);
    b.position.set(...o.pos_m);
    const [w, x, y, z] = o.quat_wxyz; b.quaternion.set(x, y, z, w);
    dynamic.add(b);
    if (o.pose6d) {
      const ok = o.pose6d.check === 'ok', R = o.pose6d.R, p = o.pose6d.pos_m;
      const f = boxLines(o.size_m, ok ? 0x22d3ee : 0x6b7280, !ok);
      f.applyMatrix4(new THREE.Matrix4().set(R[0][0], R[0][1], R[0][2], p[0], R[1][0], R[1][1], R[1][2], p[1],
        R[2][0], R[2][1], R[2][2], p[2], 0, 0, 0, 1));
      dynamic.add(f);
    }
    const l = label(`${o.id} ${o.label}`, '#' + col.toString(16).padStart(6, '0'));
    l.position.set(o.pos_m[0], o.pos_m[1], o.pos_m[2] + o.size_m[2] / 2 + 0.03); dynamic.add(l);
  });
  note.hidden = true;
  $('#v3info').textContent = `${n.toLocaleString()} points from ${sc.cameras.map(c => c.name).join(', ')} · ${sc.objects.length} objects`;
  needsRender = true;
}

// ---------- cameras, objects, stream monitor
// The camera images: one figure per camera; the image address changes with each new result.
function renderCams(r, seq) {
  const cams = $('#cams');
  const order = { top: 0, left: 1, right: 2 };
  const views = [...(r.views || [])].sort((a, b) => (order[a] ?? 9) - (order[b] ?? 9));
  if (cams.dataset.views !== views.join()) {
    cams.innerHTML = views.map(v => `<figure class="pp-cam card"><img alt="${esc(v)} camera, latest frame" data-cam="${esc(v)}" loading="lazy"><figcaption>${esc({ top: 'Top camera', left: 'Left wrist', right: 'Right wrist' }[v] || v)}<span class="meta" data-skip="${esc(v)}"></span></figcaption></figure>`).join('')
      || '<p class="meta">No camera images in the last result.</p>';
    cams.dataset.views = views.join();
  }
  cams.querySelectorAll('img').forEach(img => {
    const want = `${API}/public/view/${img.dataset.cam}/${kind}.jpg?${viewQuery()}&s=${seq}`;
    if (img.dataset.src !== want) { img.dataset.src = want; img.src = want; }
  });
  cams.querySelectorAll('[data-skip]').forEach(s => {
    const why = (r.skipped || {})[s.dataset.skip];
    s.textContent = why ? ' · image only, no depth right now' : '';
  });
}

// The object table: id, name, position and size in cm, turn, which cameras saw it, 6D fit.
function renderObjects(r) {
  const objs = r.objects || [];
  $('#objects').innerHTML = objs.length ? objs.map((o, i) => {
    const col = '#' + COLORS[i % COLORS.length].toString(16).padStart(6, '0');
    const p6 = o.pose6d;
    const fit = !p6 ? '<span class="meta">–</span>'
      : p6.check === 'ok' ? `<span class="badge badge-ok">ok</span> <span class="meta">${esc(p6.ms)} ms</span>`
        : `<span class="badge badge-soon">unsure</span>`;
    return `<tr><td><span class="pp-swatch" style="background:${col}"></span>${esc(o.id)}</td><td>${esc(o.label)}</td>` +
      `<td>${o.pos_m.map(cm).join(', ')}</td><td>${o.size_m.map(v => (v * 100).toFixed(1)).join(' × ')}</td>` +
      `<td>${Math.round(o.yaw_deg)}°</td><td>${esc((o.seen_by || []).join(', '))}</td><td>${fit}</td></tr>`;
  }).join('') : '<tr><td colspan="7" class="meta">No objects found in the last frames.</td></tr>';
  const t = r.table;
  $('#objInfo').textContent = (t ? `Table found at ${cm(t.height_m)} cm (flat to ${(t.fit_rms_m * 1000).toFixed(1)} mm). ` : '') +
    'Positions are x forward, y left, z up from the left arm\'s base.' + (r.model ? ` Image model: ${r.model}.` : '');
}

// A reply the model cut off mid-JSON can arrive as raw text in "summary": keep its whole fields.
function fromRawJSON(s) {
  const t = (s.summary || '').trim();
  if (!t.startsWith('{')) return s;
  const out = { ...s, summary: '' };
  for (const m of t.matchAll(/"(\w+)"\s*:\s*("(?:[^"\\]|\\.)*"|\[[^\]]*\])/g)) {
    try { const v = JSON.parse(m[2]); if (out[m[1]] === undefined || out[m[1]] === '' || m[1] === 'summary') out[m[1]] = v; } catch (_) { }
  }
  if (typeof out.phase === 'string') out.phase = out.phase.split('|')[0];
  return out;
}

// The stream monitor's latest report, as a short list.
function renderAI(s) {
  const el = $('#ai');
  if (!s) { el.innerHTML = '<p class="meta">The stream monitor has not reported yet.</p>'; return; }
  s = fromRawJSON(s);
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  const tags = (s.data_tags || []).map(t => `<span class="pp-tag">${esc(t)}</span>`).join('');
  const age = s.updated_at ? Math.max(0, Math.round(Date.now() / 1000 - s.updated_at)) : null;
  el.innerHTML = `<p class="meta">${esc(s.model || '')}${s.phase ? ` · phase: ${esc(s.phase)}` : ''}${age !== null ? ` · ${ago(age)} ago` : ''}</p>` +
    `<dl class="pp-dl">${row('What is happening', s.summary)}${row('Arms and people', s.arms_and_human)}${row('Changes', s.changes)}` +
    `${row('3D check', s.delta_3d)}${row('Limits', s.risks_or_limits)}${row('Next step', s.next_step)}</dl>` +
    (tags ? `<div class="pp-tags">${tags}</div>` : '');
}

// ---------- polling
let timer = null, busy = false;
function schedule(ms) { clearTimeout(timer); timer = setTimeout(tick, ms); }
// One poll: ask for the latest result, draw what changed, then plan the next poll.
async function tick() {
  if (document.hidden) { schedule(POLL_MS); return; }  // nothing to fetch while the tab is not seen
  if (busy) return;
  busy = true;
  try {
    const d = await getJSON(`/public/view?${viewQuery()}`);
    renderChoices(d.choices, d.shared);
    if (online !== true) { online = true; $('#offline').hidden = true; }
    const r = d.result;
    if (!r) {
      setStatus('wait', source === 'live' ? 'Server on, no frames from the lab right now' : 'Server on, waiting for the test scene');
    } else {
      const age = r.cameras && Object.values(r.cameras)[0]?.captured_at;
      const secs = age ? Math.round(Date.now() / 1000 - age) : null;
      const stale = secs !== null && secs > 30;
      setStatus(stale ? 'wait' : 'live', stale ? `Last frames ${ago(secs)} ago` : (source === 'live' ? 'Live' : 'Live · synthetic scene'));
      const key = d.seq + '|' + (d.result.model || '') + '|' + (d.result.pose6d_mode || '');
      if (key !== lastKey) {
        lastKey = key;
        renderCams(r, d.seq);
        renderObjects(r);
        renderAI(d.stream);
      }
      // The point cloud is bigger, so download it at most every CLOUD_MS (and right away the first time).
      if (key !== lastCloudKey && (performance.now() - lastCloudT > CLOUD_MS || lastCloudKey === -1)) {
        lastCloudKey = key; lastCloudT = performance.now();
        await update3d(d.seq);
      }
    }
    schedule(POLL_MS);
  } catch (e) {
    if (online !== false) {
      online = false; $('#offline').hidden = false; $('#tryCard').hidden = true;
      setStatus('off', 'Offline');
    }
    schedule(OFFLINE_RETRY_MS);
  } finally { busy = false; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(0); });

// ---------- model choice
// The "Try another model" buttons. The visitor's pick is sent with every request (see viewQuery).
function renderChoices(ch, shared) {
  if (!ch) return;
  $('#tryCard').hidden = false;
  const cur = { model: pick.model || ch.default.model, pose6d: pick.pose6d || ch.default.pose6d };
  const bar = (el, list, info, which) => {
    const sig = list.join() + '|' + cur[which] + '|' + ch.default[which];
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    el.innerHTML = list.map(n => `<button type="button" class="type-filter" data-${which}="${esc(n)}" aria-pressed="${n === cur[which]}" title="${esc((info[n] || [n, ''])[1])}">${esc((info[n] || [n])[0])}${n === ch.default[which] ? ' <span class="meta">(station)</span>' : ''}</button>`).join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset[which];
      pick[which] = v === ch.default[which] ? null : v;
      lastKey = ''; lastCloudKey = -1;
      $('#tryNote').textContent = pick.model || pick.pose6d ? 'Running the latest frames through your choice…' : '';
      schedule(0);
    }));
  };
  bar($('#modelBar'), ch.model, MODEL_INFO, 'model');
  bar($('#pose6dBar'), ch.pose6d, POSE_INFO, 'pose6d');
  if (pick.model || pick.pose6d) {
    const m = (MODEL_INFO[cur.model] || [cur.model, ''])[1], p = (POSE_INFO[cur.pose6d] || [cur.pose6d, ''])[1];
    $('#tryNote').textContent = shared ? '' : `Showing your choice: ${m}; 6D: ${p}.`;
  } else $('#tryNote').textContent = '';
}

// ---------- controls
document.querySelectorAll('[data-source]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.source === source) return;
  source = b.dataset.source; lastCloudKey = -1; lastCloudT = 0; lastKey = '';
  setPressed(b.parentElement, 'source', source);
  $('#cams').dataset.views = '';
  schedule(0);
}));
$('#kindBar').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
  kind = b.dataset.kind; setPressed($('#kindBar'), 'kind', kind);
  lastKey = ''; schedule(0);
}));
tick();
