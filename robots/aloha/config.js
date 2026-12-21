// ALOHA 2: two arms that face each other across a table. Values are radians (meters for the grippers).
// Each arm has 6 joints and a gripper. In the left arm, left_left_finger is the gripper slider and the
// second finger follows it. The same holds for the right arm.
import { repeat } from '../../assets/js/motion.js';

const side = (s, v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [`${s}_${k}`, x]));
const both = (v) => ({ ...side('left', v), ...side('right', v) });
// The "neutral_pose" keyframe of the MuJoCo Menagerie model, with the grippers half open.
const rest = both({ shoulder: -0.96, elbow: 1.16, wrist_angle: -0.3, left_finger: 0.02 });
// Both grippers meet in the middle of the table, as in a hand over.
const meet = both({ shoulder: -0.4, elbow: 0.55, wrist_angle: 0.0, left_finger: 0.035 });
const pick = both({ waist: 0.45, shoulder: 0.2, elbow: 0.35, wrist_angle: 1.0, left_finger: 0.037 });

const arm = (s, name) => side(s, {
  waist: { group: name, label: 'Waist', help: 'Turns the whole arm around the vertical axis.' },
  shoulder: { group: name, label: 'Shoulder', help: 'Tilts the upper arm forward and back.' },
  elbow: { group: name, label: 'Elbow', help: 'Bends the elbow.' },
  forearm_roll: { group: name, label: 'Forearm twist', help: 'Spins the forearm around its own length.' },
  wrist_angle: { group: name, label: 'Wrist', help: 'Tips the gripper up and down.' },
  wrist_rotate: { group: name, label: 'Wrist twist', help: 'Spins the gripper around its long axis.' },
  left_finger: { group: name, label: 'Gripper', help: 'Slides both fingers open and closed.' },
});
const labels = (s) => side(s, {
  base_link: `${s} base`, shoulder_link: `${s} shoulder`, upper_arm_link: `${s} upper arm`,
  upper_forearm_link: `${s} forearm`, lower_forearm_link: `${s} forearm`, wrist_link: `${s} wrist`,
  gripper_link: `${s} gripper`, left_finger_link: `${s} gripper finger`, right_finger_link: `${s} gripper finger`,
});

export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'left_gripper_link', tipText: 'the end of the left wrist, where the gripper is mounted' },
  urdf: '../../assets/robots/aloha/aloha.urdf',
  dofText: '12 DOF + 2 grippers',
  meshColors: true,
  viewDir: [0.25, 0.75, 1],
  home: rest,
  joints: { ...arm('left', 'Left arm'), ...arm('right', 'Right arm') },
  linkLabels: { ...labels('left'), ...labels('right') },
  collision: {
    voxel: 0.004, floor: 'start', floorMargin: 0.01,
    ignore: [['left_left_finger_link', 'left_right_finger_link'], ['right_left_finger_link', 'right_right_finger_link']],
  },
  floorName: 'table',
  presets: [
    { id: 'meet', label: 'Hand over', values: meet },
    { id: 'pick', label: 'Pick from table', values: pick },
    { id: 'turn', label: 'Turn to the side', values: { ...rest, left_waist: 0.9, right_waist: 0.9, left_shoulder: -0.2, right_shoulder: -0.2, left_elbow: 0.4, right_elbow: 0.4 } },
    { id: 'tall', label: 'Stand tall', values: both({ shoulder: 0, elbow: -1.5, wrist_angle: 0, left_finger: 0.01 }) },
  ],
  // Play motion: both arms reach to the middle, the grippers close and open as if passing a cup,
  // then both arms pick from the table and come back.
  motion: [
    'meet', ...repeat([{ ...meet, left_left_finger: 0.01 }, { ...meet, left_left_finger: 0.035, right_left_finger: 0.01 }], 1), 'meet', 'home',
    'pick', 'home', 'turn', 'home',
  ],
};
