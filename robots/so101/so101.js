// SO-101 page: joint text and preset poses. Values are radians, inside the URDF limits.
import { createRobotViewer } from '../../assets/js/robot-viewer.js';

const viewer = createRobotViewer({
  viewport: document.getElementById('viewport'),
  sliders: document.getElementById('sliders'),
  status: document.getElementById('status'),
  presetBar: document.getElementById('presets'),
  resetButton: document.getElementById('resetPose'),
  resetView: document.getElementById('resetView'),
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
  presets: [
    // Folded up, the way the arm is parked when not in use.
    { id: 'rest',  label: 'Rest',          values: { shoulder_pan: 0, shoulder_lift: -1.74533, elbow_flex: 1.69, wrist_flex: 0.6, wrist_roll: 0, gripper: 0 } },
    // Arm stretched out in front, gripper open.
    { id: 'reach', label: 'Reach forward', values: { shoulder_pan: 0, shoulder_lift: 0.9, elbow_flex: -0.9, wrist_flex: 0, wrist_roll: 0, gripper: 0.6 } },
    // Leaning over the table with the gripper pointing down and open.
    { id: 'pick',  label: 'Pick ready',    values: { shoulder_pan: 0, shoulder_lift: 0.45, elbow_flex: 0.75, wrist_flex: 1.0, wrist_roll: 0, gripper: 1.0 } },
  ],
});

// Small read-only handle for testing in the browser console.
window.labViewer = viewer;
