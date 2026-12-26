// AgileX PiPER: joint text, start pose and preset poses. Values are radians (meters for the gripper).
export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link6' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'link6', at: [0, 0, 0.13] }],
  urdf: '../../assets/robots/piper/piper.urdf',
  meshColors: true,
  dofText: '6 DOF + gripper',
  viewDir: [0.9, 0.45, 1],
  // The "home" pose from the MuJoCo Menagerie model, with the gripper half open.
  home: { joint2: 1.57, joint3: -1.3485, joint7: 0.02 },
  joints: {
    joint1: { label: 'Base rotation', help: 'Turns the whole arm around the vertical axis.' },
    joint2: { label: 'Shoulder', help: 'Tilts the upper arm forward and back.' },
    joint3: { label: 'Elbow', help: 'Bends the elbow.' },
    joint4: { label: 'Forearm twist', help: 'Spins the forearm around its own length.' },
    joint5: { label: 'Wrist', help: 'Tips the gripper up and down.' },
    joint6: { label: 'Wrist twist', help: 'Spins the gripper around its long axis.' },
    joint7: { label: 'Gripper', help: 'Slides both fingers open and closed.' },
  },
  linkLabels: {
    base_link: 'base', link1: 'shoulder', link2: 'upper arm', link3: 'forearm', link4: 'forearm',
    link5: 'wrist', link6: 'gripper', link7: 'left finger', link8: 'right finger',
  },
  collision: { voxel: 0.004, ignore: [['link7', 'link8']] },
  presets: [
    { id: 'reach', label: 'Reach forward', values: { joint2: 2.1, joint3: -2.2, joint5: 0.5, joint7: 0.035 } },
    { id: 'pick', label: 'Pick from table', values: { joint2: 1.6, joint3: -0.9, joint5: 1.2, joint7: 0.035 } },
    { id: 'tall', label: 'Stand tall', values: { joint2: 1.57, joint3: -2.69, joint7: 0 } },
    { id: 'side', label: 'Turn and grip', values: { joint1: 1.2, joint2: 1.2, joint3: -1.3, joint5: 0.5, joint6: 1, joint7: 0 } },
    // All joints at 0 is how the PiPER folds itself up to rest.
    { id: 'rest', label: 'Fold to rest', values: { joint2: 0, joint3: 0, joint7: 0 } },
  ],
};
