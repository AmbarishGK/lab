// LeKiwi by SIGRobotics-UIUC: an SO-101 style arm on a base with three omni wheels. Values are radians.
// The arm uses the joints, limits and poses of the lab's SO-101 page. The Drive mode has a room to drive in.
import so101 from '../so101/config.js';

const wheel = (name) => ({ group: 'Wheels', label: `${name} wheel`, help: `Rolls the ${name.toLowerCase()} wheel. When all three turn the same way, the robot spins.` });
// The same names as on the SO-101 page, with "arm_" in front.
const arm = (values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [`arm_${k}`, v]));
const poses = Object.fromEntries(so101.presets.map((p) => [p.id, arm(p.values)]));

export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'gripper' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'gripper', at: [0.008, 0.042, -0.088] }],
  urdf: '../../assets/robots/lekiwi/lekiwi.urdf',
  // The Drive mode's room (assets/js/room.js).
  room: {
    view: { target: [0.55, 0.3, 0], dir: [-0.8, 0.5, 0.8], distance: 2.6 },
    speed: 0.3, turn: 1,
    // Places of the wheels: the maker's own URDF. Each one is a third of a turn from the next.
    drive: {
      kind: 'omni', radius: 0.0508,
      wheels: [
        { roll: 'left_wheel', x: 0.0491, y: 0.0862, faces: -Math.PI / 6 },
        { roll: 'right_wheel', x: 0.0505, y: -0.0863, faces: -Math.PI * 5 / 6 },
        { roll: 'back_wheel', x: -0.1192, y: -0.0006, faces: Math.PI / 2 },
      ],
    },
  },
  dofText: '3 wheels + 5 DOF arm + gripper',
  meshColors: true,
  viewDir: [0.8, 0.55, 1],
  joints: {
    left_wheel: wheel('Left'), right_wheel: wheel('Right'), back_wheel: wheel('Back'),
    ...arm(Object.fromEntries(Object.entries(so101.joints).map(([k, j]) => [k, { group: 'Arm', ...j }]))),
  },
  linkLabels: {
    base: 'base', left_wheel: 'left wheel', right_wheel: 'right wheel', back_wheel: 'back wheel',
    shoulder: 'shoulder', upper_arm: 'upper arm', lower_arm: 'lower arm', wrist: 'wrist', gripper: 'gripper', moving_jaw: 'moving jaw',
  },
  collision: { voxel: 0.004, floor: 'start', floorMargin: 0.01 },
  floorName: 'floor',
  presets: [
    { id: 'rest', label: 'Rest', values: poses.rest },
    { id: 'reach', label: 'Reach forward', values: poses.reach },
    { id: 'pick', label: 'Pick from the floor', values: { arm_shoulder_lift: 0.6, arm_elbow_flex: 0.3, arm_wrist_flex: 0.7, arm_gripper: 1 } },
  ],
};
