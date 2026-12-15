// Unitree R1 Air (20 joints, the model in unitreerobotics/unitree_ros): the R1 body from ../r1/config.js
// without the waist, wrist and head joints. Values are radians.
// In this model the pelvis, chest and head are one part.
import { legJoints, armJoints, linkLabels, armsDown, wave, armsOut, reach, kneeUp, waveHello } from '../r1/config.js';

// The R1 Air has no wrist joint: the hand is part of the forearm.
const joints = { ...legJoints, ...armJoints };
delete joints.left_wrist_roll_joint;
delete joints.right_wrist_roll_joint;
const labels = { ...linkLabels, pelvis_link: 'body', imu_in_pelvis_link: 'body' };
for (const k of ['waist_roll_link', 'waist_yaw_link', 'head_pitch_link', 'head_yaw_link', 'camera_link', 'left_wrist_roll_link', 'right_wrist_roll_link']) delete labels[k];
for (const s of ['left', 'right']) labels[`${s}_elbow_link`] = `${s} forearm and hand`;

const presets = [
  { id: 'wave', label: 'Wave', values: wave },
  { id: 'tpose', label: 'Arms out', values: armsOut },
  { id: 'reach', label: 'Reach forward', values: reach },
  { id: 'kick', label: 'Knee up', values: kneeUp },
  { id: 'step', label: 'Step out', values: { ...armsDown, right_hip_roll_joint: -0.5, left_shoulder_roll_joint: 0.6, right_shoulder_roll_joint: -0.6 } },
];

export default {
  urdf: '../../assets/robots/r1_air/r1_air.urdf',
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  home: armsDown,
  joints,
  linkLabels: labels,
  collision: {
    voxel: 0.004, floor: 'start', floorMargin: 0.03,
    // The shoulder part turns inside the body cover, so they touch in every pose.
    ignore: [['pelvis_link', 'left_shoulder_roll_link'], ['pelvis_link', 'right_shoulder_roll_link']],
  },
  floorName: 'floor',
  presets,
  motion: [...waveHello(wave), 'home', 'tpose', 'home', 'reach', 'home', 'kick', 'home', 'step', 'home'],
};
