// TurtleBot 4 (the standard one): a small robot for learning, on two driven wheels and a ball that slides at the front.
// The two sliders are its wheels, in radians. The LiDAR mode and the Camera mode have a room to drive in.
import { OAK_D_PRO } from '../../assets/js/camera-models.js';

const HALF = Math.PI / 2; // a quarter turn of a wheel
const forward = { left_wheel_joint: HALF, right_wheel_joint: HALF };
const turnLeft = { left_wheel_joint: -HALF, right_wheel_joint: HALF };
const turnRight = { left_wheel_joint: HALF, right_wheel_joint: -HALF };

export default {
  urdf: '../../assets/robots/turtlebot4/turtlebot4.urdf',
  // The LiDAR (assets/js/lidar.js). The TurtleBot 4 user manual lists an RPLIDAR A1M8, "a 360 degree Laser Range Scanner
  // with a 12m range" (https://turtlebot.github.io/turtlebot4-user-manual/overview/features.html, checked 2026-12-24).
  // Range, blind zone and 1 degree steps: https://www.slamtec.com/en/Lidar/A1Spec, as on the Stretch 3 page.
  // Mount: rplidar_joint in the maker's turtlebot4.urdf.xacro. The lab's model has that same link.
  lidar: {
    name: 'Slamtec RPLIDAR A1', where: 'on top of the shell, under the plate', mountSource: "the maker's own robot file",
    parent: 'rplidar_link', xyz: [0, 0, 0], rpy: [0, 0, 0],
    hFov: [-180, 180], vFov: [0, 0],
    range: 12, blind: 0.15,
    light: 3, // this robot has dark parts, so it gets more light on the view's dark background
    sees: 'This is a 2D LiDAR: it sees one flat ring, 19 cm above the floor, and nothing above or below. So a table is only its four legs to this robot.',
    fovText: 'It is a 2D LiDAR: one flat ring, 360° around.',
    rangeText: 'Slamtec gives 0.15 to 12 m, with rays about 1° apart. The four posts and the camera holder are closer than 15 cm, so they leave no dots, only empty strips behind them.',
    sourceName: 'TurtleBot 4 user manual', sourceUrl: 'https://turtlebot.github.io/turtlebot4-user-manual/overview/features.html',
  },
  // Camera view (assets/js/stereo.js). The same manual lists an OAK-D-Pro on the standard TurtleBot 4.
  // Mount: oakd_link and its left camera frame, 3.75 cm to the left, in the maker's oakd.urdf.xacro.
  cameras: [{
    ...OAK_D_PRO, id: 'front', label: 'Front', where: 'above the LiDAR, looking forward', mountSource: "the maker's own robot file",
    parent: 'oakd_link', xyz: [0, 0.0375, 0], rpy: [0, 0, 0], light: 3,
    sees: 'It looks forward from 24 cm above the floor. Drive to the table and see how the camera finds the table top that the flat LiDAR misses.',
  }],
  room: {
    view: { target: [0.7, 0.35, 0], dir: [-0.8, 0.55, 0.8], distance: 3.3 },
    speed: 0.3, turn: 1,
    // Places and size of the wheels: create3.urdf.xacro and wheel.urdf.xacro (23.3 cm apart, 3.575 cm radius).
    drive: {
      kind: 'plain', radius: 0.03575,
      wheels: [{ roll: 'left_wheel_joint', x: 0, y: 0.1165 }, { roll: 'right_wheel_joint', x: 0, y: -0.1165 }],
    },
  },
  dofText: '2 wheels',
  meshColors: true,
  viewDir: [0.9, 0.55, 0.9],
  joints: {
    left_wheel_joint: { group: 'Wheels', label: 'Left wheel', help: 'Rolls the left wheel. A positive angle rolls it forward.' },
    right_wheel_joint: { group: 'Wheels', label: 'Right wheel', help: 'Rolls the right wheel. A positive angle rolls it forward.' },
  },
  linkLabels: {
    base_link: 'base', bumper: 'bumper', left_wheel: 'left wheel', right_wheel: 'right wheel', shell_link: 'shell',
    rplidar_link: 'LiDAR', oakd_camera_bracket: 'camera bracket', oakd_link: 'camera',
  },
  collision: { voxel: 0.005, floor: 'start', floorMargin: 0.01, ignore: [] },
  floorName: 'floor',
  presets: [
    { id: 'forward', label: 'Wheels forward', values: forward },
    { id: 'left', label: 'Wheels for a left turn', values: turnLeft },
    { id: 'right', label: 'Wheels for a right turn', values: turnRight },
  ],
};
