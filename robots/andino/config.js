// Andino by Ekumen: a small robot for learning ROS 2, on two driven wheels and a caster at the back.
// The two sliders are its wheels, in radians. The LiDAR mode has a room to drive in.
const HALF = Math.PI / 2; // a quarter turn of a wheel

export default {
  urdf: '../../assets/robots/andino/andino.urdf',
  // The LiDAR (assets/js/lidar.js). Andino's parts list has a Slamtec RPLIDAR A1M8 (andino_hardware/README.md, checked 2026-12-24).
  // Range, blind zone and 1 degree steps: https://www.slamtec.com/en/Lidar/A1Spec, as on the TurtleBot 4 page.
  // Mount: rplidar_laser_joint in the maker's andino.urdf.xacro.
  lidar: {
    name: 'Slamtec RPLIDAR A1', where: 'on top of the front', mountSource: "the maker's own robot file",
    parent: 'base_link', xyz: [0.0666, 0, 0.084808], rpy: [0, 0, 0],
    hFov: [-180, 180], vFov: [0, 0],
    range: 12, blind: 0.15,
    light: 2,
    sees: 'This is a 2D LiDAR: it sees one flat ring, about 11 cm above the floor, and nothing above or below. So a table is only its four legs to this robot.',
    fovText: 'It is a 2D LiDAR: one flat ring, 360° around.',
    rangeText: 'Slamtec gives 0.15 to 12 m, with rays about 1° apart.',
    sourceName: 'Slamtec RPLIDAR A1', sourceUrl: 'https://www.slamtec.com/en/Lidar/A1Spec',
  },
  room: {
    view: { target: [0.55, 0.25, 0], dir: [-0.8, 0.5, 0.8], distance: 2.2 },
    speed: 0.25, turn: 1.2,
    // Places of the wheels: the maker's andino.urdf.xacro (12.8 cm apart). Radius: the wheel's own 3D shape.
    drive: {
      kind: 'plain', radius: 0.0331,
      wheels: [{ roll: 'left_wheel_joint', x: 0.048661, y: 0.064 }, { roll: 'right_wheel_joint', x: 0.048661, y: -0.064 }],
    },
  },
  dofText: '2 wheels',
  meshColors: true,
  viewDir: [0.9, 0.6, 0.9],
  joints: {
    left_wheel_joint: { group: 'Wheels', label: 'Left wheel', help: 'Rolls the left wheel. A positive angle rolls it forward.' },
    right_wheel_joint: { group: 'Wheels', label: 'Right wheel', help: 'Rolls the right wheel. A positive angle rolls it forward.' },
  },
  linkLabels: { base_link: 'body', left_wheel: 'left wheel', right_wheel: 'right wheel' },
  collision: { voxel: 0.004, floor: 'start', floorMargin: 0.01, ignore: [] },
  floorName: 'floor',
  presets: [
    { id: 'forward', label: 'Wheels forward', values: { left_wheel_joint: HALF, right_wheel_joint: HALF } },
    { id: 'left', label: 'Wheels for a left turn', values: { left_wheel_joint: -HALF, right_wheel_joint: HALF } },
    { id: 'right', label: 'Wheels for a right turn', values: { left_wheel_joint: HALF, right_wheel_joint: -HALF } },
  ],
};
