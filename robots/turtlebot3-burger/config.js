// TurtleBot3 Burger by ROBOTIS: a very small robot for learning ROS, on two driven wheels and a ball at the back.
// The two sliders are its wheels, in radians. The LiDAR mode has a room to drive in.
const HALF = Math.PI / 2; // a quarter turn of a wheel

export default {
  urdf: '../../assets/robots/turtlebot3_burger/turtlebot3_burger.urdf',
  // The LiDAR (assets/js/lidar.js). ROBOTIS sells the Burger with the LDS-02 since 2022 (older ones have the LDS-01).
  // Range, ring and 1 degree steps: https://emanual.robotis.com/docs/en/platform/turtlebot3/appendix_lds_02/ (checked 2026-12-24).
  // Mount: scan_joint in the maker's turtlebot3_burger.urdf, 1 cm higher because this model starts at the floor.
  lidar: {
    name: 'ROBOTIS LDS-02', where: 'on the top plate', mountSource: "the maker's own robot file",
    parent: 'base', xyz: [-0.032, 0, 0.182], rpy: [0, 0, 0],
    hFov: [-180, 180], vFov: [0, 0],
    range: 8, blind: 0.16,
    light: 3, // this robot has dark parts, so it gets more light on the view's dark background
    sees: 'This is a 2D LiDAR: it sees one flat ring, about 18 cm above the floor, and nothing above or below. So a table is only its four legs to this robot.',
    fovText: 'It is a 2D LiDAR: one flat ring, 360° around.',
    rangeText: 'ROBOTIS gives 0.16 to 8 m, with rays about 1° apart.',
    sourceName: 'ROBOTIS LDS-02 page', sourceUrl: 'https://emanual.robotis.com/docs/en/platform/turtlebot3/appendix_lds_02/',
  },
  room: {
    view: { target: [0.55, 0.25, 0], dir: [-0.8, 0.5, 0.8], distance: 2.2 },
    speed: 0.25, turn: 1.2,
    // Places of the wheels: the maker's URDF (16 cm apart, axle 3.3 cm above the floor).
    drive: {
      kind: 'plain', radius: 0.033,
      wheels: [{ roll: 'wheel_left_joint', x: 0, y: 0.08 }, { roll: 'wheel_right_joint', x: 0, y: -0.08 }],
    },
  },
  dofText: '2 wheels',
  meshColors: true,
  viewDir: [0.9, 0.5, 0.9],
  joints: {
    wheel_left_joint: { group: 'Wheels', label: 'Left wheel', help: 'Rolls the left wheel. A positive angle rolls it forward.' },
    wheel_right_joint: { group: 'Wheels', label: 'Right wheel', help: 'Rolls the right wheel. A positive angle rolls it forward.' },
  },
  linkLabels: { base: 'body', left_wheel: 'left wheel', right_wheel: 'right wheel' },
  collision: { voxel: 0.004, floor: 'start', floorMargin: 0.01, ignore: [] },
  floorName: 'floor',
  presets: [
    { id: 'forward', label: 'Wheels forward', values: { wheel_left_joint: HALF, wheel_right_joint: HALF } },
    { id: 'left', label: 'Wheels for a left turn', values: { wheel_left_joint: -HALF, wheel_right_joint: HALF } },
    { id: 'right', label: 'Wheels for a right turn', values: { wheel_left_joint: HALF, wheel_right_joint: -HALF } },
  ],
};
