// Inspire RH56DFQ (right hand): joint text and presets.
// Values are radians. The palm is held still and turned so the fingers point up.
export default {
  urdf: '../../assets/robots/inspire_hand/inspire_hand.urdf',
  meshColors: true,
  viewDir: [0.35, 0.25, 1],
  joints: {
    R_index_proximal_joint: { group: 'Index finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    R_middle_proximal_joint: { group: 'Middle finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    R_ring_proximal_joint: { group: 'Ring finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    R_pinky_proximal_joint: { group: 'Little finger', label: 'Finger bend', help: 'Bends the whole finger. The tip joint follows by itself, through a linkage.' },
    R_thumb_proximal_yaw_joint: { group: 'Thumb', label: 'Thumb swing', help: 'Swings the thumb across the palm, toward the fingers.' },
    R_thumb_proximal_pitch_joint: { group: 'Thumb', label: 'Thumb bend', help: 'Bends the thumb. The other two thumb joints follow by themselves.' },
  },
  linkLabels: {
    R_hand_base_link: 'palm',
    R_index_intermediate: 'index finger tip',
    R_index_proximal: 'index finger base',
    R_middle_intermediate: 'middle finger tip',
    R_middle_proximal: 'middle finger base',
    R_pinky_intermediate: 'little finger tip',
    R_pinky_proximal: 'little finger base',
    R_ring_intermediate: 'ring finger tip',
    R_ring_proximal: 'ring finger base',
    R_thumb_distal: 'thumb tip',
    R_thumb_intermediate: 'thumb middle section',
    R_thumb_proximal: 'thumb base',
    R_thumb_proximal_base: 'thumb base',
  },
  // These parts already touch in the start pose, so they are not checked against each other.
  collision: {
    voxel: 0.002,
    floor: false,
    ignore: [
      ['R_hand_base_link', 'R_thumb_proximal'],
    ],
  },
  presets: [
    { id: 'fist', label: 'Fist', values: { R_thumb_proximal_yaw_joint: 0.491, R_thumb_proximal_pitch_joint: 0.205, R_index_proximal_joint: 1.5, R_middle_proximal_joint: 1.5, R_ring_proximal_joint: 1.5, R_pinky_proximal_joint: 1.5 } },
    { id: 'point', label: 'Point', values: { R_thumb_proximal_yaw_joint: 1.048, R_thumb_proximal_pitch_joint: 0.436, R_middle_proximal_joint: 1.5, R_ring_proximal_joint: 1.5, R_pinky_proximal_joint: 1.5 } },
    { id: 'pinch', label: 'Pinch', values: { R_thumb_proximal_yaw_joint: 0.5, R_thumb_proximal_pitch_joint: 0.4, R_index_proximal_joint: 0.93 } },
    { id: 'rock', label: 'Rock on', values: { R_thumb_proximal_yaw_joint: 1.048, R_thumb_proximal_pitch_joint: 0.436, R_middle_proximal_joint: 1.5, R_ring_proximal_joint: 1.5 } },
  ],
};
