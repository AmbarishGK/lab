// Booster T1: joint text, start pose and preset poses. Values are radians.
// The trunk is held still in the air (a fixed base); the head, arms, waist and legs move.
import { repeat } from '../../assets/js/motion.js';

// The "home" pose from the MuJoCo Menagerie model: arms down, knees a little bent.
// (With every joint at 0 the arms point straight out to the sides.)
const stand = {
  Left_Shoulder_Roll: -1.4, Left_Elbow_Yaw: -0.4, Right_Shoulder_Roll: 1.4, Right_Elbow_Yaw: 0.4,
  Left_Hip_Pitch: -0.2, Left_Knee_Pitch: 0.4, Left_Ankle_Pitch: -0.2,
  Right_Hip_Pitch: -0.2, Right_Knee_Pitch: 0.4, Right_Ankle_Pitch: -0.2,
};
const wave = { ...stand, Right_Shoulder_Roll: 0, Right_Shoulder_Pitch: -1.57, Right_Elbow_Yaw: 1.5 };

const side = (s) => ({
  [`${s}_Shoulder_Pitch`]: { group: `${s} arm`, label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
  [`${s}_Shoulder_Roll`]: { group: `${s} arm`, label: 'Shoulder (side)', help: 'Lifts the arm out to the side or lowers it.' },
  [`${s}_Elbow_Pitch`]: { group: `${s} arm`, label: 'Upper arm twist', help: 'Turns the arm around its own length, so the elbow points another way.' },
  [`${s}_Elbow_Yaw`]: { group: `${s} arm`, label: 'Elbow', help: 'Bends the elbow.' },
});
const leg = (s) => ({
  [`${s}_Hip_Pitch`]: { group: `${s} leg`, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
  [`${s}_Hip_Roll`]: { group: `${s} leg`, label: 'Hip (side)', help: 'Swings the leg out to the side.' },
  [`${s}_Hip_Yaw`]: { group: `${s} leg`, label: 'Hip twist', help: 'Turns the leg around its own length.' },
  [`${s}_Knee_Pitch`]: { group: `${s} leg`, label: 'Knee', help: 'Bends the knee.' },
  [`${s}_Ankle_Pitch`]: { group: `${s} leg`, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
  [`${s}_Ankle_Roll`]: { group: `${s} leg`, label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
});

export default {
  urdf: '../../assets/robots/booster_t1/booster_t1.urdf',
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  home: stand,
  joints: {
    AAHead_yaw: { group: 'Head', label: 'Head turn', help: 'Turns the head left and right.' },
    Head_pitch: { group: 'Head', label: 'Head nod', help: 'Tips the head up and down.' },
    ...side('Left'), ...side('Right'),
    Waist: { group: 'Waist', label: 'Waist twist', help: 'Turns the upper body left and right.' },
    ...leg('Left'), ...leg('Right'),
  },
  linkLabels: {
    Trunk: 'chest', H1: 'neck', H2: 'head', Waist: 'waist',
    AL1: 'left shoulder', AL2: 'left upper arm', AL3: 'left elbow', left_hand_link: 'left forearm',
    AR1: 'right shoulder', AR2: 'right upper arm', AR3: 'right elbow', right_hand_link: 'right forearm',
    Hip_Pitch_Left: 'left hip', Hip_Roll_Left: 'left hip', Hip_Yaw_Left: 'left thigh', Shank_Left: 'left shin',
    Ankle_Cross_Left: 'left ankle', left_foot_link: 'left foot',
    Hip_Pitch_Right: 'right hip', Hip_Roll_Right: 'right hip', Hip_Yaw_Right: 'right thigh', Shank_Right: 'right shin',
    Ankle_Cross_Right: 'right ankle', right_foot_link: 'right foot',
  },
  // The shin and the foot sit close together with only the small ankle part between them, and touch in every pose.
  collision: {
    voxel: 0.005, floor: 'start', floorMargin: 0.03,
    ignore: [['Shank_Left', 'left_foot_link'], ['Shank_Right', 'right_foot_link']],
  },
  floorName: 'floor',
  presets: [
    { id: 'wave', label: 'Wave', values: wave },
    { id: 'tpose', label: 'Arms out', values: { ...stand, Left_Shoulder_Roll: 0, Right_Shoulder_Roll: 0, Left_Elbow_Yaw: 0, Right_Elbow_Yaw: 0 } },
    { id: 'look', label: 'Look down and to the side', values: { ...stand, AAHead_yaw: 0.9, Head_pitch: 0.4 } },
    { id: 'kick', label: 'Knee up', values: { ...stand, Left_Hip_Pitch: -1.2, Left_Knee_Pitch: 1.6, Left_Ankle_Pitch: -0.3 } },
  ],
  // Play motion: wave hello (the arm swings side to side), then the other poses.
  motion: ['wave', ...repeat([{ ...wave, Right_Shoulder_Pitch: -1.3 }, { ...wave, Right_Shoulder_Pitch: -1.85 }], 3), 'wave',
    'home', 'tpose', 'home', 'look', 'home', 'kick', 'home'],
};
