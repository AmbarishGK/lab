// reBot Arm B601 by Seeed Studio (the RS version, from MuJoCo Menagerie): joint text and presets.
// Values are radians (meters for the gripper).
const pick = { joint2: -1.5, joint3: -1.9, joint4: 1.2, joint_left: 0.045 };

export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link6' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'link6', at: [0, 0, 0.155] }],
  urdf: '../../assets/robots/rebot/rebot.urdf',
  meshColors: true,
  viewDir: [0.8, 0.5, 1],
  dofText: '6 DOF + gripper',
  joints: {
    joint1: { label: 'Base rotation', help: 'Turns the whole arm left and right.' },
    joint2: { label: 'Shoulder', help: 'Swings the upper arm up and forward.' },
    joint3: { label: 'Elbow', help: 'Opens and closes the elbow.' },
    joint4: { label: 'Wrist pitch', help: 'Tilts the wrist up and down.' },
    joint5: { label: 'Wrist side', help: 'Swings the gripper left and right.' },
    joint6: { label: 'Wrist roll', help: 'Spins the gripper around its long axis.' },
    joint_left: { label: 'Gripper', help: 'Slides both fingers open and closed.' },
  },
  linkLabels: {
    base_link: 'base', link1: 'shoulder', link2: 'upper arm', link3: 'lower arm', link4: 'wrist', link5: 'wrist', link6: 'gripper',
    gripper_left: 'left finger', gripper_right: 'right finger',
  },
  // At the start pose the wrist lies on the upper arm, as in the maker's file, so those are not checked against each other.
  collision: { voxel: 0.004, ignore: [['gripper_left', 'gripper_right'], ['link2', 'link4'], ['link2', 'link5']] },
  presets: [
    { id: 'ready', label: 'Ready', values: { joint2: -1.4, joint3: -1.5, joint4: 0.1 } },
    { id: 'reach', label: 'Reach forward', values: { joint2: -2.2, joint3: -0.9, joint4: -1.1, joint_left: 0.03 } },
    { id: 'pick', label: 'Pick ready', values: pick },
    { id: 'tall', label: 'Stand tall', values: { joint2: -1.57, joint3: -2.9, joint4: 0 } },
  ],
  // Play motion: get ready, pick on one side, put down on the other.
  motion: ['ready', 'pick', { values: { ...pick, joint_left: 0.01 } }, 'ready', { values: { ...pick, joint_left: 0.01, joint1: 1 } }, { values: { ...pick, joint1: 1 } }, 'ready', 'tall', 'ready', 'home'],
};
