// Agility Robotics Cassie: joint text, start pose and preset poses. Values are radians.
// The pelvis is held still in the air (a fixed base). Each leg has five motors.
// The lower leg is a closed linkage: the shin, the tarsus and the foot rods move with the knee and the foot
// motor. Here they follow those two sliders (fitted to the MuJoCo model), and the two springs are held stiff.
import { repeat } from '../../assets/js/motion.js';

// The "home" pose from the MuJoCo Menagerie model: knees bent, ready to walk.
const stand = {
  'left-hip-roll': 0.0045, 'left-hip-pitch': 0.4973, 'left-knee': -1.1997, 'left-foot': -1.59681,
  'right-hip-roll': -0.0045, 'right-hip-pitch': 0.4973, 'right-knee': -1.1997, 'right-foot': -1.59681,
};
const lift = (s) => ({ [`${s}-hip-pitch`]: 1.2, [`${s}-knee`]: -2.2, [`${s}-foot`]: -1.3 });
const stepLeft = { ...stand, ...lift('left') };
const stepRight = { ...stand, ...lift('right') };

const leg = (s, name) => ({
  [`${s}-hip-roll`]: { group: `${name} leg`, label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
  [`${s}-hip-yaw`]: { group: `${name} leg`, label: 'Hip twist', help: 'Turns the leg around its own length, so the foot points in or out.' },
  [`${s}-hip-pitch`]: { group: `${name} leg`, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
  [`${s}-knee`]: { group: `${name} leg`, label: 'Knee', help: 'Bends the knee. The shin and the long lower leg follow it through the linkage.' },
  [`${s}-foot`]: { group: `${name} leg`, label: 'Foot', help: 'Tips the toes up and down through the foot rod.' },
});

export default {
  urdf: '../../assets/robots/cassie/cassie.urdf',
  meshColors: true,
  dofText: '10 DOF',
  viewDir: [-1, 0.3, 0.8],
  home: stand,
  joints: { ...leg('left', 'Left'), ...leg('right', 'Right') },
  linkLabels: {
    'cassie-pelvis': 'pelvis',
    'left-hip-roll': 'left hip', 'left-hip-yaw': 'left hip', 'left-hip-pitch': 'left thigh', 'left-knee': 'left knee',
    'left-shin': 'left shin', 'left-tarsus': 'left lower leg', 'left-heel-spring': 'left heel spring',
    'left-foot-crank': 'left foot crank', 'left-plantar-rod': 'left foot rod', 'left-foot': 'left foot',
    'right-hip-roll': 'right hip', 'right-hip-yaw': 'right hip', 'right-hip-pitch': 'right thigh', 'right-knee': 'right knee',
    'right-shin': 'right shin', 'right-tarsus': 'right lower leg', 'right-heel-spring': 'right heel spring',
    'right-foot-crank': 'right foot crank', 'right-plantar-rod': 'right foot rod', 'right-foot': 'right foot',
  },
  // These parts sit next to each other around a joint or along the linkage, so they touch in every pose.
  collision: {
    voxel: 0.004, floor: 'start', floorMargin: 0.02,
    ignore: ['left', 'right'].flatMap((s) => [
      [`${s}-hip-roll`, `${s}-hip-pitch`], [`${s}-hip-pitch`, `${s}-shin`],
      [`${s}-tarsus`, `${s}-plantar-rod`], [`${s}-plantar-rod`, `${s}-foot`],
    ]),
  },
  floorName: 'floor',
  presets: [
    { id: 'left', label: 'Left knee up', values: stepLeft },
    { id: 'right', label: 'Right knee up', values: stepRight },
    { id: 'wide', label: 'Legs apart', values: { ...stand, 'left-hip-roll': 0.3, 'right-hip-roll': -0.3 } },
    { id: 'crouch', label: 'Crouch', values: { ...stand, 'left-hip-pitch': 0.8, 'left-knee': -1.65, 'left-foot': -1.45, 'right-hip-pitch': 0.8, 'right-knee': -1.65, 'right-foot': -1.45 } },
  ],
  // Play motion: steps on the spot, then the other poses.
  motion: [...repeat([stepLeft, stand, stepRight, stand], 3, 420, 60), 'home', 'crouch', 'home', 'wide', 'home'],
};
