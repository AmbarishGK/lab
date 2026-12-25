// ORCA hand, version 1 (right hand), by the Soft Robotics Lab at ETH Zurich: joint text and presets. Values are radians.
const FINGERS = [['index', 'Index finger'], ['middle', 'Middle finger'], ['ring', 'Ring finger'], ['pinky', 'Little finger']];
const curl = (ids, knuckle, middle) => Object.fromEntries(ids.flatMap((id) => [[`right_${id}_mcp`, knuckle], [`right_${id}_pip`, middle]]));

export default {
  urdf: '../../assets/robots/orca_hand/orca_hand.urdf',
  meshColors: true,
  viewDir: [0.35, 0.25, 1],
  joints: {
    right_wrist: { group: 'Wrist', label: 'Wrist', help: 'Tips the whole hand forward and back.' },
    ...Object.assign({}, ...FINGERS.map(([id, name]) => ({
      [`right_${id}_abd`]: { group: name, label: 'Sideways', help: 'Swings the finger to the side.' },
      [`right_${id}_mcp`]: { group: name, label: 'Knuckle', help: 'Bends the finger at the big knuckle.' },
      [`right_${id}_pip`]: { group: name, label: 'Middle joint', help: 'Bends the outer part of the finger.' },
    }))),
    right_thumb_mcp: { group: 'Thumb', label: 'Thumb turn', help: 'Turns the thumb in front of the palm.' },
    right_thumb_abd: { group: 'Thumb', label: 'Thumb swing', help: 'Swings the thumb away from the fingers.' },
    right_thumb_pip: { group: 'Thumb', label: 'Thumb knuckle', help: 'Bends the thumb at its knuckle.' },
    right_thumb_dip: { group: 'Thumb', label: 'Thumb tip', help: 'Bends the thumb tip.' },
  },
  linkLabels: Object.assign({
    right_tower: 'forearm', right_palm: 'palm', right_thumb_mp: 'thumb base', right_thumb_pp: 'thumb lower part', right_thumb_ip: 'thumb middle section', right_thumb_dp: 'thumb tip',
  }, ...FINGERS.map(([id, name]) => ({ [`right_${id}_mp`]: `${name.toLowerCase()} knuckle`, [`right_${id}_pp`]: `${name.toLowerCase()} base`, [`right_${id}_ip`]: `${name.toLowerCase()} tip` }))),
  // Neighbors: the maker's file puts an empty link between them, so the page cannot tell by itself.
  collision: {
    voxel: 0.002, floor: false,
    ignore: [
      ['right_tower', 'right_palm'], ['right_thumb_pp', 'right_thumb_ip'], ['right_thumb_ip', 'right_thumb_dp'],
      ...['thumb', 'index', 'middle', 'ring', 'pinky'].flatMap((id) => [['right_palm', `right_${id}_mp`], [`right_${id}_mp`, `right_${id}_pp`]]),
      ...FINGERS.map(([id]) => [`right_${id}_pp`, `right_${id}_ip`]),
    ],
  },
  presets: [
    { id: 'fist', label: 'Fist', values: { ...curl(['index', 'middle', 'ring', 'pinky'], 1.3, 1.4), right_index_abd: 0, right_thumb_mcp: 0.4 } },
    { id: 'point', label: 'Point', values: { ...curl(['middle', 'ring', 'pinky'], 1.3, 1.4), right_thumb_mcp: 0.4 } },
    { id: 'pinch', label: 'Pinch', values: { ...curl(['index'], 1.55, 0.62), right_index_abd: -0.29, right_thumb_pip: 0.59, right_thumb_dip: 1.1 } },
    { id: 'spread', label: 'Spread', values: { right_index_abd: -0.5, right_ring_abd: 0.3, right_pinky_abd: 0.6 } },
    { id: 'wrist', label: 'Bend the wrist', values: { right_wrist: 0.7 } },
  ],
};
