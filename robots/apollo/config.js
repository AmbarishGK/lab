// Apptronik Apollo: joint text, start pose and preset poses. Values are radians.
// The pelvis is held still in the air (a fixed base); the legs, the waist, the neck and the arms move.
import { repeat } from '../../assets/js/motion.js';
import { OAK_D_PRO_W } from '../../assets/js/camera-models.js';

// The "stand" keyframe of the MuJoCo Menagerie model: knees a little bent, arms a little out.
const stand = {
  l_shoulder_aa: 0.2, l_shoulder_fe: 0.1, l_elbow_fe: -0.4, r_shoulder_aa: -0.2, r_shoulder_fe: 0.1, r_elbow_fe: -0.4,
  l_hip_ie: 0.08, l_hip_aa: 0.1, l_hip_fe: -0.477, l_knee_fe: 1.033, l_ankle_ie: -0.03, l_ankle_pd: -0.58,
  r_hip_ie: -0.08, r_hip_aa: -0.1, r_hip_fe: -0.477, r_knee_fe: 1.033, r_ankle_ie: 0.03, r_ankle_pd: -0.58,
};
const wave = { ...stand, r_shoulder_fe: -2.1, r_shoulder_aa: -0.35, r_elbow_fe: -0.7, neck_yaw: -0.3 };

