// SO-101 page: joint text and preset poses. Values are radians, inside the URDF limits.
import { createRobotViewer } from '../../assets/js/robot-viewer.js';
import { setupShare } from '../../assets/js/share.js';
import { setupPanels } from '../../assets/js/panels.js';

const viewer = createRobotViewer({
  viewport: document.getElementById('viewport'),
  sliders: document.getElementById('sliders'),
  status: document.getElementById('status'),
  presetBar: document.getElementById('presets'),
  resetButton: document.getElementById('resetPose'),
  resetView: document.getElementById('resetView'),
  playButton: document.getElementById('playMotion'),
  note: document.getElementById('viewerNote'),
  dofCount: document.getElementById('dofCount'),
  dofText: '5 DOF + gripper',
  collisionToggle: document.getElementById('blockCollisions'),
  numbersToggle: document.getElementById('showNumbers'),
  floorToggle: document.getElementById('showFloor'),
  viewButtons: document.getElementById('viewButtons'),
  underButton: document.getElementById('viewUnder'),
  sliderHint: document.getElementById('slidersHint'),
  dragToggle: document.getElementById('dragParts'),
  urdf: '../../assets/robots/so101/so101_new_calib.urdf',
  viewDir: [0.7, 0.5, 1],
  joints: {
    shoulder_pan:  { label: 'Base rotation', help: 'Turns the whole arm left and right.' },
    shoulder_lift: { label: 'Shoulder',      help: 'Swings the upper arm forward and back.' },
    elbow_flex:    { label: 'Elbow',         help: 'Bends the lower arm.' },
    wrist_flex:    { label: 'Wrist pitch',   help: 'Tilts the gripper up and down.' },
    wrist_roll:    { label: 'Wrist roll',    help: 'Spins the gripper around its long axis.' },
    gripper:       { label: 'Gripper',       help: 'Opens and closes the moving jaw.' },
  },
  // Names used in the message when a move is stopped.
  linkLabels: {
    base_link: 'base',
    shoulder_link: 'shoulder',
    upper_arm_link: 'upper arm',
    lower_arm_link: 'lower arm',
    wrist_link: 'wrist',
    gripper_link: 'gripper',
    moving_jaw_so101_v1_link: 'moving jaw',
  },
  // Self-collision check on the real mesh shapes, in 4 mm cubes.
  // Neighbor links (joined by one joint) always touch, so they are not checked.
  collision: { voxel: 0.004 },
  // Every preset, and the straight path between any two presets or the zero pose,
  // was checked to be free of collisions with the table and between links.
  presets: [
    // Folded up, the way the arm is parked when not in use.
    // (The elbow stops at 1.5 rad here: at its 1.69 rad limit the lower arm runs into the shoulder.)
    { id: 'rest',  label: 'Rest',          values: { shoulder_pan: 0, shoulder_lift: -1.74533, elbow_flex: 1.5, wrist_flex: 0.6, wrist_roll: 0, gripper: 0 } },
    // Arm stretched out in front, gripper open.
    { id: 'reach', label: 'Reach forward', values: { shoulder_pan: 0, shoulder_lift: 0.9, elbow_flex: -0.9, wrist_flex: 0, wrist_roll: 0, gripper: 0.6 } },
    // Gripper open and pointing straight down, about 5 cm above the table and 22 cm in front of the base.
    { id: 'pick',  label: 'Pick ready',    values: { shoulder_pan: 0, shoulder_lift: -0.125, elbow_flex: 0.325, wrist_flex: 1.3, wrist_roll: 0, gripper: 1.0 } },
  ],
});

// Small read-only handle for testing in the browser console.
window.labViewer = viewer;
setupShare(viewer);
setupPanels(viewer);
