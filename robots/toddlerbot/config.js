// ToddlerBot 2XC by Stanford University (from MuJoCo Menagerie): joint text, start pose, presets and motion. Values are radians.
// The body is held still in the air (a fixed base). Many joints turn through a pair of gears: the slider is the gear that
// moves the part ("driven"), and the small gear on the motor turns with it.
import { repeat } from '../../assets/js/motion.js';

const arm = (s, name) => ({
  [`${s}_shoulder_pitch`]: { group: name, label: 'Shoulder (forward/back)', help: 'Swings the arm forward and back.' },
  [`${s}_shoulder_roll`]: { group: name, label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
  [`${s}_shoulder_yaw_driven`]: { group: name, label: 'Upper arm twist', help: 'Turns the arm around its own length.' },
  [`${s}_elbow_roll`]: { group: name, label: 'Elbow', help: 'Bends the elbow.' },
  [`${s}_elbow_yaw_driven`]: { group: name, label: 'Forearm twist', help: 'Turns the forearm around its own length.' },
  [`${s}_wrist_pitch_driven`]: { group: name, label: 'Wrist bend', help: 'Bends the wrist.' },
  [`${s}_wrist_roll`]: { group: name, label: 'Wrist tilt', help: 'Tilts the hand to the side.' },
});
const leg = (s, name) => ({
  [`${s}_hip_pitch`]: { group: name, label: 'Hip (forward/back)', help: 'Swings the leg forward and back.' },
  [`${s}_hip_roll`]: { group: name, label: 'Hip (side)', help: 'Swings the leg out to the side and back in.' },
  [`${s}_hip_yaw_driven`]: { group: name, label: 'Hip twist', help: 'Turns the leg, so the foot points in or out.' },
  [`${s}_knee`]: { group: name, label: 'Knee', help: 'Bends the knee.' },
  [`${s}_ankle_pitch`]: { group: name, label: 'Ankle (up/down)', help: 'Tips the toes up and down.' },
  [`${s}_ankle_roll`]: { group: name, label: 'Ankle (side)', help: 'Rolls the foot onto its inner or outer edge.' },
});
// These joints turn the other way on the right side. The poses below are written with the signs of the left side.
const MIRROR = ['shoulder_pitch', 'shoulder_yaw_driven', 'elbow_yaw_driven', 'wrist_pitch_driven', 'hip_pitch', 'knee', 'ankle_pitch'];
const side = (s, values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [`${s}_${k}`, s === 'right' && MIRROR.includes(k) ? -v : v]));
const both = (values) => ({ ...side('left', values), ...side('right', values) });
const label = (s) => ({
  [`${s}_shoulder_pitch_link`]: `${s} shoulder`, [`${s}_shoulder_roll_link`]: `${s} shoulder`, [`${s}_shoulder_gear_drive`]: `${s} shoulder gear`, [`${s}_shoulder_yaw_link`]: `${s} upper arm`,
  [`${s}_elbow_roll_link`]: `${s} elbow`, [`${s}_elbow_gear_drive`]: `${s} elbow gear`, [`${s}_elbow_yaw_link`]: `${s} forearm`,
  [`${s}_wrist_pitch_link`]: `${s} wrist`, [`${s}_wrist_gear_drive`]: `${s} wrist gear`, [`${s}_hand`]: `${s} hand`,
  [`${s}_hip_pitch_link`]: `${s} hip`, [`${s}_hip_roll_link`]: `${s} hip`, [`${s}_hip_yaw_link`]: `${s} thigh`, [`${s}_hip_yaw_gear_drive`]: `${s} hip gear`,
  [`${s}_knee_link`]: `${s} lower leg`, [`${s}_ankle_pitch_link`]: `${s} ankle`, [`${s}_ankle_roll_link`]: `${s} foot`,
});

