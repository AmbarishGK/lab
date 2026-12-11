// Unitree Dex3-1 (right hand): joint text and presets.
// Values are radians. The palm is held still and turned so the fingers point up.
export default {
  urdf: '../../assets/robots/unitree_dex3/unitree_dex3.urdf',
  meshColors: true,
  viewDir: [0.9, 0.35, 1],
  joints: {
    right_hand_thumb_0_joint: { group: 'Thumb', label: 'Thumb turn', help: 'Turns the whole thumb around the palm.' },
    right_hand_thumb_1_joint: { group: 'Thumb', label: 'Thumb base', help: 'Bends the thumb at its base, toward the fingers.' },
    right_hand_thumb_2_joint: { group: 'Thumb', label: 'Thumb tip', help: 'Bends the thumb tip.' },
    right_hand_middle_0_joint: { group: 'Middle finger', label: 'Knuckle bend', help: 'Bends the finger at the knuckle.' },
    right_hand_middle_1_joint: { group: 'Middle finger', label: 'Tip joint', help: 'Bends the fingertip.' },
    right_hand_index_0_joint: { group: 'Index finger', label: 'Knuckle bend', help: 'Bends the finger at the knuckle.' },
    right_hand_index_1_joint: { group: 'Index finger', label: 'Tip joint', help: 'Bends the fingertip.' },
  },
  linkLabels: {
    right_hand_index_0_link: 'index finger base',
    right_hand_index_1_link: 'index finger tip',
    right_hand_middle_0_link: 'middle finger base',
    right_hand_middle_1_link: 'middle finger tip',
    right_hand_palm_link: 'palm',
    right_hand_thumb_0_link: 'thumb base',
    right_hand_thumb_1_link: 'thumb middle section',
    right_hand_thumb_2_link: 'thumb tip',
  },
  // These parts already touch in the start pose, so they are not checked against each other.
  collision: {
    voxel: 0.002,
    floor: false,
    ignore: [
      ['right_hand_palm_link', 'right_hand_thumb_1_link'],
    ],
  },
  presets: [
    { id: 'fist', label: 'Fist', values: { right_hand_thumb_1_joint: -0.9, right_hand_thumb_2_joint: -1.5, right_hand_middle_0_joint: 1.3, right_hand_middle_1_joint: 1.5, right_hand_index_0_joint: 1.3, right_hand_index_1_joint: 1.5 } },
    { id: 'pinch', label: 'Pinch', values: { right_hand_thumb_1_joint: -1.047, right_hand_middle_0_joint: 1.125, right_hand_middle_1_joint: 1.275, right_hand_index_0_joint: 1.125, right_hand_index_1_joint: 1.275 } },
  ],
};
