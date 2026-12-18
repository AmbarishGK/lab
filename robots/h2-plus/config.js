// Unitree H2 Plus (75 joints, the model in unitreerobotics/unitree_ros): the H2 body from ../h2/config.js
// plus a Sharpa Wave hand on each arm (22 joints per hand). Values are radians.
import { joints as bodyJoints, linkLabels as bodyLabels, ignore as bodyIgnore, armsDown, presets as bodyPresets, waveHello } from '../h2/config.js';

const fingers = ['index', 'middle', 'ring', 'pinky'];
const handJoints = {};
const handLabels = {};
for (const s of ['left', 'right']) {
  const group = s === 'left' ? 'Left hand' : 'Right hand';
  Object.assign(handJoints, {
    [`${s}_thumb_CMC_FE`]: { group, label: 'Thumb base (across)', help: 'Swings the thumb across the palm.' },
    [`${s}_thumb_CMC_AA`]: { group, label: 'Thumb base (out)', help: 'Moves the thumb away from the palm.' },
    [`${s}_thumb_MCP_FE`]: { group, label: 'Thumb middle', help: 'Bends the middle of the thumb.' },
    [`${s}_thumb_MCP_AA`]: { group, label: 'Thumb middle (side)', help: 'Tilts the end of the thumb to the side.' },
    [`${s}_thumb_IP`]: { group, label: 'Thumb tip', help: 'Bends the tip of the thumb.' },
    [`${s}_pinky_CMC`]: { group, label: 'Pinky palm fold', help: 'Folds the side of the palm in, to cup the hand.' },
  });
  for (const f of fingers) {
    const F = f[0].toUpperCase() + f.slice(1);
    Object.assign(handJoints, {
      [`${s}_${f}_MCP_FE`]: { group, label: `${F} base`, help: `Bends the ${f} finger where it meets the palm.` },
      [`${s}_${f}_MCP_AA`]: { group, label: `${F} spread`, help: `Moves the ${f} finger to the side.` },
      [`${s}_${f}_PIP`]: { group, label: f === 'middle' ? 'Middle finger, middle joint' : `${F} middle`, help: `Bends the middle of the ${f} finger.` },
      [`${s}_${f}_DIP`]: { group, label: `${F} tip`, help: `Bends the tip of the ${f} finger.` },
    });
  }
  handLabels[`${s}_hand_C_MC`] = `${s} palm`;
  handLabels[`${s}_pinky_MC`] = `${s} palm`;
  for (const f of ['thumb', ...fingers]) {
    for (const part of ['CMC_VL', 'MC', 'MCP_VL', 'PP', 'MP', 'DP', 'elastomer', 'fingertip']) {
      const link = `${s}_${f}_${part}`;
      if (handLabels[link]) continue;
      handLabels[link] = ['DP', 'elastomer', 'fingertip'].includes(part) ? `${s} ${f} tip` : `${s} ${f}`;
    }
  }
}

// A closed hand, a pointing hand and an open hand, for one side.
const fist = (s) => ({
  [`${s}_thumb_CMC_FE`]: 1.2, [`${s}_thumb_CMC_AA`]: -0.34, [`${s}_thumb_MCP_FE`]: 1, [`${s}_thumb_MCP_AA`]: 0.34, [`${s}_thumb_IP`]: 0.4,
  ...Object.fromEntries(fingers.flatMap((f) => [[`${s}_${f}_MCP_FE`, 1.4], [`${s}_${f}_PIP`, 1.6], [`${s}_${f}_DIP`, 1.2]])),
});
const point = (s) => ({ ...fist(s), [`${s}_index_MCP_FE`]: 0, [`${s}_index_PIP`]: 0, [`${s}_index_DIP`]: 0 });
const spread = (s) => ({ [`${s}_index_MCP_AA`]: -0.3, [`${s}_ring_MCP_AA`]: 0.3, [`${s}_pinky_MCP_AA`]: 0.34, [`${s}_thumb_CMC_AA`]: 0.3 });

// In each hand the palm wraps around the base of each finger, and the thumb parts sit right next to each other.
const ignore = [...bodyIgnore];
for (const s of ['left', 'right']) {
  for (const l of ['thumb_MC', 'index_PP', 'middle_PP', 'ring_PP', 'pinky_PP']) ignore.push([`${s}_hand_C_MC`, `${s}_${l}`]);
  ignore.push([`${s}_thumb_MC`, `${s}_thumb_PP`], [`${s}_pinky_MC`, `${s}_pinky_PP`]);
}

const presets = [
  ...bodyPresets.filter((p) => p.id !== 'look').map((p) => (p.id === 'wave' ? { ...p, values: { ...p.values, ...spread('right') } } : p)),
  { id: 'fists', label: 'Make fists', values: { ...armsDown, left_elbow_joint: 0.3, right_elbow_joint: 0.3, ...fist('left'), ...fist('right') } },
  { id: 'point', label: 'Point', values: { ...armsDown, right_shoulder_pitch_joint: -1.5, right_elbow_joint: 1.45, ...point('right'), head_yaw_joint: -0.2 } },
];

export default {
  urdf: '../../assets/robots/h2_plus/h2_plus.urdf',
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  // Arms down, hands open. At all zeros (the pose in the Unitree model) the forearms point forward.
  home: armsDown,
  joints: { ...bodyJoints, ...handJoints },
  linkLabels: { ...bodyLabels, ...handLabels },
  collision: { voxel: 0.0025, floor: 'start', floorMargin: 0.03, ignore },
  floorName: 'floor',
  presets,
  // Play motion: wave hello with an open hand, then the other poses.
  motion: [...waveHello(presets[0].values), 'home', 'fists', 'home', 'point', 'home', 'tpose', 'home', 'reach', 'home', 'kick', 'home'],
};
