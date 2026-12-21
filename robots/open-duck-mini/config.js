// Open Duck Mini v2 (the MJCF model in the Open_Duck_Mini repository): joint text, start pose and presets.
// Values are radians. The body is held still in the air (a fixed base); the legs, neck and head move.
import { repeat } from '../../assets/js/motion.js';

// Steps on the spot: the left foot lifts, then the right foot.
const stepLeft = { left_hip_pitch: -1.1, left_knee: 1.2, left_ankle: -0.1, right_hip_pitch: 0.2, right_knee: 1.0, right_ankle: -0.75 };
const stepRight = { right_hip_pitch: 1.1, right_knee: 1.2, right_ankle: -0.1, left_hip_pitch: -0.2, left_knee: 1.0, left_ankle: -0.75 };
const curious = { neck_pitch: 0.5, head_pitch: -0.5, head_roll: 0.35, left_antenna: 0.8, right_antenna: 0.8 };

export default {
  urdf: '../../assets/robots/open_duck_mini/open_duck_mini.urdf',
  meshColors: true,
  viewDir: [0.9, 0.4, 1],
  // The standing pose used in the Open Duck Mini v2 walking code: knees bent, head level.
  home: {
    left_hip_yaw: 0, left_hip_roll: 0.05, left_hip_pitch: -0.63, left_knee: 1.37, left_ankle: -0.78,
    right_hip_yaw: 0, right_hip_roll: -0.07, right_hip_pitch: 0.64, right_knee: 1.38, right_ankle: -0.8,
  },
  joints: {
    left_hip_yaw: { group: 'Left leg', label: 'Hip twist', help: 'Turns the leg around its own length, so the foot points in or out.' },
    left_hip_roll: { group: 'Left leg', label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    left_hip_pitch: { group: 'Left leg', label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    left_knee: { group: 'Left leg', label: 'Knee', help: 'Bends the knee.' },
    left_ankle: { group: 'Left leg', label: 'Ankle', help: 'Tips the foot up and down.' },
    right_hip_yaw: { group: 'Right leg', label: 'Hip twist', help: 'Turns the leg around its own length, so the foot points in or out.' },
    right_hip_roll: { group: 'Right leg', label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
    right_hip_pitch: { group: 'Right leg', label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
    right_knee: { group: 'Right leg', label: 'Knee', help: 'Bends the knee.' },
    right_ankle: { group: 'Right leg', label: 'Ankle', help: 'Tips the foot up and down.' },
    neck_pitch: { group: 'Neck and head', label: 'Neck (forward/back)', help: 'Leans the whole neck forward and back.' },
    head_pitch: { group: 'Neck and head', label: 'Head nod', help: 'Tips the head up and down.' },
    head_yaw: { group: 'Neck and head', label: 'Head turn', help: 'Turns the head left and right.' },
    head_roll: { group: 'Neck and head', label: 'Head tilt', help: 'Tilts the head to the side.' },
    left_antenna: { group: 'Neck and head', label: 'Left antenna', help: 'Swings the left antenna. A small hobby servo moves it.' },
    right_antenna: { group: 'Neck and head', label: 'Right antenna', help: 'Swings the right antenna. A small hobby servo moves it.' },
  },
  linkLabels: {
    base: 'body', hip_roll_assembly: 'left hip', left_roll_to_pitch_assembly: 'left hip',
    knee_and_ankle_assembly: 'left thigh', knee_and_ankle_assembly_2: 'left lower leg', foot_assembly: 'left foot',
    hip_roll_assembly_2: 'right hip', right_roll_to_pitch_assembly: 'right hip',
    knee_and_ankle_assembly_3: 'right thigh', knee_and_ankle_assembly_4: 'right lower leg', foot_assembly_2: 'right foot',
    neck_pitch_assembly: 'neck', head_pitch_to_yaw: 'top of the neck', neck_yaw_assembly: 'head', head_assembly: 'head',
    left_antenna_holder: 'left antenna', right_antenna_holder: 'right antenna',
  },
  // The same pairs the MJCF model leaves out of its contacts: parts that sit inside each other by design.
  collision: {
    voxel: 0.003, floor: 'start', floorMargin: 0.01,
    ignore: [
      ['base', 'left_roll_to_pitch_assembly'], ['base', 'right_roll_to_pitch_assembly'],
      ['base', 'hip_roll_assembly'], ['base', 'hip_roll_assembly_2'],
      ['head_pitch_to_yaw', 'head_assembly'], ['neck_pitch_assembly', 'neck_yaw_assembly'],
    ],
  },
  // It stands on the floor (the page says "floor" too), so collision messages say floor, not table.
  floorName: 'floor',
  presets: [
    { id: 'step', label: 'Take a step', values: stepLeft },
    { id: 'tuck', label: 'Tuck legs', values: { left_hip_pitch: -1.22, left_knee: 1.57, left_ankle: -0.35, right_hip_pitch: 1.22, right_knee: 1.57, right_ankle: -0.35 } },
    { id: 'look', label: 'Look around', values: { head_yaw: 1.0, head_pitch: 0.3 } },
    { id: 'curious', label: 'Curious', values: curious },
    { id: 'antennas', label: 'Antennas', values: { left_antenna: 1.2, right_antenna: -1.2 } },
  ],
  // Play motion: step on the spot, look left and right, then tilt the head and wiggle the antennas.
  motion: [
    ...repeat([stepLeft, stepRight], 3, 450, 60), 'home',
    ...repeat([{ head_yaw: 1.0 }, { head_yaw: -1.0 }], 1, 800, 300), 'home',
    'curious', ...repeat([{ ...curious, left_antenna: 0.2, right_antenna: 1.2 }, { ...curious, left_antenna: 1.2, right_antenna: 0.2 }], 2), 'curious',
    'home', 'tuck', 'home',
  ],
};
