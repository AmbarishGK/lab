// Trossen Robotics WidowX 250 S: joint text, start pose and preset poses. Values are radians (meters for the gripper).
export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'gripper_link' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'gripper_link', at: [0.1, 0, 0] }],
  urdf: '../../assets/robots/wx250s/wx250s.urdf',
  meshColors: true,
  dofText: '6 DOF + gripper',
  viewDir: [0.9, 0.45, 1],
  // The "home" pose from the MuJoCo Menagerie model, with the gripper half open.
  home: { shoulder: -0.96, elbow: 1.16, wrist_angle: -0.3, left_finger: 0.026 },
  joints: {
    waist: { label: 'Waist', help: 'Turns the whole arm around the vertical axis.' },
    shoulder: { label: 'Shoulder', help: 'Tilts the upper arm forward and back.' },
    elbow: { label: 'Elbow', help: 'Bends the elbow.' },
    forearm_roll: { label: 'Forearm twist', help: 'Spins the forearm around its own length.' },
    wrist_angle: { label: 'Wrist', help: 'Tips the gripper up and down.' },
    wrist_rotate: { label: 'Wrist twist', help: 'Spins the gripper around its long axis.' },
    left_finger: { label: 'Gripper', help: 'Slides both fingers open and closed.' },
  },
  linkLabels: {
    base_link: 'base', shoulder_link: 'shoulder', upper_arm_link: 'upper arm', upper_forearm_link: 'forearm',
    lower_forearm_link: 'forearm', wrist_link: 'wrist', gripper_link: 'gripper',
    left_finger_link: 'left finger', right_finger_link: 'right finger',
  },
  collision: { voxel: 0.004, ignore: [['left_finger_link', 'right_finger_link']] },
  presets: [
    { id: 'reach', label: 'Reach forward', values: { shoulder: 0.2, elbow: -0.2, wrist_angle: 0, left_finger: 0.037 } },
    { id: 'pick', label: 'Pick from table', values: { shoulder: 0.35, elbow: 0.3, wrist_angle: 1.1, left_finger: 0.037 } },
    { id: 'tall', label: 'Stand tall', values: { shoulder: 0, elbow: -1.5, wrist_angle: 0, left_finger: 0.015 } },
    { id: 'side', label: 'Turn and grip', values: { waist: 1.2, shoulder: -0.3, elbow: 0.5, wrist_angle: 0.4, wrist_rotate: 1, left_finger: 0.015 } },
  ],
};
