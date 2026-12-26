// Universal Robots UR5e: joint text, start pose and preset poses. Values are radians.
export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'wrist_3_link' },
  // Drag the hand (assets/js/drag-hand.js): the middle of the flange, because this model has no gripper.
  hands: [{ link: 'wrist_3_link', at: [0, 0.1, 0] }],
  urdf: '../../assets/robots/ur5e/ur5e.urdf',
  meshColors: true,
  viewDir: [0.9, 0.45, 1],
  // The "home" pose from the MuJoCo Menagerie model.
  home: { shoulder_pan_joint: -1.5708, shoulder_lift_joint: -1.5708, elbow_joint: 1.5708, wrist_1_joint: -1.5708, wrist_2_joint: -1.5708 },
  joints: {
    shoulder_pan_joint: { label: 'Base rotation', help: 'Turns the whole arm around the vertical axis.' },
    shoulder_lift_joint: { label: 'Shoulder', help: 'Lifts the upper arm up and down.' },
    elbow_joint: { label: 'Elbow', help: 'Bends the elbow.' },
    wrist_1_joint: { label: 'Wrist 1', help: 'Tips the wrist up and down.' },
    wrist_2_joint: { label: 'Wrist 2', help: 'Swings the wrist left and right.' },
    wrist_3_joint: { label: 'Wrist 3', help: 'Spins the tool flange around its long axis.' },
  },
  linkLabels: {
    mount: 'base', base: 'base', shoulder_link: 'shoulder', upper_arm_link: 'upper arm', forearm_link: 'forearm',
    wrist_1_link: 'wrist', wrist_2_link: 'wrist', wrist_3_link: 'flange',
  },
  collision: { voxel: 0.005 },
  presets: [
    { id: 'tall', label: 'Stand tall', values: { shoulder_lift_joint: -1.5708, elbow_joint: 0, wrist_1_joint: -1.5708 } },
    { id: 'reach', label: 'Reach out', values: { shoulder_lift_joint: -0.6, elbow_joint: 0.6, wrist_1_joint: -1.5708 } },
    { id: 'pick', label: 'Point down', values: { shoulder_lift_joint: -1.0, elbow_joint: 2.0, wrist_1_joint: -2.57 } },
    { id: 'side', label: 'Turn around', values: { shoulder_pan_joint: 0.4, shoulder_lift_joint: -1.9, elbow_joint: 1.9, wrist_3_joint: 1 } },
  ],
};
