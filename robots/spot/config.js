// Boston Dynamics Spot with its arm: joint text, start pose and preset poses. Values are radians.
// The body is held still in the air (a fixed base), so the legs and the arm move but the body does not.
import { repeat } from '../../assets/js/motion.js';

const legs = (hy, kn, hx = 0) => ({
  fl_hx: hx, fl_hy: hy, fl_kn: kn, fr_hx: -hx, fr_hy: hy, fr_kn: kn,
  hl_hx: hx, hl_hy: hy, hl_kn: kn, hr_hx: -hx, hr_hy: hy, hr_kn: kn,
});
// The standing pose and the folded arm, from the "home" keyframe of the MuJoCo Menagerie model.
const stand = legs(1.04, -1.8);
const stow = { arm_sh0: 0, arm_sh1: -3.14, arm_el0: 3.06, arm_el1: 0, arm_wr0: 0, arm_wr1: 0, arm_f1x: 0 };
const home = { ...stand, ...stow };
// Arm up and out in front, jaw open.
const reach = { ...home, arm_sh1: -1.2, arm_el0: 1.6, arm_wr0: -0.4, arm_f1x: -1.0 };
// Front left paw up and forward.
const paw = { ...home, fl_hx: 0.15, fl_hy: -0.5, fl_kn: -1.9 };
// Trot: front left and rear right lift together, then the other two.
const lift = { hy: 1.3, kn: -2.4 };
const stepA = { ...home, fl_hy: lift.hy, fl_kn: lift.kn, hr_hy: lift.hy, hr_kn: lift.kn };
const stepB = { ...home, fr_hy: lift.hy, fr_kn: lift.kn, hl_hy: lift.hy, hl_kn: lift.kn };

const leg = (p, name) => ({
  [`${p}_hx`]: { group: name, label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
  [`${p}_hy`]: { group: name, label: 'Hip (forward/back)', help: 'Swings the upper leg forward and back.' },
  [`${p}_kn`]: { group: name, label: 'Knee', help: 'Bends the knee.' },
});

export default {
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'arm_link_wr1', at: [0.2, 0, -0.01] }],
  urdf: '../../assets/robots/spot/spot.urdf',
  dofText: '18 DOF + gripper',
  meshColors: true,
  viewDir: [0.9, 0.5, 1],
  home,
  joints: {
    ...leg('fl', 'Front left leg'), ...leg('fr', 'Front right leg'),
    ...leg('hl', 'Rear left leg'), ...leg('hr', 'Rear right leg'),
    arm_sh0: { group: 'Arm', label: 'Shoulder turn', help: 'Turns the whole arm left and right on top of the body.' },
    arm_sh1: { group: 'Arm', label: 'Shoulder (up/down)', help: 'Lifts the arm up from its folded place on the back.' },
    arm_el0: { group: 'Arm', label: 'Elbow', help: 'Bends the elbow. Near 172° the arm is folded flat.' },
    arm_el1: { group: 'Arm', label: 'Forearm twist', help: 'Turns the forearm around its own length.' },
    arm_wr0: { group: 'Arm', label: 'Wrist (up/down)', help: 'Bends the wrist up and down.' },
    arm_wr1: { group: 'Arm', label: 'Wrist twist', help: 'Turns the gripper around its own length.' },
    arm_f1x: { group: 'Arm', label: 'Gripper jaw', help: 'Opens the jaw. At 0 the jaw is closed.' },
  },
  linkLabels: {
    body: 'body',
    fl_hip: 'front left hip', fl_uleg: 'front left upper leg', fl_lleg: 'front left lower leg',
    fr_hip: 'front right hip', fr_uleg: 'front right upper leg', fr_lleg: 'front right lower leg',
    hl_hip: 'rear left hip', hl_uleg: 'rear left upper leg', hl_lleg: 'rear left lower leg',
    hr_hip: 'rear right hip', hr_uleg: 'rear right upper leg', hr_lleg: 'rear right lower leg',
    arm_link_sh0: 'shoulder', arm_link_sh1: 'upper arm', arm_link_el0: 'elbow',
    arm_link_el1: 'forearm', arm_link_wr0: 'wrist', arm_link_wr1: 'gripper', arm_link_fngr: 'gripper jaw',
  },
  collision: { voxel: 0.005, floor: 'start', floorMargin: 0.03 },
  floorName: 'floor',
  presets: [
    { id: 'reach', label: 'Arm out', values: reach },
    { id: 'step', label: 'Trot step', values: stepA },
    { id: 'paw', label: 'Raise a paw', values: paw },
    { id: 'fold', label: 'Lie down', values: { ...home, ...legs(1.6, -2.7) } },
  ],
  // Play motion: trot on the spot, lift the arm and open and close the jaw, wave a paw, then lie down.
  motion: [
    ...repeat([stepA, stepB], 3, 320, 0), 'home',
    'reach', ...repeat([{ ...reach, arm_f1x: 0 }, { ...reach, arm_f1x: -1.0 }], 2), 'reach', 'home',
    'paw', ...repeat([{ ...paw, fl_kn: -2.3 }, { ...paw, fl_kn: -1.5 }], 2), 'paw', 'home',
    'fold', 'home',
  ],
};
