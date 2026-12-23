// Unitree H1: joint text, start pose and preset poses. Values are radians.
// The pelvis is held in the air (a fixed base); the legs, the torso and the arms move. The arrow buttons move it all.
import { repeat } from '../../assets/js/motion.js';
import { D435 } from '../../assets/js/camera-models.js';

// At 0 the elbow is bent at a right angle. Near 1.57 the arm hangs straight.
const stand = { left_elbow: 1.2, right_elbow: 1.2, left_shoulder_roll: 0.1, right_shoulder_roll: -0.1 };
const wave = { ...stand, right_shoulder_roll: -1.4, right_shoulder_yaw: -1.57, right_elbow: 0 };

export default {
  urdf: '../../assets/robots/h1/h1.urdf',
  // The LiDAR (assets/js/lidar.js). Unitree lists "3D LIDAR + Depth Camera" for the H1
  // (https://unitree.com/h1, checked 2026-12-22). The model name comes from Unitree's h1 URDF
  // (unitree_ros, robots/h1_description), which has a mid360_joint: Livox MID-360.
  // Numbers from https://www.livoxtech.com/mid-360/specs. Mount: that mid360_joint, in the head,
  // tilted forward 0.243 rad. The lab's H1 torso frame matches that file (the shoulder joints sit at the same places).
  lidar: {
    name: 'Livox MID-360', where: 'in the head', mountSource: "Unitree's own robot file",
    parent: 'torso_link', xyz: [0.0472999018, 0, 0.67492878653], rpy: [0, 0.243124, 0],
    hFov: [-180, 180], vFov: [-7, 52],
    range: 40, blind: 0.1,
    colorTop: 2.5, // meters: the top of the height colors (the height of the room)
    light: 5, // this robot is dark, so it gets more light on the view's dark background
    sees: 'From the head, 1.7 m up, it sees the walls, the shelves and the top of the person. It looks ahead and up, so it misses the floor and low things near the robot.',
    fovText: 'It sees 360° around, from 7° below its flat plane to 52° above, and here it is tilted forward about 14°.',
    rangeText: 'Livox gives 40 m on dark surfaces (70 m on bright ones) and a 10 cm blind zone.',
    realPoints: 'The real MID-360 measures 200,000 points a second, in its own pattern that does not repeat.',
    sourceName: 'Livox MID-360 specs', sourceUrl: 'https://www.livoxtech.com/mid-360/specs',
  },
  // Camera view (assets/js/stereo.js). The model name and the mount come from the same h1 URDF: d435_left_imager_joint
  // (turned there so that z looks forward; here x does). It looks 50.8 degrees down.
  cameras: [{
    ...D435, id: 'head', label: 'Head', where: 'in the head, looking 51° down', mountSource: "Unitree's own robot file",
    parent: 'torso_link', xyz: [0.10848474394, 0.0175, 0.69317107367], rpy: [0, 0.886554, 0], light: 5,
    sees: 'It looks down at the floor in front of the feet, where the robot is about to step. Walk toward something and see it come into the pictures.',
  }],
  // The LiDAR mode's room, where it can walk (assets/js/move.js explains these).
  room: {
    view: { target: [0.75, 0.8, 0], dir: [-0.72, 0.4, 0.85], distance: 4.6 },
    speed: 0.6, turn: 1,
    walk: {
      length: 0.8, swing: 0.28, lift: 0.4, bend: -1,
      legs: [['left', 0], ['right', 0.5]].map(([leg, phase]) => ({ hip: `${leg}_hip_pitch`, knee: `${leg}_knee`, ankle: `${leg}_ankle`, phase })),
    },
  },
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  home: stand,
  joints: {
    left_hip_yaw: { group: 'Left leg', label: 'Hip twist', help: 'Turns the leg around its own length.' },
    left_hip_roll: { group: 'Left leg', label: 'Hip (side)', help: 'Swings the leg out to the side.' },
    left_hip_pitch: { group: 'Left leg', label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    left_knee: { group: 'Left leg', label: 'Knee', help: 'Bends the knee.' },
    left_ankle: { group: 'Left leg', label: 'Ankle', help: 'Tips the toes up and down.' },
    right_hip_yaw: { group: 'Right leg', label: 'Hip twist', help: 'Turns the leg around its own length.' },
    right_hip_roll: { group: 'Right leg', label: 'Hip (side)', help: 'Swings the leg out to the side.' },
    right_hip_pitch: { group: 'Right leg', label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    right_knee: { group: 'Right leg', label: 'Knee', help: 'Bends the knee.' },
    right_ankle: { group: 'Right leg', label: 'Ankle', help: 'Tips the toes up and down.' },
    torso: { group: 'Torso', label: 'Torso twist', help: 'Turns the upper body left and right.' },
    left_shoulder_pitch: { group: 'Left arm', label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
    left_shoulder_roll: { group: 'Left arm', label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
    left_shoulder_yaw: { group: 'Left arm', label: 'Upper arm twist', help: 'Turns the upper arm around its own length.' },
    left_elbow: { group: 'Left arm', label: 'Elbow', help: 'Bends the elbow. At 0 it is bent at a right angle.' },
    right_shoulder_pitch: { group: 'Right arm', label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
    right_shoulder_roll: { group: 'Right arm', label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
    right_shoulder_yaw: { group: 'Right arm', label: 'Upper arm twist', help: 'Turns the upper arm around its own length.' },
    right_elbow: { group: 'Right arm', label: 'Elbow', help: 'Bends the elbow. At 0 it is bent at a right angle.' },
  },
  linkLabels: {
    pelvis: 'pelvis', torso_link: 'torso',
    left_hip_yaw_link: 'left hip', left_hip_roll_link: 'left hip', left_hip_pitch_link: 'left thigh',
    left_knee_link: 'left shin', left_ankle_link: 'left foot',
    right_hip_yaw_link: 'right hip', right_hip_roll_link: 'right hip', right_hip_pitch_link: 'right thigh',
    right_knee_link: 'right shin', right_ankle_link: 'right foot',
    left_shoulder_pitch_link: 'left shoulder', left_shoulder_roll_link: 'left shoulder',
    left_shoulder_yaw_link: 'left upper arm', left_elbow_link: 'left forearm',
    right_shoulder_pitch_link: 'right shoulder', right_shoulder_roll_link: 'right shoulder',
    right_shoulder_yaw_link: 'right upper arm', right_elbow_link: 'right forearm',
  },
  collision: { voxel: 0.005, floor: 'start', floorMargin: 0.03 },
  floorName: 'floor',
  presets: [
    { id: 'wave', label: 'Wave', values: wave },
    { id: 'tpose', label: 'Arms out', values: { left_shoulder_roll: 1.5, right_shoulder_roll: -1.5, left_elbow: 1.57, right_elbow: 1.57 } },
    { id: 'reach', label: 'Reach forward', values: { left_shoulder_pitch: -1.5, right_shoulder_pitch: -1.5, left_elbow: 1.57, right_elbow: 1.57 } },
    { id: 'kick', label: 'Knee up', values: { ...stand, left_hip_pitch: -1.0, left_knee: 1.5, left_ankle: -0.3, torso: 0.3 } },
  ],
  // Play motion: wave hello (the forearm swings side to side), then the other poses.
  motion: ['wave', ...repeat([{ ...wave, right_shoulder_yaw: -1.25 }, { ...wave, right_shoulder_yaw: -1.85 }], 3), 'wave',
    'home', 'tpose', 'home', 'reach', 'home', 'kick', 'home'],
};
