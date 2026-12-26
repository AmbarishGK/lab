// The "Try" buttons on a robot page: Teach mode, Game controller, (on arm pages) Show reach and Drag the hand
// and, on robots that carry them, LiDAR mode and Camera mode. A robot on wheels without those has a Drive mode.
// Each panel's code loads only when it opens, so the page itself stays small.
// A link with "#lidar=1" turns the LiDAR on, and "#camera=head" that stereo camera (the cards on the home page
// and "Copy link" use them). "#drive=1" opens the Drive mode.
// A shared Teach mode link ("#teach=...") opens Teach mode and plays the motion.
import { prefersLessMotion } from './motion.js';
import { parseShareHash } from './share.js';

const $ = (id) => document.getElementById(id);

export function setupPanels(viewer, config = {}) {
  const teachB = $('showTeach'), padB = $('showPad'), reachB = $('showReach'), lidarB = $('showLidar'), cameraB = $('showCamera'), driveB = $('showDrive'), handB = $('showHand');
  const teachP = $('teachPanel'), padP = $('padPanel'), reachP = $('reachPanel'), lidarP = $('lidarPanel'), cameraP = $('cameraPanel'), driveP = $('drivePanel'), handP = $('handPanel');
  if (!teachP && !padP) return;
  const buttons = [teachB, padB, reachB, lidarB, cameraB, driveB, handB].filter(Boolean);
  buttons.forEach((b) => { b.disabled = true; });

  let teachMod = null, padMod = null, reachMod = null, lidarMod = null, cameraMod = null, handMod = null;
  const loadTeach = () => (teachMod ||= import('./teach.js'));
  const loadPad = () => (padMod ||= import('./gamepad.js'));
  const loadReach = () => (reachMod ||= import('./reach.js'));
  const loadLidar = () => (lidarMod ||= import('./lidar.js'));
  const loadCamera = () => (cameraMod ||= import('./stereo.js'));
  const loadHand = () => (handMod ||= import('./drag-hand.js'));

  function setOpen(button, panel, open) {
    panel.hidden = !open;
    if (button) button.setAttribute('aria-expanded', String(open));
  }

  async function showTeach(open = true, start = null) {
    if (!teachP) return null;
    setOpen(teachB, teachP, open);
    if (!open) return teachP.teach || null;
    try {
      const m = await loadTeach();
      return m.openTeach(viewer, teachP, start);
    } catch (err) {
      console.error(err);
      teachP.textContent = 'Teach mode could not load. Check your connection and try again.';
      teachMod = null;
      return null;
    }
  }

  async function showPad(open = true) {
    if (!padP) return;
    setOpen(padB, padP, open);
    if (!open) { if (padP.pad) padP.pad.pause(); return; }
    try {
      const m = await loadPad();
      if (padP.hidden) return; // closed again while the code loaded
      m.openGamepad(viewer, padP, {
        // The controller's left button saves a pose in Teach mode (and opens Teach mode first).
        teach: async () => { const t = await showTeach(true); if (t) t.addPose(); },
      });
    } catch (err) {
      console.error(err);
      padP.textContent = 'The game controller could not load. Check your connection and try again.';
      padMod = null;
    }
  }

  // Reach view (arm pages only: the page's config.js has a `reach` entry).
  async function showReach(open = true) {
    if (!reachP || !config.reach) return;
    setOpen(reachB, reachP, open);
    if (reachB) reachB.textContent = open ? 'Hide reach' : 'Show reach';
    if (!open) { if (reachP.reach) reachP.reach.hide(); return; }
    try {
      const m = await loadReach();
      if (reachP.hidden) return;
      m.openReach(viewer, reachP, config.reach);
    } catch (err) {
      console.error(err);
      reachP.textContent = 'The reach view could not load. Check your connection and try again.';
      reachMod = null;
    }
  }

  // Drag the hand (robots with an arm: the page's config.js has a `hands` entry). It works together with every other panel.
  async function showHand(open = true) {
    if (!handP || !config.hands) return;
    setOpen(handB, handP, open);
    if (handB) handB.textContent = open ? 'Hide ring' : 'Drag the hand';
    if (!open) { if (handP.hands) handP.hands.hide(); return; }
    try {
      const m = await loadHand();
      if (handP.hidden) return;
      handP.hands ||= m.openHands(viewer, config.hands);
      handP.hands.show();
    } catch (err) {
      console.error(err);
      handP.textContent = 'Drag the hand could not load. Check your connection and try again.';
      handMod = null;
    }
  }

  // LiDAR mode (robots that carry a LiDAR: the page's config.js has a `lidar` and a `room` entry).
  // It opens the room (room.js), with the LiDAR in it (lidar.js). `cloud` false starts without the dots.
  async function showLidar(open = true, cloud = true) {
    if (!lidarP || !config.lidar) return;
    setOpen(lidarB, lidarP, open);
    if (lidarB) lidarB.textContent = open ? 'Exit LiDAR' : 'LiDAR mode';
    if (!open) {
      if (lidarP.lidar) lidarP.lidar.hide();
      if (!cameraP || cameraP.hidden) viewer.room.close();
      return;
    }
    viewer.room.open();
    if (cameraP && !cameraP.hidden) showCamera(false); // one sensor at a time; the room stays open
    try {
      const m = await loadLidar();
      if (lidarP.hidden) return;
      m.openLidar(viewer, lidarP, config.lidar, cloud);
    } catch (err) {
      console.error(err);
      lidarP.textContent = 'The LiDAR could not load. Check your connection and try again.';
      lidarMod = null;
    }
  }

  // Camera mode (robots that carry a stereo camera: the page's config.js has a `cameras` and a `room` entry).
  // The same room, with what the robot's two cameras see (stereo.js). `start`: { id, cloud }, see openStereo.
  async function showCamera(open = true, start = {}) {
    if (!cameraP || !config.cameras) return;
    setOpen(cameraB, cameraP, open);
    if (cameraB) cameraB.textContent = open ? 'Exit cameras' : 'Camera mode';
    if (!open) {
      if (cameraP.stereo) cameraP.stereo.hide();
      if (!lidarP || lidarP.hidden) viewer.room.close();
      return;
    }
    viewer.room.open();
    if (lidarP && !lidarP.hidden) showLidar(false);
    try {
      const m = await loadCamera();
      if (cameraP.hidden) return;
      m.openStereo(viewer, cameraP, config.cameras, start);
    } catch (err) {
      console.error(err);
      cameraP.textContent = 'The camera view could not load. Check your connection and try again.';
      cameraMod = null;
    }
  }

  // Drive mode (robots on wheels with neither of those sensors): only the room, with the arrow buttons of move.js.
  function showDrive(open = true) {
    if (!driveP) return;
    setOpen(driveB, driveP, open);
    if (driveB) driveB.textContent = open ? 'Exit Drive mode' : 'Drive mode';
    if (open) viewer.room.open(); else viewer.room.close();
  }

  // The panels open under the 3D view; scroll just enough to show the one that opened.
  const reveal = (panel) => {
    if (panel.hidden || !panel.scrollIntoView) return;
    requestAnimationFrame(() => panel.scrollIntoView({ block: 'nearest', behavior: prefersLessMotion() ? 'auto' : 'smooth' }));
  };
  if (teachB) teachB.addEventListener('click', async () => { await showTeach(teachP.hidden); reveal(teachP); });
  if (padB) padB.addEventListener('click', async () => { await showPad(padP.hidden); reveal(padP); });
  if (reachB) reachB.addEventListener('click', async () => { await showReach(reachP.hidden); reveal(reachP); });
  // The LiDAR button sits on the 3D view and changes what is in it, so the page stays where it is.
  if (lidarB) lidarB.addEventListener('click', () => showLidar(lidarP.hidden));
  if (handB) handB.addEventListener('click', () => showHand(handP.hidden));
  if (driveB) driveB.addEventListener('click', () => showDrive(driveP.hidden));
  // The camera's pictures are in its panel, so that one comes into view.
  if (cameraB) cameraB.addEventListener('click', async () => { await showCamera(cameraP.hidden); reveal(cameraP); });
  // Load the controller code early when a real controller is plugged in.
  window.addEventListener('gamepadconnected', () => { if (padP && !padP.hidden) return; loadPad().catch(() => { padMod = null; }); }, { once: true });

  viewer.onReady(async () => {
    buttons.forEach((b) => { b.disabled = false; });
    const shared = parseShareHash(location.hash);
    if (shared.camera) showCamera(true, { id: shared.camera, cloud: shared.cloud });
    else if (shared.drive) showDrive(true);
    else if (shared.lidar) showLidar(true, shared.cloud);
    const q = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (!q.has('teach')) return;
    try {
      const m = await loadTeach();
      const poses = m.decodeTeach(q.get('teach'), viewer.jointNames(), viewer.homePose());
      if (poses.length) showTeach(true, { poses, speed: parseInt(q.get('tspeed'), 10) });
    } catch (err) { console.error(err); }
  });
}
