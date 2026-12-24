// RUKA (right hand) by New York University: joint text and presets. Values are radians.
// 11 motors in the forearm pull cables, one for each slider here. One cable bends both outer joints of a finger. How it
// shares its pull changes with what the finger touches; here the tip bends by the same angle as the middle joint.
// (In the maker's file the middle joint is called DIP and the tip joint PIP.)
const FINGERS = [['Index', 'Index finger'], ['Middle', 'Middle finger'], ['Ring', 'Ring finger'], ['Pinky', 'Little finger']];
const curl = (ids, knuckle, middle) => Object.fromEntries(ids.flatMap((id) => [[`${id}_MCP_Joint`, knuckle], [`${id}_DIP_Joint`, middle]]));
// A closed finger. The fingers lean toward each other, so each one bends a little differently, or their tips would touch.
const closed = { Index: [1.45, 1.5], Middle: [1.25, 1.6], Ring: [1.45, 1.05], Pinky: [1.4, 1.55] };
const close = (...ids) => Object.assign({}, ...ids.map((id) => curl([id], ...closed[id])));

export default {
  urdf: '../../assets/robots/ruka/ruka.urdf',
  meshColors: true,
  viewDir: [0.35, 0.25, 1],
  dofText: '15 joints, 11 motors',
  joints: {
    ...Object.assign({}, ...FINGERS.map(([id, name]) => ({
      [`${id}_MCP_Joint`]: { group: name, label: 'Knuckle', help: 'Bends the finger at the big knuckle.' },
      [`${id}_DIP_Joint`]: { group: name, label: 'Middle and tip', help: 'Bends the two outer joints of the finger together.' },
    }))),
    Thumb_CMC_Joint: { group: 'Thumb', label: 'Thumb swing', help: 'Swings the thumb from the side to the front of the palm.' },
    Thumb_MCP_Joint: { group: 'Thumb', label: 'Thumb knuckle', help: 'Bends the thumb at its knuckle.' },
    Thumb_IP_Joint: { group: 'Thumb', label: 'Thumb tip', help: 'Bends the thumb tip.' },
  },
  linkLabels: Object.assign({ world_frame: 'palm', Thumb_MCP_Link: 'thumb base', Thumb_DIP_Link: 'thumb middle section', Thumb_PIP_Link: 'thumb tip' },
    ...FINGERS.map(([id, name]) => ({ [`${id}_MCP_Link`]: `${name.toLowerCase()} base`, [`${id}_DIP_Link`]: `${name.toLowerCase()} middle section`, [`${id}_PIP_Link`]: `${name.toLowerCase()} tip` }))),
  collision: { voxel: 0.002, floor: false },
  presets: [
    { id: 'fist', label: 'Fist', values: { ...close('Index', 'Middle', 'Ring', 'Pinky'), Thumb_CMC_Joint: -1.6, Thumb_MCP_Joint: 0.3 } },
    { id: 'point', label: 'Point', values: { ...close('Middle', 'Ring', 'Pinky'), Thumb_CMC_Joint: -1.6, Thumb_MCP_Joint: 0.3 } },
    { id: 'pinch', label: 'Pinch', values: { ...curl(['Index'], 1.4, 0.41), Thumb_CMC_Joint: -1.48, Thumb_MCP_Joint: 0.63, Thumb_IP_Joint: 0.39 } },
    { id: 'thumb', label: 'Thumb out', values: close('Index', 'Middle', 'Ring', 'Pinky') },
  ],
};
