// Unitree R1 (26 joints, the model in unitreerobotics/unitree_ros): joint text, start pose and presets.
// Values are radians. The pelvis is held still in the air (a fixed base); the legs, waist, head and arms move.
// As on the H2, the elbow is bent at 0 (the forearm points forward). Near 1.5 the arm is straight, and higher values bend it backward.
// The R1 Air page uses this file too, without the waist, wrists and head.
import { repeat } from '../../assets/js/motion.js';
import { UNITREE_BINOCULAR } from '../../assets/js/camera-models.js';

export const legJoints = {};
for (const s of ['left', 'right']) {
  const leg = s === 'left' ? 'Left leg' : 'Right leg';
  Object.assign(legJoints, {
    [`${s}_hip_pitch_joint`]: { group: leg, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    [`${s}_hip_roll_joint`]: { group: leg, label: 'Hip (side)', help: 'Swings the leg out to the side.' },
    [`${s}_hip_yaw_joint`]: { group: leg, label: 'Hip twist', help: 'Turns the leg around its own length.' },
    [`${s}_knee_joint`]: { group: leg, label: 'Knee', help: 'Bends the knee.' },
    [`${s}_ankle_pitch_joint`]: { group: leg, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
    [`${s}_ankle_roll_joint`]: { group: leg, label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
  });
}

export const armJoints = {};
for (const s of ['left', 'right']) {
  const arm = s === 'left' ? 'Left arm' : 'Right arm';
  Object.assign(armJoints, {
    [`${s}_shoulder_pitch_joint`]: { group: arm, label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
    [`${s}_shoulder_roll_joint`]: { group: arm, label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
    [`${s}_shoulder_yaw_joint`]: { group: arm, label: 'Upper arm twist', help: 'Turns the upper arm around its own length.' },
    [`${s}_elbow_joint`]: { group: arm, label: 'Elbow', help: 'Bends the elbow. At 0° the forearm points forward. Near 86° the arm is straight; higher values bend the forearm backward, past straight.' },
    [`${s}_wrist_roll_joint`]: { group: arm, label: 'Wrist twist', help: 'Turns the hand like turning a key.' },
  });
}

const joints = {
  ...legJoints,
  waist_roll_joint: { group: 'Waist', label: 'Waist (side)', help: 'Leans the upper body to the side.' },
  waist_yaw_joint: { group: 'Waist', label: 'Waist twist', help: 'Turns the upper body left and right.' },
  ...armJoints,
  head_pitch_joint: { group: 'Head', label: 'Head (up/down)', help: 'Tips the head up and down, like a nod.' },
  head_yaw_joint: { group: 'Head', label: 'Head turn', help: 'Turns the head left and right.' },
};

export const linkLabels = {
  pelvis_link: 'pelvis', imu_in_pelvis_link: 'pelvis', waist_roll_link: 'waist', waist_yaw_link: 'chest',
  head_pitch_link: 'neck', head_yaw_link: 'head', camera_link: 'head',
};
for (const s of ['left', 'right']) {
  Object.assign(linkLabels, {
    [`${s}_hip_pitch_link`]: `${s} hip`, [`${s}_hip_roll_link`]: `${s} hip`, [`${s}_hip_yaw_link`]: `${s} thigh`,
    [`${s}_knee_link`]: `${s} shin`, [`${s}_ankle_A_link`]: `${s} ankle motor arm`, [`${s}_ankle_B_link`]: `${s} ankle motor arm`,
    [`${s}_ankle_pitch_link`]: `${s} ankle`, [`${s}_ankle_roll_link`]: `${s} foot`,
    [`${s}_ankle_constraint_A_link`]: `${s} foot`, [`${s}_ankle_constraint_B_link`]: `${s} foot`,
    [`${s}_shoulder_pitch_link`]: `${s} shoulder`, [`${s}_shoulder_roll_link`]: `${s} shoulder`,
    [`${s}_shoulder_yaw_link`]: `${s} upper arm`, [`${s}_elbow_link`]: `${s} forearm`, [`${s}_wrist_roll_link`]: `${s} hand`,
  });
}

// Arms down by the sides, a little away from the body.
export const armsDown = { left_shoulder_roll_joint: 0.2, right_shoulder_roll_joint: -0.2, left_elbow_joint: 1.2, right_elbow_joint: 1.2 };

export const wave = { ...armsDown, right_shoulder_roll_joint: -1.4, right_shoulder_yaw_joint: -1.5, right_elbow_joint: 0 };
export const armsOut = { left_shoulder_roll_joint: 1.5, right_shoulder_roll_joint: -1.5, left_elbow_joint: 1.5, right_elbow_joint: 1.5 };
export const reach = { left_shoulder_pitch_joint: -1.5, right_shoulder_pitch_joint: -1.5, left_elbow_joint: 1.45, right_elbow_joint: 1.45 };
export const kneeUp = { ...armsDown, left_hip_pitch_joint: -1.0, left_knee_joint: 1.5, left_ankle_pitch_joint: -0.2 };

const presets = [
  { id: 'wave', label: 'Wave', values: { ...wave, head_yaw_joint: -0.3 } },
  { id: 'tpose', label: 'Arms out', values: armsOut },
  { id: 'reach', label: 'Reach forward', values: { ...reach, head_pitch_joint: 0.3 } },
  { id: 'kick', label: 'Knee up', values: { ...kneeUp, waist_yaw_joint: 0.3 } },
  { id: 'look', label: 'Look around', values: { ...armsDown, head_yaw_joint: 0.9, head_pitch_joint: -0.3, waist_yaw_joint: 0.5, waist_roll_joint: 0.2 } },
];

// Play motion: wave hello (the forearm swings side to side), then the other poses.
export function waveHello(values) {
  return ['wave', ...repeat([{ ...values, right_elbow_joint: -0.3 }, { ...values, right_elbow_joint: 0.4 }], 3), 'wave'];
}

export default {
  urdf: '../../assets/robots/r1/r1.urdf',
  // Camera view (assets/js/stereo.js). Unitree lists a "Binocular camera" for the R1 (https://www.unitree.com/R1, checked
  // 2026-12-23) and "Binocular FOV: Horizontal 146, Vertical 124" on the R1-D page (https://www.unitree.com/R1-D).
  // Mount: the camera_link of Unitree's R1.urdf, tilted 20 degrees down. Its part has two lenses, 3 cm to each side.
  cameras: [{
    ...UNITREE_BINOCULAR, id: 'head', label: 'Head', where: 'in the head, looking 20° down', mountSource: "Unitree's own robot file",
    parent: 'camera_link', skip: ['head_yaw_link', 'head_pitch_link'], xyz: [0.0128, 0.03, 0], rpy: [0, 0, 0], light: 1,
    sees: 'Its two lenses sit about as far apart as your eyes and look a little down. Move <strong>Head turn</strong> and <strong>Head (up/down)</strong> to look around.',
    fovText: 'Unitree gives 146° across and 124° up and down for the R1 series. This view shows the middle 100° by 75°, because a flat picture stretches the edges.',
    rangeText: 'Unitree gives no depth range, so this view starts at 40 cm and the way the depth gets rougher is a guess.',
    sourceName: 'Unitree R1 page', sourceUrl: 'https://www.unitree.com/R1',
  }],
  // The Camera mode's room, where it can walk (assets/js/move.js explains these).
  room: {
    view: { target: [0.75, 0.6, 0], dir: [-0.72, 0.4, 0.85], distance: 4.4 },
    speed: 0.5, turn: 1,
    walk: {
      length: 0.58, swing: 0.28, lift: 0.4, bend: -1,
      legs: [['left', 0], ['right', 0.5]].map(([leg, phase]) => ({ hip: `${leg}_hip_pitch_joint`, knee: `${leg}_knee_joint`, ankle: `${leg}_ankle_pitch_joint`, phase })),
    },
  },
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  // Arms down. At all zeros (the pose in the Unitree model) the forearms point forward.
  home: armsDown,
  joints,
  linkLabels,
  collision: {
    voxel: 0.004, floor: 'start', floorMargin: 0.03,
    // The shoulder part turns inside the chest cover, so they touch in every pose.
    ignore: [
      ['waist_yaw_link', 'left_shoulder_roll_link'], ['waist_yaw_link', 'right_shoulder_roll_link'],
      // The head turns on a neck a few mm above the chest at every angle; at this voxel size they seem to touch.
      ['waist_yaw_link', 'head_yaw_link'],
    ],
  },
  floorName: 'floor',
  presets,
  motion: [...waveHello(presets[0].values), 'home', 'tpose', 'home', 'reach', 'home', 'kick', 'home', 'look', 'home'],
};
