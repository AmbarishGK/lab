// Solo12 by the Open Dynamic Robot Initiative: joint text, start pose, presets and motion. Values are radians.
// The body is held in the air (a fixed base), so moving a leg does not move the body.
import { repeat } from '../../assets/js/motion.js';

const LEGS = [['FL', 'Front left leg', 'front left'], ['FR', 'Front right leg', 'front right'], ['HL', 'Rear left leg', 'rear left'], ['HR', 'Rear right leg', 'rear right']];
const leg = (id, side, hip, knee) => ({ [`${id}_HAA`]: side, [`${id}_HFE`]: hip, [`${id}_KFE`]: knee });
// Knees of the front and rear legs point toward each other, the stance in the makers' own code.
const stand = { ...leg('FL', 0, 0.8, -1.6), ...leg('FR', 0, 0.8, -1.6), ...leg('HL', 0, -0.8, 1.6), ...leg('HR', 0, -0.8, 1.6) };
const stepA = { ...stand, ...leg('FL', 0, 1.1, -2.2), ...leg('HR', 0, -1.1, 2.2) };
const stepB = { ...stand, ...leg('FR', 0, 1.1, -2.2), ...leg('HL', 0, -1.1, 2.2) };

export default {
  urdf: '../../assets/robots/solo12/solo12.urdf',
  meshColors: true,
  viewDir: [0.9, 0.5, 1],
  home: stand,
  joints: Object.assign({}, ...LEGS.map(([id, name]) => ({
    [`${id}_HAA`]: { group: name, label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    [`${id}_HFE`]: { group: name, label: 'Hip (forward/back)', help: 'Swings the thigh forward and back.' },
    [`${id}_KFE`]: { group: name, label: 'Knee', help: 'Bends the knee, to both sides.' },
  }))),
  linkLabels: Object.assign({ base_link: 'body' }, ...LEGS.map(([id, , name]) => ({
    [`${id}_SHOULDER`]: `${name} hip`, [`${id}_UPPER_LEG`]: `${name} thigh`, [`${id}_LOWER_LEG`]: `${name} lower leg`, [`${id}_FOOT`]: `${name} foot`,
  }))),
  collision: { voxel: 0.004, floor: 'start', floorMargin: 0.02 },
  floorName: 'floor',
  presets: [
    { id: 'step', label: 'Trot step', values: stepA },
    { id: 'wide', label: 'Wide stance', values: { ...leg('FL', 0.35, 0.8, -1.6), ...leg('FR', -0.35, 0.8, -1.6), ...leg('HL', 0.35, -0.8, 1.6), ...leg('HR', -0.35, -0.8, 1.6) } },
    { id: 'fold', label: 'Fold legs', values: { ...leg('FL', 0, 1.3, -2.6), ...leg('FR', 0, 1.3, -2.6), ...leg('HL', 0, -1.3, 2.6), ...leg('HR', 0, -1.3, 2.6) } },
    { id: 'wave', label: 'Raise a paw', values: { ...stand, ...leg('FL', 0.15, -0.9, -0.9) } },
  ],
  // Play motion: trot on the spot, fold the legs, then raise a paw and wave it.
  motion: [
    ...repeat([stepA, stepB], 4, 320, 0), 'home', 'fold', 'home',
    'wave', ...repeat([{ ...stand, ...leg('FL', 0.15, -0.9, -1.4) }, { ...stand, ...leg('FL', 0.15, -0.9, -0.6) }], 2), 'wave', 'home',
  ],
};
