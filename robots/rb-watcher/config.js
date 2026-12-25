// Robotnik RB-WATCHER: a patrol robot on four big wheels, with a 3D LiDAR, a depth camera in front and a camera that turns on top.
// Six sliders, in radians: the four wheels, and the turn and tilt of the top camera. The LiDAR mode and the Camera
// mode have a room to drive in.
import { D435 } from '../../assets/js/camera-models.js';

const HALF = Math.PI / 2; // a quarter turn of a wheel
// 1 rolls that side forward, -1 backward.
const wheels = (left, right) => ({ front_left_wheel_joint: left * HALF, back_left_wheel_joint: left * HALF, front_right_wheel_joint: right * HALF, back_right_wheel_joint: right * HALF });
const PAN = 'top_ptz_camera_pan_joint', TILT = 'top_ptz_camera_tilt_joint';
const wheel = (label) => ({ group: 'Wheels', label, help: 'Rolls this wheel. A positive angle rolls it forward.' });

export default {
  urdf: '../../assets/robots/rb_watcher/rb_watcher.urdf',
  // The LiDAR (assets/js/lidar.js). Robotnik's product page lists a "LIDAR 3D" with no model name
  // (https://robotnik.eu/products/mobile-robots/rb-watcher/). Its robot file has a RoboSense Helios 16P, so this is that one.
  // Numbers from RoboSense: 16 beams over 30 degrees (-15 to +15), 150 m (110 m at 10%), blind spot up to 0.2 m, 288,000 points
  // a second (https://store.robosense.ai/products/helios-series, checked 2026-12-24).
  // Mount: robots/rbwatcher/rbwatcher.urdf.xacro in robotnik_description and robosense_helios_16p.urdf.xacro in robotnik_sensors.
  lidar: {
    name: 'RoboSense Helios 16P', where: 'under the top camera', mountSource: "Robotnik's own robot file",
    parent: 'top_3d_laser_base_link', xyz: [0, 0, 0.0635], rpy: [0, 0, 0],
    hFov: [-180, 180], vFov: [-15, 15], beams: 16,
    range: 150, blind: 0.2,
    colorTop: 1.5, // meters: the top of the height colors. From here it does not see much higher in this room.
    sees: 'It sends 16 flat fans of rays, 2° apart. That is why the dots make lines on the walls and rings on the floor, and why it sees no floor close to the robot. The posts around it hide a few strips.',
    fovText: 'It sees 360° around, from 15° below its flat plane to 15° above, with 16 beams.',
    rangeText: 'RoboSense gives 150 m (110 m on dark surfaces) and a blind spot of up to 20 cm.',
    realPoints: 'The real one measures 288,000 points a second.',
    sourceName: 'RoboSense Helios series', sourceUrl: 'https://store.robosense.ai/products/helios-series',
  },
  // Camera view (assets/js/stereo.js). Robotnik's data sheet lists a "Front depth camera" with no model name; its robot
  // file has a RealSense D435 there. Mount: the same files, and the first camera of the pair (infra1).
  // In that file the camera sits 1.4 cm behind the thin front panel. The real one must see through it, so the body is left out.
  cameras: [{
    ...D435, id: 'front', label: 'Front', where: 'on the front', mountSource: "Robotnik's own robot file",
    parent: 'front_rgbd_camera_link', skip: ['base_link'], xyz: [0, 0, 0], rpy: [0, 0, 0],
    sees: 'It looks straight ahead from 27 cm above the floor, to find things that the LiDAR on top looks over. In the model it sits behind a thin front panel, which is left out of this picture.',
  }],
  room: {
    view: { target: [0.75, 0.5, 0], dir: [-0.75, 0.55, 0.82], distance: 4 },
    speed: 0.6, turn: 0.9,
    // Places and size of the wheels: rbwatcher_base.xacro (45.6 cm and 45.2 cm apart, 11 cm radius).
    drive: {
      kind: 'plain', radius: 0.11,
      wheels: [['front_left', 1, 1], ['front_right', 1, -1], ['back_left', -1, 1], ['back_right', -1, -1]]
        .map(([name, x, y]) => ({ roll: `${name}_wheel_joint`, x: x * 0.22795, y: y * 0.226 })),
    },
  },
  dofText: '4 wheels + camera',
  meshColors: true,
  viewDir: [0.9, 0.5, 0.9],
  joints: {
    front_right_wheel_joint: wheel('Front right wheel'), front_left_wheel_joint: wheel('Front left wheel'),
    back_left_wheel_joint: wheel('Back left wheel'), back_right_wheel_joint: wheel('Back right wheel'),
    [PAN]: { group: 'Top camera', label: 'Camera turn', help: 'Turns the top camera left and right. The real one can go round and round.' },
    [TILT]: { group: 'Top camera', label: 'Camera (up/down)', help: 'Tips the top camera up and down.' },
  },
  linkLabels: {
    base_link: 'body', top_structure_link: 'top frame', front_right_wheel: 'front right wheel', front_left_wheel: 'front left wheel',
    back_left_wheel: 'back left wheel', back_right_wheel: 'back right wheel', top_3d_laser_base_link: 'LiDAR', front_rgbd_camera_link: 'front camera',
    top_ptz_camera_base_link: 'top camera', top_ptz_camera_pan_link: 'top camera', top_ptz_camera_tilt_link: 'top camera', gps_base_link: 'GPS antenna',
  },
  collision: {
    voxel: 0.006, floor: 'start', floorMargin: 0.02,
    // These parts are fixed to each other, so they touch in every pose.
    ignore: [['base_link', 'front_rgbd_camera_link'], ['top_structure_link', 'top_ptz_camera_base_link'], ['top_structure_link', 'gps_base_link']],
  },
  floorName: 'floor',
  presets: [
    { id: 'look', label: 'Look around', values: { [PAN]: 1.2, [TILT]: -0.35 } },
    { id: 'forward', label: 'Wheels forward', values: wheels(1, 1) },
    { id: 'left', label: 'Wheels for a left turn', values: wheels(-1, 1) },
  ],
  // Play motion: look left and right with the top camera, then roll the wheels.
  motion: [
    { values: { [PAN]: 1.2, [TILT]: -0.35 }, ms: 1400 }, { values: { [PAN]: -1.2, [TILT]: -0.35 }, ms: 2200 }, { values: { [TILT]: 0.6 }, ms: 1400 }, 'home',
    'forward', 'home', 'left', 'home',
  ],
};
