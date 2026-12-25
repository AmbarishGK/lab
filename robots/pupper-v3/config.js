// Pupper v3 by Hands-On Robotics (Stanford): joint text, presets and motion. Values are radians.
// The body is held in the air (a fixed base), so moving a leg does not move the body.
// In the maker's file joint 1 of a leg swings it forward, 2 lifts it to the side and 3 is the knee. The left legs turn the
// other way from the right ones, so `legs` below takes the right leg's numbers and flips them for the left.
import { repeat } from '../../assets/js/motion.js';

const LEGS = [['front_l', 'Front left leg', 'front left'], ['front_r', 'Front right leg', 'front right'], ['back_l', 'Rear left leg', 'rear left'], ['back_r', 'Rear right leg', 'rear right']];
/** legs({ front_l: [forward, side, knee], ... }): positive goes forward, out to the side, and bends the knee more. */
const legs = (values) => Object.fromEntries(Object.entries(values).flatMap(([id, v]) => v.map((x, i) => [`leg_${id}_${i + 1}`, id.endsWith('_r') ? x : -x])));
const all = (v) => legs(Object.fromEntries(LEGS.map(([id]) => [id, v])));

// Trot: two diagonal legs lift, then the other two.
const up = [0.15, 0, 0.6];
const stepA = legs({ front_l: up, back_r: up });
const stepB = legs({ front_r: up, back_l: up });
const paw = legs({ front_r: [1.6, 0, 0.2] });

export default {
  urdf: '../../assets/robots/pupper_v3/pupper_v3.urdf',
  meshColors: true,
  viewDir: [0.9, 0.5, 1],
  joints: Object.assign({}, ...LEGS.map(([id, name]) => ({
    [`leg_${id}_1`]: { group: name, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    [`leg_${id}_2`]: { group: name, label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    [`leg_${id}_3`]: { group: name, label: 'Knee', help: 'Bends the knee.' },
  }))),
  linkLabels: Object.assign({ base_link: 'body' }, ...LEGS.map(([id, , name]) => ({ [`leg_${id}_1`]: `${name} hip`, [`leg_${id}_2`]: `${name} thigh`, [`leg_${id}_3`]: `${name} lower leg` }))),
  collision: { voxel: 0.003, floor: 'start', floorMargin: 0.02, ignore: LEGS.map(([id]) => ['base_link', `leg_${id}_2`]) },
  floorName: 'floor',
  presets: [
    { id: 'step', label: 'Trot step', values: stepA },
    { id: 'wave', label: 'Raise a paw', values: paw },
    { id: 'wide', label: 'Wide stance', values: all([0, 0.5, 0]) },
    { id: 'fold', label: 'Fold legs', values: all([-0.3, 0, 0.7]) },
  ],
  // Play motion: trot on the spot, raise a paw and wave it, then stand wide.
  motion: [
    ...repeat([stepA, stepB], 4, 320, 0), 'home',
    'wave', ...repeat([{ ...paw, leg_front_r_3: 0.4 }, { ...paw, leg_front_r_3: -0.5 }], 2), 'wave', 'home',
    'wide', 'home',
  ],
};
