// KUKA LBR iiwa 14: joint text, start pose and preset poses. Values are radians.
export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link7' },
  // Drag the hand (assets/js/drag-hand.js): the middle of the flange, because this model has no gripper.
  hands: [{ link: 'link7', at: [0, 0, 0.045] }],
  urdf: '../../assets/robots/iiwa14/iiwa14.urdf',
  meshColors: true,
  viewDir: [0.9, 0.45, 1],
  // The "home" pose from the MuJoCo Menagerie model.
  home: { joint2: 0.7854, joint4: -1.5708 },
  joints: {
    joint1: { label: 'Base rotation', help: 'Turns the whole arm around the vertical axis.' },
    joint2: { label: 'Shoulder', help: 'Tilts the arm forward and back.' },
    joint3: { label: 'Upper arm twist', help: 'Spins the upper arm around its own length.' },
    joint4: { label: 'Elbow', help: 'Bends the elbow.' },
    joint5: { label: 'Forearm twist', help: 'Spins the forearm around its own length.' },
    joint6: { label: 'Wrist', help: 'Bends the wrist.' },
    joint7: { label: 'Flange twist', help: 'Spins the tool flange around its long axis.' },
  },
  linkLabels: {
    base: 'base', link1: 'shoulder', link2: 'shoulder', link3: 'upper arm', link4: 'elbow',
    link5: 'forearm', link6: 'wrist', link7: 'flange',
  },
  collision: { voxel: 0.004 },
  presets: [
    { id: 'tall', label: 'Stand tall', values: { joint2: 0, joint4: 0 } },
    { id: 'reach', label: 'Reach forward', values: { joint2: 1.1, joint4: -0.6, joint6: 1.0 } },
    { id: 'pick', label: 'Point down', values: { joint2: 0.75, joint4: -1.5, joint6: 0.9 } },
    { id: 'side', label: 'Turn to the side', values: { joint1: 1.3, joint2: 0.6, joint4: -1.4, joint6: 0.9, joint7: 1 } },
  ],
};
