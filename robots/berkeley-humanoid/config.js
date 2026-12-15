// Berkeley Humanoid: joint text, start pose and preset poses. Values are radians.
// The model is a pair of legs under a torso. The torso is held still in the air (a fixed base).
import { repeat } from '../../assets/js/motion.js';

// The "home" pose from the MuJoCo Menagerie model: knees bent, ready to walk.
const stand = {
  LL_HR: -0.071, LL_HAA: 0.103, LL_HFE: -0.463, LL_KFE: 0.983, LL_FFE: -0.35, LL_FAA: 0.126,
  LR_HR: 0.071, LR_HAA: -0.103, LR_HFE: -0.463, LR_KFE: 0.983, LR_FFE: -0.35, LR_FAA: -0.126,
};
const stepLeft = { ...stand, LL_HFE: -1.0, LL_KFE: 1.6, LL_FFE: -0.4 };
const stepRight = { ...stand, LR_HFE: -1.0, LR_KFE: 1.6, LR_FFE: -0.4 };

const leg = (s, name) => ({
  [`${s}_HR`]: { group: `${name} leg`, label: 'Hip twist', help: 'Turns the leg around its own length, so the foot points in or out.' },
  [`${s}_HAA`]: { group: `${name} leg`, label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
  [`${s}_HFE`]: { group: `${name} leg`, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
  [`${s}_KFE`]: { group: `${name} leg`, label: 'Knee', help: 'Bends the knee.' },
  [`${s}_FFE`]: { group: `${name} leg`, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
  [`${s}_FAA`]: { group: `${name} leg`, label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
});

export default {
  urdf: '../../assets/robots/berkeley_humanoid/berkeley_humanoid.urdf',
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  home: stand,
  joints: { ...leg('LL', 'Left'), ...leg('LR', 'Right') },
  linkLabels: {
    torso: 'torso',
    ll_hr: 'left hip', ll_haa: 'left hip', ll_hfe: 'left thigh', ll_kfe: 'left shin', ll_ffe: 'left ankle', ll_faa: 'left foot',
    lr_hr: 'right hip', lr_haa: 'right hip', lr_hfe: 'right thigh', lr_kfe: 'right shin', lr_ffe: 'right ankle', lr_faa: 'right foot',
  },
  // The two hip parts sit close together with only the hip joint between them, and touch in every pose.
  collision: {
    voxel: 0.004, floor: 'start', floorMargin: 0.02,
    ignore: [['ll_hr', 'll_hfe'], ['lr_hr', 'lr_hfe']],
  },
  floorName: 'floor',
  presets: [
    { id: 'left', label: 'Left knee up', values: { ...stand, LL_HFE: -1.2, LL_KFE: 1.6, LL_FFE: -0.4 } },
    { id: 'right', label: 'Right knee up', values: { ...stand, LR_HFE: -1.2, LR_KFE: 1.6, LR_FFE: -0.4 } },
    { id: 'wide', label: 'Legs apart', values: { ...stand, LL_HAA: -0.3, LR_HAA: 0.3, LL_FAA: 0.25, LR_FAA: -0.25 } },
    { id: 'squat', label: 'Squat', values: { ...stand, LL_HFE: -0.8, LL_KFE: 1.4, LL_FFE: -0.45, LR_HFE: -0.8, LR_KFE: 1.4, LR_FFE: -0.45 } },
  ],
  // Play motion: steps on the spot, then the other poses.
  motion: [...repeat([stepLeft, stand, stepRight, stand], 3, 420, 60), 'home', 'squat', 'home', 'wide', 'home'],
};
