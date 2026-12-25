// Starts the viewer on a robot page. Each page has the same elements (see robots/*/index.html)
// and a config.js next to it with the URDF path, joint text, presets and collision settings.
import { createRobotViewer } from './robot-viewer.js';
import { setupShare } from './share.js';
import { setupPanels } from './panels.js';
import { setupShowMe } from './show-me.js';

/**
 * @param {object} config       the robot's config.js
 * @param {Function} [addRoom]  puts the robot in a room where it can move (room.js), on the pages of robots with a LiDAR, a stereo camera or a Drive mode
 */
export function startRobotPage(config, addRoom) {
  const $ = (id) => document.getElementById(id);
  const viewer = createRobotViewer({
    viewport: $('viewport'),
    sliders: $('sliders'),
    status: $('status'),
    presetBar: $('presets'),
    resetButton: $('resetPose'),
    resetView: $('resetView'),
    playButton: $('playMotion'),
    note: $('viewerNote'),
    dofCount: $('dofCount'),
    collisionToggle: $('blockCollisions'),
    numbersToggle: $('showNumbers'),
    floorToggle: $('showFloor'),
    viewButtons: $('viewButtons'),
    underButton: $('viewUnder'),
    sliderHint: $('slidersHint'),
    dragToggle: $('dragParts'),
    ...config,
  });
  // No 3D graphics on this device: the page already says so. Turn off the controls that need the robot.
  if (!viewer) {
    document.querySelectorAll('.viewer-col button, .viewer-col input, #resetPose').forEach((c) => { c.disabled = true; });
    return null;
  }
  // Small read-only handle for testing in the browser console.
  window.labViewer = viewer;
  if (addRoom) addRoom(viewer, config); // before setupShare, which can put the robot somewhere in the room
  setupShare(viewer);
  setupPanels(viewer, config);
  setupShowMe(viewer, config);
  // "Start here" on the home page opens a robot with ?guide=1 (only robots with a `guide` in config.js).
  const guideOn = new URLSearchParams(location.search).get('guide') === '1';
  const embedded = document.documentElement.classList.contains('is-embed');
  if (config.guide && guideOn && !embedded) {
    import('./guide.js').then((m) => m.openGuide(viewer, config)).catch((err) => console.error(err));
  }
  return viewer;
}
