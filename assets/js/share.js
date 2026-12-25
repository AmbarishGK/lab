// Share and embed links for a robot page.
//
// A shared link keeps the pose, the camera and the view options in the part after "#":
//   #pose=3:0.52,7:-1.2&at=0.8,-0.5,0.4&view=1.2,0.9,1.4,0,0.5,0&floor=1&nums=0&play=1&lidar=1&cloud=0
// "at" is where the robot stands, on robots that can move in a room (move.js): x, y (meters) and turn (radians).
// "lidar=1" turns the LiDAR on, on robots that have one (panels.js does it), and "cloud=0" leaves its point cloud off.
// "camera=head" does the same with that stereo camera, on robots that have one (the ids are in config.js `cameras`).
// "drive=1" opens the Drive mode, on robots on wheels that have neither.
// "play=1" starts Play motion when the page opens (not when the reader has asked for less motion).
// "pose" lists only the joints that are not at the start pose, as joint number (J3 is 3)
// and value. "?embed=1" shows only the 3D view, for an <iframe> on another site.
// "?theme=dark" or "?theme=light" picks the colors (the page head reads both).

import { prefersLessMotion } from './motion.js';

const $ = (id) => document.getElementById(id);
/** A number with at most 3 decimals, as short as it can be (0.5, not 0.500). */
export const fmt = (x) => String(Math.round(x * 1000) / 1000);

/**
 * Writes a pose as "3:0.52,7:-1.2": only the joints that are not at the start pose,
 * as joint number (J3 is 3) and value. Share links and Teach mode links both use it.
 */
export function poseText(values, names, home) {
  return names
    .map((name, i) => (Math.abs(values[name] - home[name]) > 5e-4 ? `${i + 1}:${fmt(values[name])}` : null))
    .filter(Boolean).join(',');
}

/** Reads "3:0.52,7:-1.2" into { 3: 0.52, 7: -1.2 }. Bad parts are skipped. */
export function readPoseText(text) {
  const out = {};
  for (const part of String(text || '').split(',')) {
    if (!part) continue;
    const [i, v] = part.split(':');
    const n = parseInt(i, 10), x = parseFloat(v);
    if (Number.isInteger(n) && n > 0 && Number.isFinite(x)) out[n] = x;
  }
  return out;
}

/** Reads the part after "#" into { pose, at, view, floor, nums, play, lidar, drive, camera, cloud }. Unknown parts are ignored. */
export function parseShareHash(hash) {
  const out = {};
  const q = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const pose = q.get('pose');
  if (pose) out.pose = readPoseText(pose);
  for (const [key, count] of [['at', 3], ['view', 6]]) {
    const v = (q.get(key) || '').split(',').map(Number);
    if (v.length === count && v.every(Number.isFinite)) out[key] = v;
  }
  if (q.has('floor')) out.floor = q.get('floor') === '1';
  if (q.has('nums')) out.nums = q.get('nums') !== '0';
  if (q.get('play') === '1') out.play = true;
  if (q.get('lidar') === '1') out.lidar = true;
  if (q.get('drive') === '1') out.drive = true;
  if (/^[\w-]+$/.test(q.get('camera') || '')) out.camera = q.get('camera');
  if (q.get('cloud') === '0') out.cloud = false;
  // A link from the short time when these robots always stood in the room: the room without the dots.
  if (out.at && !out.lidar && !out.camera && !out.drive) { out.lidar = true; out.cloud = false; }
  return out;
}

/** Builds the part after "#" for the viewer's current state. */
export function shareHash(viewer, { floor, nums, lidar, camera, drive, cloud } = {}) {
  const pose = poseText(viewer.pose(), viewer.jointNames(), viewer.homePose());
  const q = [];
  if (pose) q.push(`pose=${pose}`);
  if (viewer.room) {
    const { x, y, turn } = viewer.place();
    if (x || y || turn) q.push(`at=${[x, y, turn].map(fmt).join(',')}`);
  }
  q.push(`view=${viewer.getView(true).map(fmt).join(',')}`);
  if (floor) q.push('floor=1');
  // Both ways are written, because joint numbers start on for some robots and off for others.
  if (nums !== undefined) q.push(`nums=${nums ? 1 : 0}`);
  // A Teach mode motion has its own link (Teach mode, Copy link), so only the robot's own motion counts here.
  if (viewer.playingOwn ?? viewer.playing) q.push('play=1');
  if (lidar) q.push('lidar=1');
  if (camera) q.push(`camera=${camera}`);
  if (drive) q.push('drive=1');
  if ((lidar || camera) && cloud === false) q.push('cloud=0');
  return '#' + q.join('&');
}

