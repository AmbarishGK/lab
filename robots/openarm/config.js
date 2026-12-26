// OpenArm 2.0 by Enactic: two arms on a stand. Values are radians.
// Each arm has 7 joints and a gripper. One slider moves both fingers of a gripper.
import { repeat } from '../../assets/js/motion.js';
import { ZED_MINI } from '../../assets/js/camera-models.js';
import { DESK_SHAPES, TABLE } from '../../assets/js/room-table.js';

const side = (s, v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [`openarm_${s}_${k}`, x]));
// The right arm is a mirror picture of the left one: these joints turn the other way there.
const MIRROR = ['joint1', 'joint2', 'joint3', 'joint5', 'joint6', 'joint7', 'finger_joint1'];
const both = (v) => ({ ...side('left', v), ...side('right', Object.fromEntries(Object.entries(v).map(([k, x]) => [k, MIRROR.includes(k) ? -x : x]))) });
const forward = both({ joint1: -0.35, joint4: 1.5, joint6: 0.2, finger_joint1: 0.4 });
const wave = side('left', { joint2: -1.5, joint3: -1.5, joint4: 1.6 });

const arm = (s, name) => side(s, {
  joint1: { group: name, label: 'Shoulder (forward/back)', help: 'Swings the whole arm forward and back.' },
  joint2: { group: name, label: 'Shoulder (side)', help: 'Lifts the arm out to the side.' },
  joint3: { group: name, label: 'Upper arm twist', help: 'Turns the arm around its own length.' },
  joint4: { group: name, label: 'Elbow', help: 'Bends the elbow.' },
  joint5: { group: name, label: 'Forearm twist', help: 'Turns the forearm around its own length.' },
  joint6: { group: name, label: 'Wrist (forward/back)', help: 'Tips the gripper forward and back.' },
  joint7: { group: name, label: 'Wrist (side)', help: 'Tips the gripper to the side.' },
  finger_joint1: { group: name, label: 'Gripper', help: 'Opens and closes both fingers.' },
});
const labels = (s) => side(s, {
  base_link: `${s} shoulder`, link1: `${s} shoulder`, link2: `${s} upper arm`, link3: `${s} upper arm`, link4: `${s} forearm`, link5: `${s} forearm`,
  link6: `${s} wrist`, ee_base_link: `${s} gripper`, ee_link1: `${s} gripper finger`, ee_link2: `${s} gripper finger`, camera_base_link: `${s} wrist camera`,
});

export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'openarm_left_ee_base_link', tipText: 'the left gripper, where it joins the wrist' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [
    { link: 'openarm_left_ee_base_link', at: [0, 0, -0.15], name: 'Left hand' },
    { link: 'openarm_right_ee_base_link', at: [0, 0, -0.15], name: 'Right hand' },
  ],
  urdf: '../../assets/robots/openarm/openarm.urdf',
  meshColors: true,
  viewDir: [0.9, 0.35, 0.8],
  // Camera view (assets/js/stereo.js). The maker's standard set of two arms (preset v2/default_bimanual in openarm_description)
  // has a Stereolabs ZED Mini on top of the body, looking down at the table. Its place is from that robot file.
  cameras: [{
    ...ZED_MINI, id: 'body', label: 'Body', where: 'on top of the body, looking down', mountSource: "the maker's own robot file",
    parent: 'openarm_body_zed_camera_link', xyz: [0, 0.0315, 0.01325], rpy: [0, 0, 0], skip: ['openarm_body_zed_support_base_link'], light: 2,
    sees: 'It looks down at the table in front of the robot. Press <strong>Hands forward</strong> and see both grippers come into the pictures.',
  }],
  // Things on the table for the camera to see. The arms do not drive around, so there are no speeds.
  room: {
    size: TABLE, shapes: DESK_SHAPES,
    view: { target: [0.25, 0.4, 0], dir: [0.8, 0.5, 1], distance: 2.1 },
  },
  dofText: '14 DOF + 2 grippers',
  joints: { ...arm('left', 'Left arm'), ...arm('right', 'Right arm') },
  linkLabels: { openarm_body_link0: 'body', openarm_body_zed_support_base_link: 'camera holder', openarm_body_zed_camera_link: 'camera', ...labels('left'), ...labels('right') },
  collision: {
    voxel: 0.005, floor: 'start', floorMargin: 0.01,
    ignore: [
      ['openarm_body_link0', 'openarm_body_zed_support_base_link'],
      ...['left', 'right'].flatMap((s) => [[`openarm_${s}_ee_link1`, `openarm_${s}_ee_link2`], [`openarm_${s}_base_link`, 'openarm_body_zed_support_base_link']]),
    ],
  },
  floorName: 'table',
  presets: [
    { id: 'forward', label: 'Hands forward', values: forward },
    { id: 'wide', label: 'Arms wide', values: both({ joint2: -1.4 }) },
    { id: 'reach', label: 'Reach out', values: both({ joint1: -1.3, joint4: 0.4, finger_joint1: 0.5 }) },
    { id: 'wave', label: 'Wave', values: wave },
  ],
  // Play motion: close the grippers in front, reach out, lift the arms, then wave.
  motion: [
    'forward', { values: both({ joint1: -0.35, joint4: 1.5, joint6: 0.2, finger_joint1: 0.05 }) }, 'reach', 'forward', 'home', 'wide', 'home',
    'wave', ...repeat([{ ...wave, openarm_left_joint4: 1.1 }, wave], 2), 'home',
  ],
};