const arm = (p, g) => ({
  [`${p}_shoulder_aa`]: { group: g, label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
  [`${p}_shoulder_ie`]: { group: g, label: 'Upper arm twist', help: 'Turns the upper arm around its own length.' },
  [`${p}_shoulder_fe`]: { group: g, label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
  [`${p}_elbow_fe`]: { group: g, label: 'Elbow', help: 'Bends the elbow.' },
  [`${p}_wrist_roll`]: { group: g, label: 'Forearm twist', help: 'Turns the hand around the forearm.' },
  [`${p}_wrist_yaw`]: { group: g, label: 'Wrist (side)', help: 'Bends the hand to the side.' },
  [`${p}_wrist_pitch`]: { group: g, label: 'Wrist (up/down)', help: 'Bends the hand up and down.' },
});
const leg = (p, g) => ({
  [`${p}_hip_ie`]: { group: g, label: 'Hip twist', help: 'Turns the leg around its own length.' },
  [`${p}_hip_aa`]: { group: g, label: 'Hip (side)', help: 'Swings the leg out to the side.' },
  [`${p}_hip_fe`]: { group: g, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
  [`${p}_knee_fe`]: { group: g, label: 'Knee', help: 'Bends the knee.' },
  [`${p}_ankle_ie`]: { group: g, label: 'Ankle (side)', help: 'Tips the foot from side to side.' },
  [`${p}_ankle_pd`]: { group: g, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
});
const linkLabels = {
  base_link: 'pelvis', torso_roll_link: 'waist', torso_pitch_link: 'waist', torso_link: 'chest',
  neck_yaw_link: 'neck', neck_roll_link: 'neck', neck_pitch_link: 'head',
};
for (const [p, s] of [['l', 'left'], ['r', 'right']]) {
  Object.assign(linkLabels, {
    [`${p}_shoulder_aa_link`]: `${s} shoulder`, [`${p}_shoulder_ie_link`]: `${s} shoulder`,
    [`${p}_shoulder_fe_link`]: `${s} upper arm`, [`${p}_elbow_fe_link`]: `${s} forearm`,
    [`${p}_wrist_roll_link`]: `${s} wrist`, [`${p}_wrist_yaw_link`]: `${s} wrist`, [`${p}_wrist_pitch_link`]: `${s} hand`,
    [`${p}_hip_ie_link`]: `${s} hip`, [`${p}_hip_aa_link`]: `${s} hip`, [`${p}_hip_fe_link`]: `${s} thigh`,
    [`${p}_knee_fe_link`]: `${s} shin`, [`${p}_ankle_ie_link`]: `${s} ankle`, [`${p}_foot_link`]: `${s} foot`,
  });
}

export default {
  urdf: '../../assets/robots/apollo/apollo.urdf',
  // Camera view (assets/js/stereo.js). The Apollo model in MuJoCo Menagerie names two Luxonis OAK-D Pro W cameras and
  // their places: torso_oak_d_pro_w_front and _rear on base_link, both 60 degrees down. Apptronik's own pages do not name
  // the cameras (searched 2026-12-23). The places are taken as the middle between the two lenses.
  cameras: [
    {
      ...OAK_D_PRO_W, id: 'front', label: 'Front', where: 'at the front of the waist, looking 60° down', mountSource: 'the MuJoCo Menagerie model',
      parent: 'base_link', xyz: [0.087306, 0.0375, 0.0480886], rpy: [0, 1.0472, 0], light: 1,
      sees: 'It looks down at the floor in front of the feet, where the robot is about to step.',
    },
    {
      ...OAK_D_PRO_W, id: 'rear', label: 'Rear', where: 'at the back of the waist, looking 60° down', mountSource: 'the MuJoCo Menagerie model',
      parent: 'base_link', xyz: [-0.164306, -0.0375, 0.0140886], rpy: [0, 1.0472, 3.1415927], light: 1,
      sees: 'It looks down at the floor behind the feet. Walk back toward the wall and see it come closer.',
    },
  ],
  // The Camera mode's room, where it can walk (assets/js/move.js explains these).
  room: {
    view: { target: [0.75, 0.85, 0], dir: [-0.72, 0.4, 0.85], distance: 4.8 },
    speed: 0.6, turn: 1,
    walk: {
      length: 0.78, swing: 0.28, lift: 0.4, bend: -1,
      legs: [['l', 0], ['r', 0.5]].map(([leg, phase]) => ({ hip: `${leg}_hip_fe`, knee: `${leg}_knee_fe`, ankle: `${leg}_ankle_pd`, phase })),
    },
  },
  meshColors: true,
  viewDir: [1, 0.3, 0.45],
  home: stand,
  joints: {
    torso_yaw: { group: 'Waist', label: 'Waist twist', help: 'Turns the upper body left and right.' },
    torso_roll: { group: 'Waist', label: 'Waist (side)', help: 'Leans the upper body to the side.' },
    torso_pitch: { group: 'Waist', label: 'Waist (forward/back)', help: 'Bends the upper body forward, and a little back.' },
    neck_yaw: { group: 'Head', label: 'Head turn', help: 'Turns the head left and right.' },
    neck_roll: { group: 'Head', label: 'Head tilt', help: 'Tilts the head to the side.' },
    neck_pitch: { group: 'Head', label: 'Head (up/down)', help: 'Tips the head up and down, like a nod.' },
    ...arm('l', 'Left arm'), ...arm('r', 'Right arm'), ...leg('l', 'Left leg'), ...leg('r', 'Right leg'),
  },
  linkLabels,
  collision: {
    voxel: 0.006, floor: 'start', floorMargin: 0.03,
    // These pairs sit one joint apart and touch in every pose: the waist turns inside the hip cover,
    // the shoulder motors turn inside the chest cover, and the hip and wrist motors sit in their housings.
    ignore: [
      ['torso_roll_link', 'torso_link'],
      ['torso_link', 'l_shoulder_ie_link'], ['torso_link', 'r_shoulder_ie_link'],
      ['torso_link', 'l_shoulder_fe_link'], ['torso_link', 'r_shoulder_fe_link'],
      ['l_shoulder_aa_link', 'l_shoulder_fe_link'], ['r_shoulder_aa_link', 'r_shoulder_fe_link'],
      ['l_wrist_roll_link', 'l_wrist_pitch_link'], ['r_wrist_roll_link', 'r_wrist_pitch_link'],
      ['l_hip_ie_link', 'l_hip_fe_link'], ['r_hip_ie_link', 'r_hip_fe_link'],
    ],
  },
  floorName: 'floor',
  presets: [
    { id: 'wave', label: 'Wave', values: wave },
    { id: 'tpose', label: 'Arms out', values: { ...stand, l_shoulder_aa: 1.5, r_shoulder_aa: -1.5, l_elbow_fe: 0, r_elbow_fe: 0 } },
    { id: 'bow', label: 'Bow', values: { ...stand, torso_pitch: 0.9, neck_pitch: 0.4 } },
    { id: 'kick', label: 'Knee up', values: { ...stand, l_hip_fe: -1.4, l_knee_fe: 1.8, l_ankle_pd: -0.3 } },
  ],
  // Play motion: wave hello (the raised arm swings side to side), bow, then the other poses.
  motion: ['wave', ...repeat([{ ...wave, r_shoulder_aa: -0.75 }, { ...wave, r_shoulder_aa: -0.1 }], 3), 'wave',
    'home', 'bow', 'home', 'tpose', 'home', 'kick', 'home'],
};