/** Puts a shared state on the viewer: pose, camera and view options. */
export function applyShareHash(viewer, hash, { numbersToggle } = {}) {
  const s = parseShareHash(hash);
  if (s.floor !== undefined) viewer.setFloor(s.floor);
  if (s.nums !== undefined && numbersToggle) {
    numbersToggle.checked = s.nums;
    numbersToggle.dispatchEvent(new Event('change'));
  }
  if (s.pose) {
    const names = viewer.jointNames();
    const values = {};
    for (const [n, x] of Object.entries(s.pose)) if (names[n - 1]) values[names[n - 1]] = x;
    viewer.setPose(values);
  }
  // Only for a mode that this robot has (panels.js turns it on): nothing on the page could close the room again otherwise.
  if ($(s.camera ? 'cameraPanel' : s.drive ? 'drivePanel' : s.lidar ? 'lidarPanel' : '') && viewer.room) {
    viewer.room.open();
    if (s.at) viewer.room.putRobot(...s.at); // before the view, because the camera goes along
  }
  if (s.view) viewer.setView(s.view);
  if (s.play && viewer.play && !prefersLessMotion()) viewer.play();
  return s;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Wires the "Copy link" and "Embed code" buttons, applies a shared link when the
 * page opens, and adds an "Open in Robot Lab" link when the page is embedded.
 */
export function setupShare(viewer) {
  const linkButton = $('copyLink'), embedButton = $('showEmbed');
  const panel = $('embedPanel'), code = $('embedCode'), copyCode = $('copyEmbed');
  const status = $('shareStatus'), lidarPanel = $('lidarPanel'), cameraPanel = $('cameraPanel'), drivePanel = $('drivePanel');
  const floorToggle = $('showFloor'), numbersToggle = $('showNumbers');
  const embedded = document.documentElement.classList.contains('is-embed');
  const pageUrl = () => location.origin + location.pathname;
  const title = (document.querySelector('.robot-head h1') || {}).textContent || document.title;

  let statusTimer = 0;
  const say = (text) => {
    if (!status) return;
    status.textContent = text;
    clearTimeout(statusTimer);
    if (text) statusTimer = setTimeout(() => { status.textContent = ''; }, 3000);
  };
  const sensor = () => (cameraPanel && !cameraPanel.hidden ? cameraPanel.stereo : lidarPanel && !lidarPanel.hidden ? lidarPanel.lidar : null);
  const currentHash = () => shareHash(viewer, {
    floor: !!(floorToggle && floorToggle.checked),
    nums: numbersToggle ? numbersToggle.checked : true,
    lidar: !!lidarPanel && !lidarPanel.hidden,
    camera: cameraPanel && !cameraPanel.hidden && cameraPanel.stereo ? cameraPanel.stereo.camera : undefined,
    drive: !!drivePanel && !drivePanel.hidden,
    cloud: sensor() ? sensor().cloudOn : undefined,
  });
  const embedHtml = () => {
    const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? '&theme=dark' : '';
    const src = `${pageUrl()}?embed=1${theme}${currentHash()}`.replace(/&/g, '&amp;');
    const safeTitle = title.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
    return `<iframe src="${src}" title="${safeTitle} (3D, Robot Lab)" width="100%" height="480" style="border:0;border-radius:12px;max-width:720px" loading="lazy" allow="fullscreen"></iframe>`;
  };

  if (linkButton) {
    linkButton.addEventListener('click', async () => {
      const url = pageUrl() + currentHash();
      history.replaceState(null, '', currentHash());
      if (await copyText(url)) say((viewer.playingOwn ?? viewer.playing) ? 'Link copied. It opens this robot with its motion playing.' : 'Link copied. It opens this robot in this pose.');
      else say('Copy the link from the address bar.');
    });
  }
  if (embedButton && panel) {
    embedButton.addEventListener('click', () => {
      const open = panel.hidden;
      panel.hidden = !open;
      embedButton.setAttribute('aria-expanded', String(open));
      if (open && code) { code.value = embedHtml(); code.focus(); if (code.select) code.select(); }
    });
  }
  if (copyCode && code) {
    copyCode.addEventListener('click', async () => {
      code.value = embedHtml(); // the pose may have changed since the panel opened
      if (await copyText(code.value)) say('Embed code copied. Paste it into your web page.');
      else { code.focus(); if (code.select) code.select(); say('Press Ctrl+C (or ⌘+C) to copy the code.'); }
    });
  }

  viewer.onReady(() => {
    if (location.hash) applyShareHash(viewer, location.hash, { numbersToggle });
  });

  if (embedded) {
    const viewport = $('viewport');
    if (viewport) {
      const a = document.createElement('a');
      a.className = 'embed-open';
      a.href = pageUrl();
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Open in Robot Lab ↗';
      // Keep the shared pose when the full page opens.
      a.addEventListener('click', () => { a.href = pageUrl() + currentHash(); });
      viewport.appendChild(a);
    }
  }
}
