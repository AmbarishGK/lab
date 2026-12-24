// Amazing Hand (right hand) by Pollen Robotics: joint text and presets. Values are radians.
// Two small motors push each finger with two rods: together they bend it, and one against the other swings it sideways.
// A slider here is that bend or that swing. The parts after the first one follow by themselves.
const finger = (id, name) => ({
  [`${id}_bend`]: { group: name, label: 'Bend', help: 'Curls the finger. The tip follows by itself.' },
  [`${id}_side`]: { group: name, label: 'Sideways', help: 'Swings the finger to the side.' },
});
const labels = (id, name) => ({ [`${id}_base`]: `${name} base`, [`${id}_lower`]: `${name} lower part`, [`${id}_tip`]: `${name} tip`, [`${id}_bar`]: `${name} link` });
const FINGERS = [['index', 'Index finger', 'index finger'], ['middle', 'Middle finger', 'middle finger'], ['ring', 'Ring finger', 'ring finger'], ['thumb', 'Thumb', 'thumb']];
const all = (bend) => Object.fromEntries(FINGERS.map(([id]) => [`${id}_bend`, bend]));

export default {
  urdf: '../../assets/robots/amazing_hand/amazing_hand.urdf',
  meshColors: true,
  viewDir: [0.35, 0.25, 1],
  dofText: '8 DOF',
  joints: Object.assign({}, ...FINGERS.map(([id, name]) => finger(id, name))),
  linkLabels: Object.assign({ palm: 'palm' }, ...FINGERS.map(([id, , name]) => labels(id, name))),
  // The link of each finger runs inside its lower part and its tip, so those are not checked against each other.
  collision: {
    voxel: 0.002, floor: false,
    ignore: FINGERS.flatMap(([id]) => [[`${id}_bar`, `${id}_lower`], [`${id}_bar`, `${id}_tip`], [`${id}_base`, `${id}_tip`], ['palm', `${id}_lower`], ['palm', `${id}_bar`]]),
  },
  presets: [
    { id: 'open', label: 'Open', values: all(-0.95) },
    { id: 'fist', label: 'Fist', values: { index_bend: 0.7, middle_bend: 0.7, ring_bend: 0.7, thumb_bend: 0 } },
    { id: 'point', label: 'Point', values: { index_bend: -0.95, middle_bend: 0.7, ring_bend: 0.7, thumb_bend: 0 } },
    { id: 'pinch', label: 'Pinch', values: { index_bend: 0.48, index_side: 0.35, thumb_bend: 0.18, thumb_side: 0.18 } },
    { id: 'spread', label: 'Spread', values: { ...all(-0.95), index_side: 0.3, ring_side: -0.3 } },
  ],
};
