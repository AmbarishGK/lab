// The "Try" buttons on a robot page: Teach mode and Game controller.
// Each panel's code loads only when it opens, so the page itself stays small.
// A shared Teach mode link ("#teach=...") opens Teach mode and plays the motion.

const $ = (id) => document.getElementById(id);

export function setupPanels(viewer) {
  const teachB = $('showTeach'), padB = $('showPad');
  const teachP = $('teachPanel'), padP = $('padPanel');
  if (!teachP && !padP) return;
  [teachB, padB].forEach((b) => { if (b) b.disabled = true; });

  let teachMod = null, padMod = null;
  const loadTeach = () => (teachMod ||= import('./teach.js'));
  const loadPad = () => (padMod ||= import('./gamepad.js'));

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

  // The panels open under the 3D view; scroll just enough to show the one that opened.
  const reveal = (panel) => {
    if (panel.hidden || !panel.scrollIntoView) return;
    const less = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => panel.scrollIntoView({ block: 'nearest', behavior: less ? 'auto' : 'smooth' }));
  };
  if (teachB) teachB.addEventListener('click', async () => { await showTeach(teachP.hidden); reveal(teachP); });
  if (padB) padB.addEventListener('click', async () => { await showPad(padP.hidden); reveal(padP); });
  // Load the controller code early when a real controller is plugged in.
  window.addEventListener('gamepadconnected', () => { if (padP && !padP.hidden) return; loadPad().catch(() => { padMod = null; }); }, { once: true });

  viewer.onReady(async () => {
    [teachB, padB].forEach((b) => { if (b) b.disabled = false; });
    const q = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (!q.has('teach')) return;
    try {
      const m = await loadTeach();
      const poses = m.decodeTeach(q.get('teach'), viewer.jointNames(), viewer.homePose());
      if (poses.length) showTeach(true, { poses, speed: parseInt(q.get('tspeed'), 10) });
    } catch (err) { console.error(err); }
  });
}
