// Unitree H2 (31 joints, the model in unitreerobotics/unitree_ros): joint text, start pose and presets.
// Values are radians. The pelvis is held still in the air (a fixed base); the legs, waist, head and arms move.
// In this model the elbow is already bent at 0, so the start pose straightens the arms a little.
// The H2 Plus page uses this file too and adds the hands.
import { repeat } from '../../assets/js/motion.js';

export const joints = {};
for (const s of ['left', 'right']) {
  const leg = s === 'left' ? 'Left leg' : 'Right leg';
  Object.assign(joints, {
    [`${s}_hip_pitch_joint`]: { group: leg, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    [`${s}_hip_roll_joint`]: { group: leg, label: 'Hip (side)', help: 'Swings the leg out to the side.' },
    [`${s}_hip_yaw_joint`]: { group: leg, label: 'Hip twist', help: 'Turns the leg around its own length.' },
    [`${s}_knee_joint`]: { group: leg, label: 'Knee', help: 'Bends the knee.' },
    [`${s}_ankle_roll_joint`]: { group: leg, label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
    [`${s}_ankle_pitch_joint`]: { group: leg, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
  });
}
Object.assign(joints, {
  waist_yaw_joint: { group: 'Waist and head', label: 'Waist twist', help: 'Turns the upper body left and right.' },
  waist_roll_joint: { group: 'Waist and head', label: 'Waist (side)', help: 'Leans the upper body to the side.' },
  waist_pitch_joint: { group: 'Waist and head', label: 'Waist (forward/back)', help: 'Leans the upper body forward and back.' },
  head_pitch_joint: { group: 'Waist and head', label: 'Head (up/down)', help: 'Tips the head up and down, like a nod.' },
  head_yaw_joint: { group: 'Waist and head', label: 'Head turn', help: 'Turns the head left and right.' },
});
for (const s of ['left', 'right']) {
  const arm = s === 'left' ? 'Left arm' : 'Right arm';
  Object.assign(joints, {
    [`${s}_shoulder_pitch_joint`]: { group: arm, label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
    [`${s}_shoulder_roll_joint`]: { group: arm, label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
    [`${s}_shoulder_yaw_joint`]: { group: arm, label: 'Upper arm twist', help: 'Turns the upper arm around its own length.' },
    [`${s}_elbow_joint`]: { group: arm, label: 'Elbow', help: 'Bends the elbow. At 0° the forearm points forward. Near 86° the arm is straight; higher values bend the forearm backward, past straight.' },
    [`${s}_wrist_roll_joint`]: { group: arm, label: 'Wrist twist', help: 'Turns the hand like turning a key.' },
    [`${s}_wrist_pitch_joint`]: { group: arm, label: 'Wrist (up/down)', help: 'Bends the hand up and down.' },
    [`${s}_wrist_yaw_joint`]: { group: arm, label: 'Wrist (side)', help: 'Bends the hand left and right.' },
  });
}

export const linkLabels = {
  pelvis: 'pelvis', torso_link: 'chest', waist_yaw_link: 'waist', waist_roll_link: 'waist',
  head_pitch_link: 'neck', head_yaw_link: 'head',
};
for (const s of ['left', 'right']) {
  Object.assign(linkLabels, {
    [`${s}_hip_pitch_link`]: `${s} hip`, [`${s}_hip_roll_link`]: `${s} hip`, [`${s}_hip_yaw_link`]: `${s} thigh`,
    [`${s}_knee_link`]: `${s} shin`, [`${s}_ankle_roll_link`]: `${s} ankle`, [`${s}_ankle_pitch_link`]: `${s} foot`,
    [`${s}_shoulder_pitch_link`]: `${s} shoulder`, [`${s}_shoulder_roll_link`]: `${s} shoulder`,
    [`${s}_shoulder_yaw_link`]: `${s} upper arm`, [`${s}_elbow_link`]: `${s} forearm`,
    [`${s}_wrist_roll_link`]: `${s} wrist`, [`${s}_wrist_pitch_link`]: `${s} wrist`, [`${s}_wrist_yaw_link`]: `${s} hand`,
    [`${s}_hand_link`]: `${s} hand`,
  });
}

// Pairs that sit next to each other with only a small joint part between them, and touch in every pose.
export const ignore = [['waist_yaw_link', 'torso_link']];

// Arms down by the sides, a little away from the body.
export const armsDown = { left_shoulder_roll_joint: 0.2, right_shoulder_roll_joint: -0.2, left_elbow_joint: 1.2, right_elbow_joint: 1.2 };

export const presets = [
  { id: 'wave', label: 'Wave', values: { ...armsDown, right_shoulder_roll_joint: -1.4, right_shoulder_yaw_joint: -1.5, right_elbow_joint: 0, head_yaw_joint: -0.3 } },
  { id: 'tpose', label: 'Arms out', values: { left_shoulder_roll_joint: 1.5, right_shoulder_roll_joint: -1.5, left_elbow_joint: 1.5, right_elbow_joint: 1.5 } },
  { id: 'reach', label: 'Reach forward', values: { left_shoulder_pitch_joint: -1.5, right_shoulder_pitch_joint: -1.5, left_elbow_joint: 1.45, right_elbow_joint: 1.45, waist_pitch_joint: 0.2, head_pitch_joint: 0.3 } },
  { id: 'kick', label: 'Knee up', values: { ...armsDown, left_hip_pitch_joint: -1.0, left_knee_joint: 1.5, left_ankle_pitch_joint: -0.2, waist_yaw_joint: 0.3 } },
  { id: 'look', label: 'Look around', values: { ...armsDown, head_yaw_joint: 0.9, head_pitch_joint: -0.3, waist_yaw_joint: 0.5 } },
];

// Play motion: wave hello (the forearm swings side to side), then the other poses.
export function waveHello(wave) {
  return ['wave', ...repeat([{ ...wave, right_elbow_joint: -0.3 }, { ...wave, right_elbow_joint: 0.4 }], 3), 'wave'];
}
const waveValues = presets.find((p) => p.id === 'wave').values;

export default {
  urdf: '../../assets/robots/h2/h2.urdf',
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  // Arms down. At all zeros (the pose in the Unitree model) the forearms point forward.
  home: armsDown,
  joints,
  linkLabels,
  collision: { voxel: 0.005, floor: 'start', floorMargin: 0.03, ignore },
  floorName: 'floor',
  presets,
  motion: [...waveHello(waveValues), 'home', 'tpose', 'home', 'reach', 'home', 'kick', 'home', 'look', 'home'],
};
