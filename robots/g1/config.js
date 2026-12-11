// Unitree G1 (29 joints, the version in MuJoCo Menagerie): joint text, start pose and presets.
// Values are radians. The pelvis is held still in the air (a fixed base); the legs and the upper body move.
import { repeat } from '../../assets/js/motion.js';

const stand = {
  left_shoulder_pitch_joint: 0.2, left_shoulder_roll_joint: 0.2, left_elbow_joint: 1.28,
  right_shoulder_pitch_joint: 0.2, right_shoulder_roll_joint: -0.2, right_elbow_joint: 1.28,
};

const wave = { ...stand, right_shoulder_pitch_joint: 0, right_shoulder_roll_joint: -1.4, right_shoulder_yaw_joint: -1.5, right_elbow_joint: 0 };

export default {
  urdf: '../../assets/robots/g1/g1.urdf',
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  // The "stand" pose from the MuJoCo Menagerie model (all other joints at 0).
  home: stand,
  joints: {
    left_hip_pitch_joint: { group: 'Left leg', label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    left_hip_roll_joint: { group: 'Left leg', label: 'Hip (side)', help: 'Swings the leg out to the side.' },
    left_hip_yaw_joint: { group: 'Left leg', label: 'Hip twist', help: 'Turns the leg around its own length.' },
    left_knee_joint: { group: 'Left leg', label: 'Knee', help: 'Bends the knee.' },
    left_ankle_pitch_joint: { group: 'Left leg', label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
    left_ankle_roll_joint: { group: 'Left leg', label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
    right_hip_pitch_joint: { group: 'Right leg', label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    right_hip_roll_joint: { group: 'Right leg', label: 'Hip (side)', help: 'Swings the leg out to the side.' },
    right_hip_yaw_joint: { group: 'Right leg', label: 'Hip twist', help: 'Turns the leg around its own length.' },
    right_knee_joint: { group: 'Right leg', label: 'Knee', help: 'Bends the knee.' },
    right_ankle_pitch_joint: { group: 'Right leg', label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
    right_ankle_roll_joint: { group: 'Right leg', label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
    waist_yaw_joint: { group: 'Waist', label: 'Waist twist', help: 'Turns the upper body left and right.' },
    waist_roll_joint: { group: 'Waist', label: 'Waist (side)', help: 'Leans the upper body to the side.' },
    waist_pitch_joint: { group: 'Waist', label: 'Waist (forward/back)', help: 'Leans the upper body forward and back.' },
    left_shoulder_pitch_joint: { group: 'Left arm', label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
    left_shoulder_roll_joint: { group: 'Left arm', label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
    left_shoulder_yaw_joint: { group: 'Left arm', label: 'Upper arm twist', help: 'Turns the upper arm around its own length.' },
    left_elbow_joint: { group: 'Left arm', label: 'Elbow', help: 'Bends the elbow.' },
    left_wrist_roll_joint: { group: 'Left arm', label: 'Wrist twist', help: 'Turns the hand like turning a key.' },
    left_wrist_pitch_joint: { group: 'Left arm', label: 'Wrist (up/down)', help: 'Bends the hand up and down.' },
    left_wrist_yaw_joint: { group: 'Left arm', label: 'Wrist (side)', help: 'Bends the hand left and right.' },
    right_shoulder_pitch_joint: { group: 'Right arm', label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
    right_shoulder_roll_joint: { group: 'Right arm', label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
    right_shoulder_yaw_joint: { group: 'Right arm', label: 'Upper arm twist', help: 'Turns the upper arm around its own length.' },
    right_elbow_joint: { group: 'Right arm', label: 'Elbow', help: 'Bends the elbow.' },
    right_wrist_roll_joint: { group: 'Right arm', label: 'Wrist twist', help: 'Turns the hand like turning a key.' },
    right_wrist_pitch_joint: { group: 'Right arm', label: 'Wrist (up/down)', help: 'Bends the hand up and down.' },
    right_wrist_yaw_joint: { group: 'Right arm', label: 'Wrist (side)', help: 'Bends the hand left and right.' },
  },
  linkLabels: {
    pelvis: 'pelvis', torso_link: 'chest', waist_yaw_link: 'waist', waist_roll_link: 'waist',
    left_hip_pitch_link: 'left hip', left_hip_roll_link: 'left hip', left_hip_yaw_link: 'left thigh',
    left_knee_link: 'left shin', left_ankle_pitch_link: 'left ankle', left_ankle_roll_link: 'left foot',
    right_hip_pitch_link: 'right hip', right_hip_roll_link: 'right hip', right_hip_yaw_link: 'right thigh',
    right_knee_link: 'right shin', right_ankle_pitch_link: 'right ankle', right_ankle_roll_link: 'right foot',
    left_shoulder_pitch_link: 'left shoulder', left_shoulder_roll_link: 'left shoulder', left_shoulder_yaw_link: 'left upper arm',
    left_elbow_link: 'left forearm', left_wrist_roll_link: 'left wrist', left_wrist_pitch_link: 'left wrist', left_wrist_yaw_link: 'left hand',
    right_shoulder_pitch_link: 'right shoulder', right_shoulder_roll_link: 'right shoulder', right_shoulder_yaw_link: 'right upper arm',
    right_elbow_link: 'right forearm', right_wrist_roll_link: 'right wrist', right_wrist_pitch_link: 'right wrist', right_wrist_yaw_link: 'right hand',
  },
  // These pairs sit next to each other with only a small joint part between them, and touch in every pose.
  collision: {
    voxel: 0.005, floor: 'start', floorMargin: 0.03,
    ignore: [
      ['left_knee_link', 'left_ankle_roll_link'], ['right_knee_link', 'right_ankle_roll_link'],
      ['torso_link', 'left_shoulder_roll_link'], ['torso_link', 'right_shoulder_roll_link'],
      ['waist_yaw_link', 'torso_link'],
    ],
  },
  floorName: 'floor',
  presets: [
    { id: 'wave', label: 'Wave', values: wave },
    { id: 'tpose', label: 'Arms out', values: { left_shoulder_roll_joint: 1.5, right_shoulder_roll_joint: -1.5, left_elbow_joint: 1.5, right_elbow_joint: 1.5 } },
    { id: 'reach', label: 'Reach forward', values: { left_shoulder_pitch_joint: -1.4, right_shoulder_pitch_joint: -1.4, left_shoulder_roll_joint: 0.25, right_shoulder_roll_joint: -0.25, left_elbow_joint: 1.5, right_elbow_joint: 1.5, waist_pitch_joint: 0.3 } },
    { id: 'kick', label: 'Knee up', values: { ...stand, left_hip_pitch_joint: -1.0, left_knee_joint: 1.5, left_ankle_pitch_joint: -0.2, waist_yaw_joint: 0.3 } },
  ],
  // Play motion: wave hello (the forearm swings side to side), then the other poses.
  motion: ['wave', ...repeat([{ ...wave, right_elbow_joint: -0.3 }, { ...wave, right_elbow_joint: 0.4 }], 3), 'wave',
    'home', 'tpose', 'home', 'reach', 'home', 'kick', 'home'],
};
