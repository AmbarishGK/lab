// Hello Robot Stretch 3: a mobile robot with a lift, a telescoping arm, a wrist with a gripper, and a
// head with cameras. Values are meters for the lift, the arm and the gripper, and radians for the rest.
// The arrow buttons move the base; the wheels are fixed to it in this model, so they do not turn.
import { repeat } from '../../assets/js/motion.js';
import { D435, D405 } from '../../assets/js/camera-models.js';

// Lift half way up, arm in, gripper a little open.
const rest = { joint_lift: 0.55, joint_gripper_slide: 0.01 };
// Arm out over a table, wrist pointing down, gripper open, head looking at the gripper.
const reach = { joint_lift: 0.75, joint_arm_l3: 0.12, joint_wrist_pitch: -1.2, joint_gripper_slide: 0.035, joint_head_pan: -1.57, joint_head_tilt: -0.6 };
const floor = { joint_lift: 0.15, joint_arm_l3: 0.1, joint_wrist_pitch: -1.4, joint_gripper_slide: 0.035, joint_head_pan: -1.57, joint_head_tilt: -1.0 };

export default {
  // Reach view (assets/js/reach.js): the link whose position is recorded.
  reach: { tip: 'link_SG3_gripper_body' },
  // Drag the hand (assets/js/drag-hand.js): the point between the fingers, in meters from that link.
  hands: [{ link: 'link_SG3_gripper_body', at: [0, 0, 0.225] }],
  urdf: '../../assets/robots/stretch3/stretch3.urdf',
  // The LiDAR (assets/js/lidar.js). Hello Robot's hardware overview lists a Slamtec RPLIDAR A1
  // 2D lidar on the mobile base, 0.15 to 12 m, 1 degree apart
  // (https://docs-arch.hello-robot.com/0.3/getting_started/stretch_hardware_overview/, checked 2026-12-22;
  // the same numbers are on https://www.slamtec.com/en/Lidar/A1Spec).
  // Mount: joint_laser in Hello Robot's stretch_urdf (SE3 model): on top of the base, 16.6 cm up, turned around.
  // The lab's Stretch base frame matches that file (the wheels sit at the same places).
  lidar: {
    name: 'Slamtec RPLIDAR A1', where: 'on top of the base', mountSource: "Hello Robot's own robot file",
    parent: 'base_link', xyz: [0.004, 0, 0.1664], rpy: [0, 0, 3.1416],
    // A 2D LiDAR: one flat ring of rays, 1 degree apart.
    hFov: [-180, 180], vFov: [0, 0],
    range: 12, blind: 0.15,
    light: 3, // this robot has dark parts, so it gets more light on the view's dark background
    sees: 'This is a 2D LiDAR: it sees one flat ring, 16.6 cm above the floor, and nothing above or below. So it draws the outline of the walls and of the legs around it, like a map, and not a full 3D cloud.',
    fovText: 'It is a 2D LiDAR: one flat ring, 360° around.',
    rangeText: 'Hello Robot gives 0.15 to 12 m, with rays 1° apart.',
    sourceName: 'Stretch hardware overview', sourceUrl: 'https://docs-arch.hello-robot.com/0.3/getting_started/stretch_hardware_overview/',
  },
  // Camera view (assets/js/stereo.js). Hello Robot's Stretch 3 hardware guide lists a RealSense D435if on the head
  // and a D405 on the gripper (https://docs-arch.hello-robot.com/0.3/hardware/hardware_guide_stretch_3/, checked 2026-12-23).
  // Mounts: camera_link and gripper_camera_link in Hello Robot's stretch_urdf (SE3 model, sg3 tool), the left camera of each pair.
  // The head camera is mounted on its side, so its two cameras sit one above the other and its picture is tall.
  cameras: [
    {
      ...D435, id: 'head', label: 'Head', names: ['Upper camera', 'Lower camera'],
      name: 'RealSense D435if', where: 'on the head, turned on its side', mountSource: "Hello Robot's own robot file",
      parent: 'link_head_tilt', xyz: [0.0406, 0.0053, 0.0307], rpy: [0, 0, 0], roll: -90, view: [58, 87], pixels: 480, light: 3,
      sees: 'Move <strong>Head turn</strong> and <strong>Head (up/down)</strong> to look around the room. This camera is mounted on its side, so its two cameras sit one above the other.',
      fovText: 'It sees 58° across and 87° up and down here, with 5 cm between its two cameras.',
    },
    {
      ...D405, id: 'gripper', label: 'Gripper', where: 'above the gripper, looking at the finger tips', mountSource: "Hello Robot's own robot file",
      parent: 'link_SG3_gripper_body', xyz: [0.009, 0.06294, 0.0564], rpy: [0, -1.3963, -1.5708], light: 3,
      sees: 'It looks at the finger tips from close by. Move <strong>Gripper</strong> and see the fingers come together in the depth picture.',
    },
  ],
  // The LiDAR mode's room, where it can roll (assets/js/move.js explains these).
  room: {
    view: { target: [0.75, 0.55, 0], dir: [-0.72, 0.5, 0.85], distance: 4.2 },
    speed: 0.4, turn: 0.9,
  },
  dofText: '7 DOF + gripper',
  meshColors: true,
  viewDir: [0.6, 0.45, 1],
  home: rest,
  joints: {
    joint_lift: { group: 'Lift and arm', label: 'Lift', help: 'Moves the arm up and down the mast. 0 is the bottom, 1.1 m is the top.' },
    joint_arm_l3: { group: 'Lift and arm', label: 'Arm out', help: 'Slides the arm out to the side. Four sections slide out together, up to 52 cm in all.' },
    joint_wrist_yaw: { group: 'Wrist and gripper', label: 'Wrist turn', help: 'Turns the wrist left and right at the end of the arm.' },
    joint_wrist_pitch: { group: 'Wrist and gripper', label: 'Wrist (up/down)', help: 'Tips the gripper up and down.' },
    joint_wrist_roll: { group: 'Wrist and gripper', label: 'Wrist twist', help: 'Turns the gripper around its own length.' },
    joint_gripper_slide: { group: 'Wrist and gripper', label: 'Gripper', help: 'Opens and closes the two fingers. Both fingers move together.' },
    joint_head_pan: { group: 'Head', label: 'Head turn', help: 'Turns the camera head left and right.' },
    joint_head_tilt: { group: 'Head', label: 'Head (up/down)', help: 'Tips the camera head up and down.' },
  },
  linkLabels: {
    base_link: 'base', link_right_wheel: 'wheel', link_left_wheel: 'wheel', link_lift: 'lift',
    link_arm_l3: 'arm', link_arm_l2: 'arm', link_arm_l1: 'arm', link_arm_l0: 'arm',
    link_wrist_yaw: 'wrist', link_DW3_wrist_pitch: 'wrist', link_SG3_gripper_body: 'gripper',
    link_gripper_slider: 'gripper', link_gripper_finger_left: 'left gripper finger', link_gripper_finger_right: 'right gripper finger',
    link_head_pan: 'head', link_head_tilt: 'head', link_SE3_head_nav_cam: 'head camera',
  },
  collision: {
    voxel: 0.005, floor: 'start', floorMargin: 0.01,
    // These parts touch in every pose: the arm sections slide inside each other, the fingers sit in
    // the gripper body, and the small camera sits on the head. The two rubber finger tips press
    // together when the gripper closes all the way.
    ignore: [
      ['link_arm_l3', 'link_arm_l1'], ['link_arm_l3', 'link_arm_l0'], ['link_arm_l2', 'link_arm_l0'],
      ['link_SG3_gripper_body', 'link_gripper_finger_left'], ['link_SG3_gripper_body', 'link_gripper_finger_right'],
      ['link_gripper_finger_left', 'link_gripper_finger_right'],
      ['link_head_pan', 'link_SE3_head_nav_cam'],
    ],
  },
  floorName: 'floor',
  presets: [
    { id: 'reach', label: 'Reach a table', values: reach },
    { id: 'floor', label: 'Pick from the floor', values: floor },
    { id: 'tall', label: 'Lift to the top', values: { joint_lift: 1.1, joint_arm_l3: 0.06, joint_head_tilt: 0.3 } },
    { id: 'look', label: 'Look around', values: { ...rest, joint_head_pan: 0.8, joint_head_tilt: -0.3 } },
  ],
  // Play motion: reach out over a table and open and close the gripper, then reach for the floor.
  motion: [
    'reach', ...repeat([{ ...reach, joint_gripper_slide: 0 }, { ...reach, joint_gripper_slide: 0.035 }], 2), 'reach', 'home',
    'floor', 'home', 'tall', 'home', 'look', 'home',
  ],
};
