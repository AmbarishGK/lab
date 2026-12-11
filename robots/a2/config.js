// Unitree A2: joint text, start pose and preset poses. Values are radians.
// The body is held still in the air (a fixed base), so the legs move but the body does not.
import { repeat } from '../../assets/js/motion.js';

// Trot: two diagonal legs lift (front left and back right), then the other two.
const stepA = { FL_hip_joint: 0, FL_thigh_joint: 0.55, FL_calf_joint: -2.3, FR_hip_joint: 0, FR_thigh_joint: 0.9, FR_calf_joint: -1.8, RL_hip_joint: 0, RL_thigh_joint: 0.9, RL_calf_joint: -1.8, RR_hip_joint: 0, RR_thigh_joint: 0.55, RR_calf_joint: -2.3 };
const stepB = { FL_hip_joint: 0, FL_thigh_joint: 0.9, FL_calf_joint: -1.8, FR_hip_joint: 0, FR_thigh_joint: 0.55, FR_calf_joint: -2.3, RL_hip_joint: 0, RL_thigh_joint: 0.55, RL_calf_joint: -2.3, RR_hip_joint: 0, RR_thigh_joint: 0.9, RR_calf_joint: -1.8 };
// Front left paw up.
const paw = { FL_hip_joint: 0.2, FL_thigh_joint: -0.6, FL_calf_joint: -1.0, FR_hip_joint: 0, FR_thigh_joint: 0.9, FR_calf_joint: -1.8, RL_hip_joint: 0, RL_thigh_joint: 0.9, RL_calf_joint: -1.8, RR_hip_joint: 0, RR_thigh_joint: 0.9, RR_calf_joint: -1.8 };

export default {
  urdf: '../../assets/robots/a2/a2.urdf',
  meshColors: true,
  viewDir: [0.9, 0.55, 1],
  // A standing pose. The Unitree model has no start pose of its own, so this one uses the same leg angles as the Go2.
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
    base_link: 'body',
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
