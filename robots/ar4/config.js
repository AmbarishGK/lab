// AR4 (mk3) by Annin Robotics: joint text and presets. Values are radians (meters for the gripper).
const pick = { joint_2: 0.35, joint_3: 0.25, joint_5: 0.97, gripper_jaw1_joint: 0.014 };

export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link_6' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'link_6', at: [0, 0, 0.055] }],
  urdf: '../../assets/robots/ar4/ar4.urdf',
  meshColors: true,
  viewDir: [0.8, 0.5, 1],
  dofText: '6 DOF + gripper',
  joints: {
    joint_1: { label: 'Base rotation', help: 'Turns the whole arm left and right.' },
    joint_2: { label: 'Shoulder', help: 'Leans the upper arm forward and back.' },
    joint_3: { label: 'Elbow', help: 'Tips the forearm up and down.' },
    joint_4: { label: 'Forearm roll', help: 'Spins the forearm around its own length.' },
    joint_5: { label: 'Wrist pitch', help: 'Tilts the gripper up and down.' },
    joint_6: { label: 'Wrist roll', help: 'Spins the gripper around its long axis.' },
    gripper_jaw1_joint: { label: 'Gripper', help: 'Slides both jaws open and closed.' },
  },
  linkLabels: {
    base_link: 'base', link_1: 'shoulder', link_2: 'upper arm', link_3: 'forearm', link_4: 'forearm', link_5: 'wrist', link_6: 'gripper',
    gripper_jaw1_link: 'left jaw', gripper_jaw2_link: 'right jaw',
  },
  collision: { voxel: 0.004, ignore: [['gripper_jaw1_link', 'gripper_jaw2_link'], ['link_3', 'link_5']] },
  presets: [
    { id: 'pick', label: 'Pick ready', values: pick },
    { id: 'reach', label: 'Reach forward', values: { joint_2: 1.1, joint_3: -0.9, joint_5: 0.2 } },
    { id: 'back', label: 'Lean back', values: { joint_2: -0.6, joint_3: 0.4, joint_5: 0.4 } },
    { id: 'up', label: 'Point up', values: { joint_3: -1.4 } },
  ],
  // Play motion: pick on one side, put down on the other.
  motion: ['pick', { values: { ...pick, gripper_jaw1_joint: 0.002 } }, 'home', { values: { ...pick, gripper_jaw1_joint: 0.002, joint_1: 1 } }, { values: { ...pick, joint_1: 1 } }, 'home', 'up', 'home'],
};
