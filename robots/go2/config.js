// Unitree Go2: joint text, start pose and preset poses. Values are radians.
// The body is held in the air (a fixed base), so moving a leg does not move the body. The arrow buttons do.
import { repeat } from '../../assets/js/motion.js';

// Trot: two diagonal legs lift (front left and back right), then the other two.
const stepA = { FL_hip_joint: 0, FL_thigh_joint: 0.55, FL_calf_joint: -2.3, FR_hip_joint: 0, FR_thigh_joint: 0.9, FR_calf_joint: -1.8, RL_hip_joint: 0, RL_thigh_joint: 0.9, RL_calf_joint: -1.8, RR_hip_joint: 0, RR_thigh_joint: 0.55, RR_calf_joint: -2.3 };
const stepB = { FL_hip_joint: 0, FL_thigh_joint: 0.9, FL_calf_joint: -1.8, FR_hip_joint: 0, FR_thigh_joint: 0.55, FR_calf_joint: -2.3, RL_hip_joint: 0, RL_thigh_joint: 0.55, RL_calf_joint: -2.3, RR_hip_joint: 0, RR_thigh_joint: 0.9, RR_calf_joint: -1.8 };
// Front left paw up.
const paw = { FL_hip_joint: 0.2, FL_thigh_joint: -0.6, FL_calf_joint: -1.0, FR_hip_joint: 0, FR_thigh_joint: 0.9, FR_calf_joint: -1.8, RL_hip_joint: 0, RL_thigh_joint: 0.9, RL_calf_joint: -1.8, RR_hip_joint: 0, RR_thigh_joint: 0.9, RR_calf_joint: -1.8 };

