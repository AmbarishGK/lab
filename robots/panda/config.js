// Franka Emika Panda: joint text, start pose and preset poses. Values are radians (meters for the fingers).
export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link7' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'link7', at: [0, 0, 0.21] }],
  urdf: '../../assets/robots/panda/panda.urdf',
  meshColors: true,
  // Franka sells the Panda as a 7 DOF arm. The gripper is counted on its own.
  dofText: '7 DOF + gripper',
  viewDir: [0.9, 0.45, 1],
  // The "home" pose from the MuJoCo Menagerie model. J4 cannot reach 0, so all zeros is not a valid pose.
  home: { joint1: 0, joint2: 0, joint3: 0, joint4: -1.57079, joint5: 0, joint6: 1.57079, joint7: -0.7853, finger_joint1: 0.04 },
  joints: {
    joint1: { label: 'Base rotation', help: 'Turns the whole arm around the vertical axis.' },
    joint2: { label: 'Shoulder', help: 'Tilts the arm forward and back.' },
    joint3: { label: 'Upper arm twist', help: 'Spins the upper arm around its own length.' },
    joint4: { label: 'Elbow', help: 'Bends the elbow.' },
    joint5: { label: 'Forearm twist', help: 'Spins the forearm around its own length.' },
    joint6: { label: 'Wrist', help: 'Bends the wrist.' },
    joint7: { label: 'Flange twist', help: 'Spins the gripper around its long axis.' },
    finger_joint1: { label: 'Gripper', help: 'Slides both fingers open and closed.' },
  },
  linkLabels: {
    link0: 'base', link1: 'shoulder', link2: 'upper arm', link3: 'upper arm', link4: 'elbow',
    link5: 'forearm', link6: 'wrist', link7: 'gripper', left_finger: 'left finger', right_finger: 'right finger',
  },
  // The two fingers close onto each other by design, so that pair is not checked.
  collision: { voxel: 0.004, ignore: [['left_finger', 'right_finger']] },
  // The "Start here" guide (assets/js/guide.js), opened from the home page with ?guide=1.
  guide: [
    {
      title: 'Turn one joint',
      text: 'A robot arm is a chain of parts. A joint is the place where two parts meet and one can move. Press Show me, then try the slider J1 yourself. J1 is at the bottom, so everything above it turns too.',
      show: 'joint1=0.9; joint1=-0.9; joint1=0',
    },
    {
      title: 'Use several joints together',
      text: 'To reach for something, the arm turns several joints at once. Press Show me and watch the sliders move. The Poses buttons work the same way.',
      show: 'reach; pick',
    },
    {
      title: 'See it stop before it hits itself',
      text: 'Press Show me. The elbow (J4) bends until the gripper would hit the shoulder. The page stops it there, and the two parts flash red.',
      show: 'joint4=-3.07',
    },
  ],
  presets: [
    { id: 'reach', label: 'Reach forward', values: { joint1: 0, joint2: 0.9, joint3: 0, joint4: -1.3, joint5: 0, joint6: 2.2, joint7: 0.785, finger_joint1: 0.04 } },
    { id: 'pick', label: 'Pick ready', values: { joint1: 0, joint2: 0.55, joint3: 0, joint4: -2.2, joint5: 0, joint6: 2.75, joint7: 0.785, finger_joint1: 0.04 } },
    { id: 'tall', label: 'Stand tall', values: { joint1: 0, joint2: 0, joint3: 0, joint4: -0.07, joint5: 0, joint6: 0.07, joint7: 0.785, finger_joint1: 0 } },
    { id: 'side', label: 'Turn and grip', values: { joint1: 1.3, joint2: 0.4, joint3: 0, joint4: -1.9, joint5: 0, joint6: 2.3, joint7: 0.785, finger_joint1: 0 } },
  ],
};
