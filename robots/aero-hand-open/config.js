// Aero Hand Open (right hand) by Chestnut Robotics (formerly TetherIA): joint text and presets. Values are radians.
// The real hand has 7 motors that pull cables for 16 joints. Here you can bend each knuckle and each middle joint on its
// own; the tip joints copy the middle joints, as they do in the maker's model.
const FINGERS = [['index', 'Index finger', 'index finger'], ['middle', 'Middle finger', 'middle finger'], ['ring', 'Ring finger', 'ring finger'], ['pinky', 'Little finger', 'little finger']];
const curl = (ids, knuckle, middle) => Object.fromEntries(ids.flatMap((id) => [[`right_${id}_mcp_flex`, knuckle], [`right_${id}_pip`, middle]]));

export default {
  urdf: '../../assets/robots/aero_hand/aero_hand.urdf',
  meshColors: true,
  viewDir: [0.35, 0.25, 1],
  dofText: '16 joints, 7 motors',
  joints: {
    ...Object.assign({}, ...FINGERS.map(([id, name]) => ({
      [`right_${id}_mcp_flex`]: { group: name, label: 'Knuckle', help: 'Bends the finger at the big knuckle.' },
      [`right_${id}_pip`]: { group: name, label: 'Middle joint', help: 'Bends the middle joint. The tip joint bends by the same angle.' },
    }))),
    right_thumb_cmc_abd: { group: 'Thumb', label: 'Thumb swing', help: 'Swings the thumb in front of the palm.' },
    right_thumb_cmc_flex: { group: 'Thumb', label: 'Thumb base', help: 'Bends the thumb at its base, toward the fingers.' },
    right_thumb_mcp: { group: 'Thumb', label: 'Thumb bend', help: 'Bends the thumb. The tip joint bends by the same angle.' },
  },
  linkLabels: Object.assign({
    tetheria_mount: 'palm', right_t_link: 'thumb base', right_thumb_mcp_link: 'thumb lower part',
    right_thumb_proximal_link: 'thumb middle section', right_thumb_distal_link: 'thumb tip',
  }, ...FINGERS.map(([id, , name]) => ({ [`right_${id}_proximal_link`]: `${name} base`, [`right_${id}_middle_link`]: `${name} middle section`, [`right_${id}_distal_link`]: `${name} tip` }))),
  collision: { voxel: 0.002, floor: false, ignore: [['tetheria_mount', 'right_thumb_mcp_link']] },
  presets: [
    { id: 'fist', label: 'Fist', values: { ...curl(['index', 'middle', 'ring', 'pinky'], 1.35, 1.3), right_thumb_cmc_abd: 1.2, right_thumb_cmc_flex: 0.2, right_thumb_mcp: 0.3 } },
    { id: 'point', label: 'Point', values: { ...curl(['middle', 'ring', 'pinky'], 1.35, 1.3), right_thumb_cmc_abd: 1.2, right_thumb_cmc_flex: 0.2, right_thumb_mcp: 0.3 } },
    { id: 'pinch', label: 'Pinch', values: { ...curl(['index'], 1.19, 0.96), right_thumb_cmc_abd: 1, right_thumb_mcp: 1.08 } },
    { id: 'thumb', label: 'Thumb out', values: curl(['index', 'middle', 'ring', 'pinky'], 1.35, 1.3) },
  ],
};
