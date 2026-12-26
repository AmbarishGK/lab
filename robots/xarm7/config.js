// UFACTORY xArm7 with its gripper: joint text, start pose and preset poses. Values are radians.
export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link7' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'link7', at: [0, 0, 0.15] }],
  urdf: '../../assets/robots/xarm7/xarm7.urdf',
  meshColors: true,
  dofText: '7 DOF + gripper',
  viewDir: [0.9, 0.45, 1],
  // The "home" pose from the MuJoCo Menagerie model.
  home: { joint2: -0.247, joint4: 0.909, joint6: 1.15644 },
  joints: {
    joint1: { label: 'Base rotation', help: 'Turns the whole arm around the vertical axis.' },
    joint2: { label: 'Shoulder', help: 'Tilts the arm forward and back.' },
    joint3: { label: 'Upper arm twist', help: 'Spins the upper arm around its own length.' },
    joint4: { label: 'Elbow', help: 'Bends the elbow.' },
    joint5: { label: 'Forearm twist', help: 'Spins the forearm around its own length.' },
    joint6: { label: 'Wrist', help: 'Bends the wrist.' },
    joint7: { label: 'Flange twist', help: 'Spins the gripper around its long axis.' },
    left_driver_joint: { label: 'Gripper', help: 'Closes both fingers. The finger links move together as one linkage.' },
  },
  linkLabels: {
    link_base: 'base', link1: 'shoulder', link2: 'upper arm', link3: 'upper arm', link4: 'elbow',
    link5: 'forearm', link6: 'wrist', link7: 'gripper',
    left_outer_knuckle: 'left finger', left_finger: 'left finger', left_inner_knuckle: 'left finger',
    right_outer_knuckle: 'right finger', right_finger: 'right finger', right_inner_knuckle: 'right finger',
  },
  // The gripper is a linkage: its parts slide past each other and touch by design, so pairs
  // inside the gripper are not checked.
  collision: {
    voxel: 0.004,
    ignore: [
      ['left_finger', 'left_inner_knuckle'], ['right_finger', 'right_inner_knuckle'],
      ['left_finger', 'right_finger'], ['left_outer_knuckle', 'left_inner_knuckle'],
      ['right_outer_knuckle', 'right_inner_knuckle'], ['left_finger', 'left_outer_knuckle'],
      ['right_finger', 'right_outer_knuckle'],
    ],
  },
  presets: [
    { id: 'reach', label: 'Reach forward', values: { joint2: 0.4, joint4: 1.97, joint6: 0 } },
    { id: 'pick', label: 'Pick from table', values: { joint2: 0.55, joint4: 1.25, joint6: 0.7 } },
    { id: 'tall', label: 'Stand tall', values: { joint2: 0, joint4: 3.14, joint6: 0, left_driver_joint: 0.85 } },
    { id: 'side', label: 'Turn and grip', values: { joint1: 1.2, joint2: 0.2, joint4: 1.3, joint6: 1.1, joint7: 1, left_driver_joint: 0.6 } },
  ],
};
