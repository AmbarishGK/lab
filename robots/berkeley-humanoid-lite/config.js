// Berkeley Humanoid Lite by the Hybrid Robotics Lab at UC Berkeley: joint text, start pose, presets and motion. Values are radians.
// The body is held still in the air (a fixed base).
import { repeat } from '../../assets/js/motion.js';

const arm = (s, name) => ({
  [`arm_${s}_shoulder_pitch_joint`]: { group: name, label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
  [`arm_${s}_shoulder_roll_joint`]: { group: name, label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
  [`arm_${s}_shoulder_yaw_joint`]: { group: name, label: 'Upper arm twist', help: 'Turns the arm around its own length.' },
  [`arm_${s}_elbow_pitch_joint`]: { group: name, label: 'Elbow', help: 'Bends the elbow.' },
  [`arm_${s}_elbow_roll_joint`]: { group: name, label: 'Forearm twist', help: 'Turns the forearm and the gripper.' },
});
const leg = (s, name) => ({
  [`leg_${s}_hip_roll_joint`]: { group: name, label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
  [`leg_${s}_hip_yaw_joint`]: { group: name, label: 'Hip twist', help: 'Turns the leg, so the foot points in or out.' },
  [`leg_${s}_hip_pitch_joint`]: { group: name, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
  [`leg_${s}_knee_pitch_joint`]: { group: name, label: 'Knee', help: 'Bends the knee.' },
  [`leg_${s}_ankle_pitch_joint`]: { group: name, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
  [`leg_${s}_ankle_roll_joint`]: { group: name, label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
});
// The arm joints turn the other way on the right side. Values here are for the left: forward and out are the signs of the left arm.
const arms = (left, right = left) => ({
  arm_left_shoulder_pitch_joint: left[0], arm_left_shoulder_roll_joint: left[1], arm_left_elbow_pitch_joint: left[2],
  arm_right_shoulder_pitch_joint: -right[0], arm_right_shoulder_roll_joint: -right[1], arm_right_elbow_pitch_joint: -right[2],
});
const bend = (s, hip, knee, ankle) => ({ [`leg_${s}_hip_pitch_joint`]: hip, [`leg_${s}_knee_pitch_joint`]: knee, [`leg_${s}_ankle_pitch_joint`]: ankle });
const stand = { ...arms([0, 0, 0.3]), ...bend('left', -0.2, 0.4, -0.3), ...bend('right', -0.2, 0.4, -0.3) };
const stepLeft = { ...stand, ...arms([0.35, 0, 0.5], [-0.35, 0, 0.5]), ...bend('left', -0.8, 1.2, -0.4) };
const stepRight = { ...stand, ...arms([-0.35, 0, 0.5], [0.35, 0, 0.5]), ...bend('right', -0.8, 1.2, -0.4) };
const wave = { ...stand, arm_left_shoulder_pitch_joint: -1.5, arm_left_shoulder_roll_joint: 0.5, arm_left_elbow_pitch_joint: 1.4 };
const label = (s) => ({
  [`arm_${s}_shoulder_pitch`]: `${s} shoulder`, [`arm_${s}_shoulder_roll`]: `${s} shoulder`, [`arm_${s}_shoulder_yaw`]: `${s} upper arm`,
  [`arm_${s}_elbow_pitch`]: `${s} elbow`, [`arm_${s}_elbow_roll`]: `${s} forearm`, [`arm_${s}_hand_link`]: `${s} gripper`,
  [`leg_${s}_hip_roll`]: `${s} hip`, [`leg_${s}_hip_yaw`]: `${s} hip`, [`leg_${s}_hip_pitch`]: `${s} thigh`,
  [`leg_${s}_knee_pitch`]: `${s} lower leg`, [`leg_${s}_ankle_pitch`]: `${s} ankle`, [`leg_${s}_ankle_roll`]: `${s} foot`,
});

export default {
  urdf: '../../assets/robots/berkeley_humanoid_lite/berkeley_humanoid_lite.urdf',
  meshColors: true,
  viewDir: [1, 0.3, 0.7],
  home: stand,
  joints: { ...arm('left', 'Left arm'), ...arm('right', 'Right arm'), ...leg('left', 'Left leg'), ...leg('right', 'Right leg') },
  linkLabels: { base: 'body', ...label('left'), ...label('right') },
  // These parts sit close together by design.
  collision: {
    voxel: 0.005, floor: 'start', floorMargin: 0.02,
    ignore: ['left', 'right'].flatMap((s) => [[`arm_${s}_elbow_pitch`, `arm_${s}_hand_link`], [`leg_${s}_knee_pitch`, `leg_${s}_ankle_roll`]]),
  },
  floorName: 'floor',
  presets: [
    { id: 'step', label: 'Take a step', values: stepLeft },
    { id: 'squat', label: 'Squat', values: { ...arms([-0.8, 0, 0.6]), ...bend('left', -0.9, 1.6, -0.7), ...bend('right', -0.9, 1.6, -0.7) } },
    { id: 'wave', label: 'Wave', values: wave },
    { id: 'wide', label: 'Arms out', values: { ...stand, ...arms([0, 1.25, 0]) } },
  ],
  // Play motion: steps on the spot, a wave, then a squat.
  motion: [
    ...repeat([stepLeft, stepRight], 3, 450, 60), 'home',
    'wave', ...repeat([{ ...wave, arm_left_shoulder_roll_joint: 0.9 }, wave], 3), 'home', 'squat', 'home',
  ],
};
