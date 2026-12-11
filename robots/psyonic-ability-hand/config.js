// PSYONIC Ability Hand (right hand): joint text and presets.
// Values are radians. The palm is held still and turned so the fingers point up.
export default {
  urdf: '../../assets/robots/psyonic_hand/psyonic_hand.urdf',
  meshColors: true,
  viewDir: [0.35, 0.25, 1],
  joints: {
    index_q1: { group: 'Index finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    middle_q1: { group: 'Middle finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    ring_q1: { group: 'Ring finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    pinky_q1: { group: 'Little finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    thumb_q1: { group: 'Thumb', label: 'Thumb swing', help: 'Swings the thumb across the palm, toward the fingers.' },
    thumb_q2: { group: 'Thumb', label: 'Thumb bend', help: 'Bends the thumb.' },
  },
  linkLabels: {
    base: 'palm',
    index_L1: 'index finger base',
    index_L2: 'index finger tip',
    middle_L1: 'middle finger base',
    middle_L2: 'middle finger tip',
    pinky_L1: 'little finger base',
    pinky_L2: 'little finger tip',
    ring_L1: 'ring finger base',
    ring_L2: 'ring finger tip',
    thumb_L1: 'thumb base',
    thumb_L2: 'thumb tip',
  },
  // Fingers have no side joint, so each one bends in its own flat plane, next to its neighbour.
  // Side by side they come closer than the 2 mm check grid, so neighbouring fingers are not checked against each other.
  collision: {
    voxel: 0.002,
    floor: false,
    ignore: [
      ['index_L1', 'middle_L1'],
      ['index_L1', 'middle_L2'],
      ['index_L2', 'middle_L1'],
      ['index_L2', 'middle_L2'],
      ['middle_L1', 'ring_L1'],
      ['middle_L1', 'ring_L2'],
      ['middle_L2', 'ring_L1'],
      ['middle_L2', 'ring_L2'],
      ['ring_L1', 'pinky_L1'],
      ['ring_L1', 'pinky_L2'],
      ['ring_L2', 'pinky_L1'],
      ['ring_L2', 'pinky_L2'],
    ],
  },
  presets: [
    { id: 'fist', label: 'Fist', values: { index_q1: 1.5, middle_q1: 1.5, ring_q1: 1.5, pinky_q1: 1.5, thumb_q1: -0.936, thumb_q2: 0.585 } },
    { id: 'point', label: 'Point', values: { middle_q1: 1.5, ring_q1: 1.5, pinky_q1: 1.5, thumb_q1: -1.318, thumb_q2: 0.824 } },
    { id: 'pinch', label: 'Pinch', values: { index_q1: 1.44, thumb_q1: -0.746, thumb_q2: 0.994 } },
    { id: 'rock', label: 'Rock on', values: { middle_q1: 1.5, ring_q1: 1.5, thumb_q1: -1.318, thumb_q2: 0.824 } },
  ],
};
