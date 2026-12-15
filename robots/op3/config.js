// ROBOTIS OP3: joint text, start pose and preset poses. Values are radians.
// The body is held still in the air (a fixed base); the head, arms and legs move.
// The model gives these servo joints no limits, so the sliders go half a turn each way.
// The collision check stops the parts before they run into each other.
import { repeat } from '../../assets/js/motion.js';

// With every joint at 0 the arms point straight out to the sides. Here they hang down.
const stand = { l_sho_roll: 1.3, r_sho_roll: -1.3 };
const wave = { ...stand, r_sho_roll: 0, r_el: -1.4 };

const arm = (s, name) => ({
  [`${s}_sho_pitch`]: { group: `${name} arm`, label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
  [`${s}_sho_roll`]: { group: `${name} arm`, label: 'Shoulder (side)', help: 'Lifts the arm out to the side or lowers it.' },
  [`${s}_el`]: { group: `${name} arm`, label: 'Elbow', help: 'Bends the elbow.' },
});
const leg = (s, name) => ({
  [`${s}_hip_yaw`]: { group: `${name} leg`, label: 'Hip twist', help: 'Turns the leg around its own length.' },
  [`${s}_hip_roll`]: { group: `${name} leg`, label: 'Hip (side)', help: 'Swings the leg out to the side.' },
  [`${s}_hip_pitch`]: { group: `${name} leg`, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
  [`${s}_knee`]: { group: `${name} leg`, label: 'Knee', help: 'Bends the knee.' },
  [`${s}_ank_pitch`]: { group: `${name} leg`, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
  [`${s}_ank_roll`]: { group: `${name} leg`, label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
});

export default {
  urdf: '../../assets/robots/op3/op3.urdf',
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  home: stand,
  joints: {
    head_pan: { group: 'Head', label: 'Head turn', help: 'Turns the head left and right.' },
    head_tilt: { group: 'Head', label: 'Head nod', help: 'Tips the head up and down.' },
    ...arm('l', 'Left'), ...arm('r', 'Right'), ...leg('l', 'Left'), ...leg('r', 'Right'),
  },
  linkLabels: {
    body_link: 'body', head_pan_link: 'neck', head_tilt_link: 'head',
    l_sho_pitch_link: 'left shoulder', l_sho_roll_link: 'left upper arm', l_el_link: 'left forearm',
    r_sho_pitch_link: 'right shoulder', r_sho_roll_link: 'right upper arm', r_el_link: 'right forearm',
    l_hip_yaw_link: 'left hip', l_hip_roll_link: 'left hip', l_hip_pitch_link: 'left thigh', l_knee_link: 'left shin',
    l_ank_pitch_link: 'left ankle', l_ank_roll_link: 'left foot',
    r_hip_yaw_link: 'right hip', r_hip_roll_link: 'right hip', r_hip_pitch_link: 'right thigh', r_knee_link: 'right shin',
    r_ank_pitch_link: 'right ankle', r_ank_roll_link: 'right foot',
  },
  collision: { voxel: 0.003, floor: 'start', floorMargin: 0.01 },
  floorName: 'floor',
  presets: [
    { id: 'wave', label: 'Wave', values: wave },
    { id: 'tpose', label: 'Arms out', values: { l_sho_roll: 0, r_sho_roll: 0 } },
    { id: 'look', label: 'Look to the side', values: { ...stand, head_pan: 0.9 } },
    { id: 'kick', label: 'Knee up', values: { ...stand, l_hip_pitch: -1, l_knee: 1.5, l_ank_pitch: 0.5 } },
  ],
  // Play motion: wave hello (the forearm swings side to side), then the other poses.
  motion: ['wave', ...repeat([{ ...wave, r_el: -1.1 }, { ...wave, r_el: -1.7 }], 3), 'wave',
    'home', 'tpose', 'home', 'look', 'home', 'kick', 'home'],
};
