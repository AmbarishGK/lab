// Starts the viewer on a robot page. Each page has the same elements (see robots/*/index.html)
// and a config.js next to it with the URDF path, joint text, presets and collision settings.
import { createRobotViewer } from './robot-viewer.js';
import { setupShare } from './share.js';
import { setupPanels } from './panels.js';

export function startRobotPage(config) {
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
  // Small read-only handle for testing in the browser console.
  window.labViewer = viewer;
  setupShare(viewer);
  setupPanels(viewer, config);
  return viewer;
}