// The "home" pose of the MuJoCo Menagerie model: knees a little bent, forearms in front of the body.
const legs = { hip_pitch: -0.0913, knee: -0.3808, ankle_pitch: -0.2895 };
const hands = { shoulder_pitch: 0.1745, shoulder_roll: 0.0873, shoulder_yaw_driven: -1.5708, elbow_roll: -0.5236, elbow_yaw_driven: 1.5708, wrist_pitch_driven: 1.2217 };
const stand = both({ ...legs, ...hands });
const lift = { hip_pitch: -0.8, knee: -1.3, ankle_pitch: -0.5 };
const stepLeft = { ...stand, ...side('left', lift) };
const stepRight = { ...stand, ...side('right', lift) };
const wave = { ...stand, ...side('left', { shoulder_pitch: 0, shoulder_roll: 1.4, shoulder_yaw_driven: 0, elbow_roll: 1.2, elbow_yaw_driven: 0, wrist_pitch_driven: 0 }) };

export default {
  urdf: '../../assets/robots/toddlerbot/toddlerbot.urdf',
  meshColors: true,
  viewDir: [1, 0.3, 0.7],
  home: stand,
  dofText: '30 DOF',
  joints: {
    neck_yaw_driven: { group: 'Head and waist', label: 'Head turn', help: 'Turns the head left and right.' },
    neck_pitch: { group: 'Head and waist', label: 'Head nod', help: 'Tips the head up and down.' },
    waist_yaw: { group: 'Head and waist', label: 'Waist turn', help: 'Turns the hips and legs under the body.' },
    waist_roll: { group: 'Head and waist', label: 'Waist lean', help: 'Swings the hips and legs to the side.' },
    ...arm('left', 'Left arm'), ...arm('right', 'Right arm'), ...leg('left', 'Left leg'), ...leg('right', 'Right leg'),
  },
  linkLabels: {
    torso: 'body', head: 'head', neck_yaw_gear_drive: 'neck gear', neck_yaw_link: 'neck', neck_pitch_plate: 'neck', neck_rod: 'neck rod', neck_rod_2: 'neck rod',
    waist_gears: 'waist', pelvis_link: 'hips', waist_gear_drive: 'waist gear', waist_gear_drive_2: 'waist gear', ...label('left'), ...label('right'),
  },
  // The gears and the neck's rods touch the parts they turn.
  collision: {
    voxel: 0.003, floor: 'start', floorMargin: 0.02,
    ignore: [
      ['neck_yaw_gear_drive', 'neck_yaw_link'], ...['neck_rod', 'neck_rod_2'].flatMap((rod) => [['neck_yaw_link', rod], ['head', rod]]),
      ['waist_gears', 'waist_gear_drive'], ['waist_gears', 'waist_gear_drive_2'],
      ...['left', 'right'].flatMap((s) => [
        [`${s}_hip_roll_link`, `${s}_hip_yaw_gear_drive`], [`${s}_shoulder_gear_drive`, `${s}_shoulder_yaw_link`],
        [`${s}_elbow_gear_drive`, `${s}_elbow_yaw_link`], [`${s}_elbow_yaw_link`, `${s}_wrist_gear_drive`],
      ]),
    ],
  },
  floorName: 'floor',
  presets: [
    { id: 'step', label: 'Take a step', values: stepLeft },
    { id: 'squat', label: 'Squat', values: { ...stand, ...both({ hip_pitch: -0.8, knee: -1.5, ankle_pitch: -0.7 }) } },
    { id: 'wave', label: 'Wave', values: wave },
    { id: 'look', label: 'Look around', values: { ...stand, neck_yaw_driven: 1, neck_pitch: 0.4 } },
    { id: 'wide', label: 'Arms out', values: { ...stand, ...both({ shoulder_pitch: 0, shoulder_roll: 1.4, shoulder_yaw_driven: 0, elbow_roll: 0, elbow_yaw_driven: 0, wrist_pitch_driven: 0 }) } },
  ],
  // Play motion: steps on the spot, look left and right, wave, then squat.
  motion: [
    ...repeat([stepLeft, stepRight], 3, 450, 60), 'home',
    ...repeat([{ ...stand, neck_yaw_driven: 1 }, { ...stand, neck_yaw_driven: -1 }], 1, 800, 300), 'home',
    'wave', ...repeat([{ ...wave, left_elbow_roll: 0.7 }, wave], 3), 'home', 'squat', 'home',
  ],
};
