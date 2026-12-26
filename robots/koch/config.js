// Koch v1.1 follower arm (the low cost arm by Alexander Koch, version by Jess Moss): joint text and presets.
// Values are radians.
import { repeat } from '../../assets/js/motion.js';

const pick = { pitch: -0.2, elbow: 0, wrist_pitch: -1.37, gripper: -1.0 };

export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'gripper_static_finger' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'gripper_static_finger', at: [-0.06, 0, 0] }],
  urdf: '../../assets/robots/koch/koch.urdf',
  meshColors: true,
  viewDir: [0.7, 0.5, 1],
  dofText: '5 DOF + gripper',
  joints: {
    base_rotation: { label: 'Base rotation', help: 'Turns the whole arm left and right.' },
    pitch: { label: 'Shoulder', help: 'Swings the upper arm forward and back.' },
    elbow: { label: 'Elbow', help: 'Bends the lower arm.' },
    wrist_pitch: { label: 'Wrist pitch', help: 'Tilts the gripper up and down.' },
    wrist_roll: { label: 'Wrist roll', help: 'Spins the gripper around its long axis.' },
    gripper: { label: 'Gripper', help: 'Opens and closes the moving finger.' },
  },
  linkLabels: {
    base_link: 'base', shoulder_rotation: 'shoulder', shoulder_to_elbow: 'upper arm', elbow_to_wrist_extension: 'lower arm',
    elbow_to_wrist: 'wrist', gripper_static_finger: 'gripper', gripper_moving_finger: 'moving finger',
  },
  collision: { voxel: 0.003 },
  presets: [
    { id: 'rest', label: 'Rest', values: { pitch: 0.45, elbow: 1.1, wrist_pitch: 0.6 } },
    { id: 'reach', label: 'Reach forward', values: { pitch: -0.9, elbow: -0.7, gripper: -0.6 } },
    { id: 'pick', label: 'Pick ready', values: pick },
  ],
  // Play motion: pick something up on one side and put it down on the other.
  motion: ['pick', { values: { ...pick, gripper: -0.2 } }, 'home', { values: { ...pick, gripper: -0.2, base_rotation: 0.9 } }, { values: { ...pick, base_rotation: 0.9 } }, 'home', 'reach',
    ...repeat([{ pitch: -0.9, elbow: -0.7, gripper: 0 }, { pitch: -0.9, elbow: -0.7, gripper: -0.6 }], 2), 'home'],
};