export default {
  urdf: '../../assets/robots/go2/go2.urdf',
  // LiDAR view (assets/js/lidar.js). The sensor and its numbers come from Unitree:
  // model from https://www.unitree.com/go2/ (current Go2 units list the 4D LiDAR L2; older ones came with
  // the L1), field of view, range and blind zone from https://unitree.com/L2/ (checked 2026-12-23).
  // Mount: the radar_joint in Unitree's go2_description URDF (unitree_ros, robots/go2_description):
  // under the chin, turned over (pitch 2.8782 rad). The lab's Go2 body frame matches that file
  // (the four hip joints sit at the same places).
  lidar: {
    name: 'Unitree 4D LiDAR L2', where: 'under the chin', mountSource: "Unitree's own robot file",
    parent: 'base', xyz: [0.28945, 0, -0.046825], rpy: [0, 2.8782, 0],
    // 360 degrees around and 90 up from its flat plane (a half ball). Turned over, it looks down and forward.
    // Unitree lists 360 x 96: a note on the L2 page says the extra 6 degrees come from its "negative angle mode".
    hFov: [-180, 180], vFov: [0, 90],
    range: 30, blind: 0.05,
    colorTop: 1, // meters: the top of the height colors. From under the chin it does not see much higher.
    sees: 'From under the chin it sees the floor, and things in front up to about 1 m high. That is why the dots stop part of the way up the walls and the person.',
    fovText: 'It sees 360° around and 90° up from its flat plane (a half ball); turned over under the chin, that half ball looks down and forward. Unitree lists 96°: the extra 6° come from a special mode, which this view leaves out.',
    rangeText: 'Unitree gives up to 30 m on bright surfaces (15 m on dark ones) and a 5 cm blind zone.',
    realPoints: 'The real L2 measures 64,000 points a second, in its own pattern that does not repeat.',
    sourceName: 'Unitree L2', sourceUrl: 'https://unitree.com/L2/',
  },
  // The room around the robot, where it can walk (assets/js/move.js explains these).
  room: {
    view: { target: [0.85, 0.55, 0], dir: [-0.85, 0.5, 0.75], distance: 3.6 },
    speed: 0.6, turn: 1.2,
    // A trot: two diagonal legs at a time.
    walk: {
      length: 0.265, swing: 0.3, lift: 0.3, bend: 1,
      legs: [['FL', 0], ['RR', 0], ['FR', 0.5], ['RL', 0.5]].map(([leg, phase]) => ({ hip: `${leg}_thigh_joint`, knee: `${leg}_calf_joint`, phase })),
    },
  },
  meshColors: true,
  viewDir: [0.9, 0.55, 1],
  // The standing "home" pose from the MuJoCo Menagerie model.
  home: { FL_hip_joint: 0, FL_thigh_joint: 0.9, FL_calf_joint: -1.8, FR_hip_joint: 0, FR_thigh_joint: 0.9, FR_calf_joint: -1.8, RL_hip_joint: 0, RL_thigh_joint: 0.9, RL_calf_joint: -1.8, RR_hip_joint: 0, RR_thigh_joint: 0.9, RR_calf_joint: -1.8 },
  joints: {
    FL_hip_joint:   { group: 'Front left leg', label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    FL_thigh_joint: { group: 'Front left leg', label: 'Hip (forward/back)', help: 'Swings the thigh forward and back.' },
    FL_calf_joint:  { group: 'Front left leg', label: 'Knee', help: 'Bends the knee.' },
    FR_hip_joint:   { group: 'Front right leg', label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    FR_thigh_joint: { group: 'Front right leg', label: 'Hip (forward/back)', help: 'Swings the thigh forward and back.' },
    FR_calf_joint:  { group: 'Front right leg', label: 'Knee', help: 'Bends the knee.' },
    RL_hip_joint:   { group: 'Rear left leg', label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    RL_thigh_joint: { group: 'Rear left leg', label: 'Hip (forward/back)', help: 'Swings the thigh forward and back.' },
    RL_calf_joint:  { group: 'Rear left leg', label: 'Knee', help: 'Bends the knee.' },
    RR_hip_joint:   { group: 'Rear right leg', label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    RR_thigh_joint: { group: 'Rear right leg', label: 'Hip (forward/back)', help: 'Swings the thigh forward and back.' },
    RR_calf_joint:  { group: 'Rear right leg', label: 'Knee', help: 'Bends the knee.' },
  },
  linkLabels: {
    base: 'body',
    FL_hip: 'front left hip', FL_thigh: 'front left thigh', FL_calf: 'front left lower leg',
    FR_hip: 'front right hip', FR_thigh: 'front right thigh', FR_calf: 'front right lower leg',
    RL_hip: 'rear left hip', RL_thigh: 'rear left thigh', RL_calf: 'rear left lower leg',
    RR_hip: 'rear right hip', RR_thigh: 'rear right thigh', RR_calf: 'rear right lower leg',
  },
  // The floor is under the feet in the start pose. A foot may dip 3 cm below it (a real robot would
  // shift its body instead), then it stops before it goes into the floor.
  collision: { voxel: 0.004, floor: 'start', floorMargin: 0.03 },
  floorName: 'floor',
  presets: [
    { id: 'fold', label: 'Fold legs', values: { FL_hip_joint: 0, FL_thigh_joint: 1.25, FL_calf_joint: -2.7, FR_hip_joint: 0, FR_thigh_joint: 1.25, FR_calf_joint: -2.7, RL_hip_joint: 0, RL_thigh_joint: 1.25, RL_calf_joint: -2.7, RR_hip_joint: 0, RR_thigh_joint: 1.25, RR_calf_joint: -2.7 } },
    { id: 'step', label: 'Trot step', values: stepA },
    { id: 'wave', label: 'Raise a paw', values: paw },
    { id: 'wide', label: 'Wide stance', values: { FL_hip_joint: 0.35, FL_thigh_joint: 0.75, FL_calf_joint: -1.5, FR_hip_joint: -0.35, FR_thigh_joint: 0.75, FR_calf_joint: -1.5, RL_hip_joint: 0.35, RL_thigh_joint: 0.75, RL_calf_joint: -1.5, RR_hip_joint: -0.35, RR_thigh_joint: 0.75, RR_calf_joint: -1.5 } },
  ],
  // Play motion: trot on the spot, lie down, then raise a paw and wave it.
  motion: [
    ...repeat([stepA, stepB], 4, 320, 0), 'home',
    'fold', 'home',
    'wave', ...repeat([{ ...paw, FL_calf_joint: -1.6 }, { ...paw, FL_calf_joint: -0.9 }], 2), 'wave', 'home',
    'wide', 'home',
  ],
};
