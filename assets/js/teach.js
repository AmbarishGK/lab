// Teach mode: save poses one by one, then play them back in a loop.
// This is how many real robot arms are programmed: an operator moves the arm to a pose,
// saves it as a waypoint on the "teach pendant", and the robot replays the waypoints.
//
// A taught motion can be shared: the link keeps it after "#", as
//   #teach=3:0.52,7:-1.2~1:0.3~&tspeed=1
// One pose per "~"-separated part, each listing the joints that are not at the start
// pose as joint number (J3 is 3) and value. An empty part is the start pose.
// Loaded only when the Teach mode panel opens, so it costs nothing on page load.

const SPEEDS = [
  { label: 'Slow', ms: 1400, hold: 700 },
  { label: 'Normal', ms: 900, hold: 450 },
  { label: 'Fast', ms: 500, hold: 200 },
];
export const MAX_POSES = 24;
const fmt = (x) => String(Math.round(x * 1000) / 1000);

/** Builds the "teach" text for a list of poses ({ jointName: value }). */
export function encodeTeach(poses, names, home) {
  return poses.map((p) => names
    .map((name, i) => (Math.abs(p[name] - home[name]) > 5e-4 ? `${i + 1}:${fmt(p[name])}` : null))
    .filter(Boolean).join(',')).join('~');
}

/** Reads the "teach" text back into full poses. Bad parts are skipped. */
export function decodeTeach(text, names, home) {
  if (typeof text !== 'string' || !text) return [];
  return text.split('~').slice(0, MAX_POSES).map((part) => {
    const pose = { ...home };
    for (const item of part.split(',')) {
      if (!item) continue;
      const [i, v] = item.split(':');
      const n = parseInt(i, 10), x = parseFloat(v);
      if (Number.isInteger(n) && names[n - 1] && Number.isFinite(x)) pose[names[n - 1]] = x;
    }
    return pose;
  });
}

const el = (tag, attrs = {}, text = '') => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text) e.textContent = text;
  return e;
};

/**
 * Fills the panel and wires it to the viewer. Returns { addPose, play, toggle } for other
 * controls (the game controller's "save" button adds a pose).
 * start: { poses, speed } from a shared link, or null.
 */
export function openTeach(viewer, panel, start = null) {
  if (panel.teach) return panel.teach;
  const names = viewer.jointNames(), home = viewer.homePose();
  let poses = [];
  let speed = 1;

  panel.textContent = '';
  panel.append(
    el('h2', { class: 'panel-title' }, 'Teach mode'),
    el('p', { class: 'panel-note' }, 'Pose the robot with the sliders, the pose buttons or by dragging a part. Press Save pose. Do it again for each step. Play then goes through your poses in a loop. This is how many real robot arms are taught a job.'),
  );
  const row = el('div', { class: 'panel-row' });
  const saveB = el('button', { type: 'button', class: 'button is-small' }, 'Save pose');
  const playB = el('button', { type: 'button', class: 'button-outline is-small' }, '▶ Play');
  const undoB = el('button', { type: 'button', class: 'button-outline is-small' }, 'Remove last');
  const clearB = el('button', { type: 'button', class: 'button-outline is-small' }, 'Clear');
  const speedL = el('label', { class: 'panel-inline' }, 'Speed ');
  const speedS = el('select', { class: 'panel-select' });
  SPEEDS.forEach((sp, i) => { const op = el('option', { value: String(i) }, sp.label); speedS.appendChild(op); });
  speedL.appendChild(speedS);
  const linkB = el('button', { type: 'button', class: 'button-outline is-small' }, 'Copy link');
  row.append(saveB, playB, undoB, clearB, speedL, linkB);
  const list = el('div', { class: 'teach-list', role: 'group', 'aria-label': 'Saved poses' });
  const status = el('p', { class: 'panel-status', role: 'status', 'aria-live': 'polite' });
  panel.append(row, list, status);

  const isMine = () => viewer.playing && playingMine;
  let playingMine = false;
  const steps = () => poses.map((values) => ({ values, ms: SPEEDS[speed].ms, hold: SPEEDS[speed].hold }));

  function say(text) { status.textContent = text; }
  function render() {
    list.textContent = '';
    poses.forEach((_, i) => {
      const b = el('button', { type: 'button', class: 'teach-chip', title: `Go to pose ${i + 1}`, 'aria-label': `Go to saved pose ${i + 1}` }, String(i + 1));
      b.addEventListener('click', () => { viewer.stop(); viewer.goTo(poses[i]); });
      list.appendChild(b);
    });
    const n = poses.length;
    playB.disabled = n < 2;
    undoB.disabled = clearB.disabled = linkB.disabled = n === 0;
    saveB.disabled = n >= MAX_POSES;
    playB.textContent = isMine() ? '■ Stop' : '▶ Play';
    playB.classList.toggle('is-playing', isMine());
  }
  function sayCount() {
    const n = poses.length;
    if (!n) say('No poses saved yet.');
    else if (n === 1) say('1 pose saved. Save at least one more to play.');
    else say(`${n} poses saved.`);
  }
  function addPose() {
    if (poses.length >= MAX_POSES) { say(`You can save up to ${MAX_POSES} poses.`); return; }
    viewer.stop();
    poses.push(viewer.pose());
    render();
    sayCount();
  }
  function play() {
    if (isMine()) { viewer.stop(); return; }
    if (poses.length < 2) { sayCount(); return; }
    playingMine = true;
    viewer.play(steps());
    render();
  }
  viewer.onPlayChange((on) => { if (!on) playingMine = false; render(); });

  saveB.addEventListener('click', addPose);
  playB.addEventListener('click', play);
  undoB.addEventListener('click', () => { if (isMine()) viewer.stop(); poses.pop(); render(); sayCount(); });
  clearB.addEventListener('click', () => { if (isMine()) viewer.stop(); poses = []; render(); sayCount(); });
  speedS.addEventListener('change', () => {
    speed = Number(speedS.value) || 0;
    if (isMine()) { playingMine = true; viewer.play(steps()); }
  });
  linkB.addEventListener('click', async () => {
    const hash = `#teach=${encodeTeach(poses, names, home)}&tspeed=${speed}&view=${viewer.getView().map(fmt).join(',')}`;
    const url = location.origin + location.pathname + hash;
    history.replaceState(null, '', hash);
    try { await navigator.clipboard.writeText(url); say('Link copied. It opens this robot with your taught motion playing.'); }
    catch { say('Copy the link from the address bar.'); }
  });

  if (start && Array.isArray(start.poses)) {
    poses = start.poses.slice(0, MAX_POSES);
    speed = SPEEDS[start.speed] ? start.speed : 1;
  }
  // Mark the chosen speed (set before anyone touches the list).
  [...speedS.querySelectorAll('option')].forEach((op, i) => { if (i === speed) op.setAttribute('selected', ''); else op.removeAttribute('selected'); });
  render();
  sayCount();
  const lessMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (start && poses.length >= 2 && !lessMotion) play();

  panel.teach = { addPose, play, get count() { return poses.length; } };
  return panel.teach;
}
