// Unitree G1 (29 joints, the version in MuJoCo Menagerie): joint text, start pose and presets.
// Values are radians. The pelvis is held still in the air (a fixed base); the legs and the upper body move.
// In the LiDAR mode the arrow buttons move the whole robot.
import { repeat } from '../../assets/js/motion.js';
import { D435 } from '../../assets/js/camera-models.js';

const stand = {
  left_shoulder_pitch_joint: 0.2, left_shoulder_roll_joint: 0.2, left_elbow_joint: 1.28,
  right_shoulder_pitch_joint: 0.2, right_shoulder_roll_joint: -0.2, right_elbow_joint: 1.28,
};

const wave = { ...stand, right_shoulder_pitch_joint: 0, right_shoulder_roll_joint: -1.4, right_shoulder_yaw_joint: -1.5, right_elbow_joint: 0 };

export default {
  urdf: '../../assets/robots/g1/g1.urdf',
  // The LiDAR (assets/js/lidar.js). Unitree's G1 developer guide says it is a Livox MID-360 in the head
  // (https://support.unitree.com/home/en/G1_developer/lidar_Instructions, checked 2026-12-23).
  // Mount: the mid360_joint in Unitree's g1_29dof_rev_1_0.urdf (unitree_ros, robots/g1_description), the same
  // version as the lab's model: upside down (roll 180 degrees), so it looks down and around. Older files that
  // Unitree's README marks as deprecated had it the right way up. A real G1 was looked at too: it faces down.
  // The lab's torso frame matches that file (the shoulder joints sit at the same places).
  // Numbers from https://www.livoxtech.com/mid-360/specs.
  lidar: {
    name: 'Livox MID-360', where: 'in the head, upside down', mountSource: "Unitree's own robot file",
    parent: 'torso_link', xyz: [0.0002835, 0.00003, 0.428434], rpy: [Math.PI, 0.0511207, 0],
    hFov: [-180, 180], vFov: [-7, 52],
    range: 40, blind: 0.1,
    colorTop: 1.8, // meters: the top of the height colors. It does not see much higher in this room.
    sees: 'It hangs upside down in the head, 1.3 m up, so it looks down and all around: it sees the floor from about 1 m away, the furniture and the person, but not the top of the walls.',
    fovText: 'It sees 360° around, from 7° on one side of its flat plane to 52° on the other. Upside down, that is from 7° above to 52° below, tilted about 3°.',
    rangeText: 'Livox gives 40 m on dark surfaces (70 m on bright ones) and a 10 cm blind zone.',
    realPoints: 'The real MID-360 measures 200,000 points a second, in its own pattern that does not repeat.',
    sourceName: 'Livox MID-360 specs', sourceUrl: 'https://www.livoxtech.com/mid-360/specs',
  },
  // The LiDAR mode's room, where it can walk (assets/js/move.js explains these).
  room: {
    view: { target: [0.75, 0.65, 0], dir: [-0.72, 0.4, 0.85], distance: 4.2 },
    speed: 0.5, turn: 1,
    walk: {
      length: 0.63, swing: 0.28, lift: 0.4, bend: -1,
      legs: [['left', 0], ['right', 0.5]].map(([leg, phase]) => ({ hip: `${leg}_hip_pitch_joint`, knee: `${leg}_knee_joint`, ankle: `${leg}_ankle_pitch_joint`, phase })),
    },
  },
  // Camera view (assets/js/stereo.js). Unitree lists "Depth Camera + 3D LiDAR" for the G1 (https://unitree.com/g1/, checked
  // 2026-12-23). The model name and the mount come from Unitree's g1_29dof_rev_1_0.urdf (unitree_ros): d435_joint, 47.6 degrees
  // down. It is 17.5 mm to the left of the middle, which is where a D435 has its left camera.
  cameras: [{
    ...D435, id: 'head', label: 'Head', where: 'in the head, looking 48° down', mountSource: "Unitree's own robot file",
    parent: 'torso_link', xyz: [0.0576235, 0.01753, 0.42987], rpy: [0, 0.8307767239, 0], light: 2,
    sees: 'It looks down at the floor in front of the feet and at its own hands. Press <strong>Reach forward</strong> and see the hands come into the pictures.',
  }],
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
