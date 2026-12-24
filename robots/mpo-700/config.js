// Neobotix MPO-700: a factory robot on four wheels that each turn to any direction (Neobotix calls them Omni Drive Modules).
// Two sliders for each wheel, in radians: its direction and its roll. The LiDAR mode has a room to drive in.
const corners = [['front_left', 'Front left wheel'], ['front_right', 'Front right wheel'], ['back_left', 'Back left wheel'], ['back_right', 'Back right wheel']];
const steer = (corner) => `mpo_700_caster_${corner}_joint`, roll = (corner) => `mpo_700_wheel_${corner}_joint`;
// A pose with these directions, in radians to the left, in the order above.
const point = (...angles) => Object.fromEntries(corners.map(([corner], i) => [steer(corner), angles[i]]));
const LEFT = Math.PI / 2;
// To turn on the spot, every wheel stands at a right angle to the line from it to the middle: 24 cm to the front or
// back and 19 cm to the side.
const SPIN = Math.atan2(0.24, 0.19);

export default {
  urdf: '../../assets/robots/mpo_700/mpo_700.urdf',
  // The LiDARs (assets/js/lidar.js): two SICK S300 safety laser scanners, the ones in Neobotix's robot file.
  // Mount: the table "Positions of Sensors" for the front and rear center scanner, 360 mm from the middle and 181 mm above
  // the floor (https://neobotix-docs.de/hardware/en/platforms/mpo-700/mechanical.html, checked 2026-12-24). The robot file
  // has them on two corners, which that page lists as an option.
  // SICK's S300 data sheets: 270 degrees, 0.5 degrees between rays, a measuring range of 30 m, a warning field up to 8 m.
  // They give no closest distance, so the blind zone is the 0.1 m of Neobotix's simulator settings.
  lidar: {
    name: 'SICK S300', where: 'in the middle of the front and of the back', mountSource: "Neobotix's hardware documentation",
    parent: 'lidar_1_link', xyz: [0, 0, 0], rpy: [0, 0, 0],
    second: { parent: 'lidar_2_link', xyz: [0, 0, 0], rpy: [0, 0, 0] },
    hFov: [-135, 135], vFov: [0, 0],
    range: 30, blind: 0.1,
    sees: 'Two 2D LiDARs, front and back. Each one sees a flat ring, 18 cm above the floor, but not behind itself, and the holders of the wheels hide a part of it. Together they see nearly all the way around; only close to the left and right side is a small gap.',
    fovText: 'Each is a 2D LiDAR: one flat ring, 270° around. These are safety scanners: on the real robot they can stop it when someone comes too close.',
    rangeText: 'SICK gives a measuring range of 30 m, and up to 8 m for the warning field.',
    sourceName: 'SICK S300 family overview', sourceUrl: 'https://cdn.sick.com/media/familyoverview/7/27/227/familyOverview_S300_g187227_en.pdf',
  },
  room: {
    view: { target: [0.75, 0.4, 0], dir: [-0.75, 0.6, 0.8], distance: 3.9 },
    speed: 0.5, turn: 0.8,
    // Places and size of the wheels: the hardware documentation (48 cm and 38 cm apart, 18 cm wheels that stand 4.5 cm
    // beside the axis they turn around). The robot file has 36 cm, see assets/robots/mpo_700/SOURCE.md.
    drive: {
      kind: 'steered', radius: 0.09,
      wheels: corners.map(([corner], i) => ({ roll: roll(corner), steer: steer(corner), x: i < 2 ? 0.24 : -0.24, y: i % 2 ? -0.19 : 0.19, side: i % 2 ? -0.045 : 0.045 })),
    },
  },
  dofText: '4 steered wheels',
  meshColors: true,
  viewDir: [0.9, 0.6, 0.9],
  joints: Object.fromEntries(corners.flatMap(([corner, group]) => [
    [steer(corner), { group, label: 'Direction', help: 'Turns the wheel to point another way. A positive angle turns it to the left.' }],
    [roll(corner), { group, label: 'Roll', help: 'Rolls the wheel. A positive angle rolls it the way it points.' }],
  ])),
  linkLabels: {
    base_link: 'body', lidar_1_link: 'front LiDAR', lidar_2_link: 'back LiDAR',
    ...Object.fromEntries(corners.flatMap(([corner, name]) => [[`mpo_700_caster_${corner}_link`, `${name.toLowerCase()} holder`], [`mpo_700_wheel_${corner}_link`, name.toLowerCase()]])),
  },
  collision: { voxel: 0.005, floor: 'start', floorMargin: 0.01, ignore: [] },
  floorName: 'floor',
  presets: [
    { id: 'side', label: 'Point left', values: point(LEFT, LEFT, LEFT, LEFT) },
    { id: 'diagonal', label: 'Point diagonally', values: point(LEFT / 2, LEFT / 2, LEFT / 2, LEFT / 2) },
    { id: 'spin', label: 'Point to turn on the spot', values: point(-SPIN, SPIN, SPIN, -SPIN) },
  ],
};
