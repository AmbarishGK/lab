// I2RT YAM: joint text, start pose and preset poses. Values are radians (meters for the gripper).
export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link_6' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'link_6', at: [0, 0, 0.135] }],
  urdf: '../../assets/robots/yam/yam.urdf',
  meshColors: true,
  dofText: '6 DOF + gripper',
  viewDir: [0.9, 0.45, 1],
  // The "home" pose from the MuJoCo Menagerie model.
  home: { joint2: 1.047, joint3: 1.047, left_finger: 0.02 },
  joints: {
    joint1: { label: 'Base rotation', help: 'Turns the whole arm around the vertical axis.' },
    joint2: { label: 'Shoulder', help: 'Lifts the upper arm up and down.' },
    joint3: { label: 'Elbow', help: 'Bends the elbow.' },
    joint4: { label: 'Wrist (up/down)', help: 'Tips the gripper up and down.' },
    joint5: { label: 'Wrist (side)', help: 'Swings the gripper left and right.' },
    joint6: { label: 'Wrist twist', help: 'Spins the gripper around its long axis.' },
    left_finger: { label: 'Gripper', help: 'Slides both fingers open and closed.' },
  },
  linkLabels: {
    arm: 'base', link_1: 'shoulder', link_2: 'upper arm', link_3: 'forearm', link_4: 'wrist',
    link_5: 'wrist', link_6: 'gripper', link_left_finger: 'left finger', link_right_finger: 'right finger',
  },
  collision: { voxel: 0.004, ignore: [['link_left_finger', 'link_right_finger']] },
  presets: [
    { id: 'reach', label: 'Reach forward', values: { joint2: 2.0, joint3: 2.6, joint4: -0.5, left_finger: 0.035 } },
    { id: 'pick', label: 'Pick from table', values: { joint2: 2.05, joint3: 1.6, joint4: -0.9, left_finger: 0.035 } },
    { id: 'tall', label: 'Point up', values: { joint2: 1.57, joint3: 3.14 } },
    { id: 'side', label: 'Turn and grip', values: { joint1: 1.2, joint2: 1.8, joint3: 2.0, joint4: -0.6, joint6: 1.0, left_finger: 0 } },
  ],
};
