// Husarion ROSbot XL with mecanum wheels and the "autonomy" package (LiDAR and stereo camera).
// The four sliders are its wheels, in radians. The LiDAR mode and the Camera mode have a room to drive in.
import { OAK_D_PRO } from '../../assets/js/camera-models.js';

const HALF = Math.PI / 2; // a quarter turn of a wheel
// Front left, front right, rear left, rear right: 1 rolls forward, -1 backward.
const wheels = (fl, fr, rl, rr) => ({ fl_wheel_joint: fl * HALF, fr_wheel_joint: fr * HALF, rl_wheel_joint: rl * HALF, rr_wheel_joint: rr * HALF });

export default {
  urdf: '../../assets/robots/rosbot_xl/rosbot_xl.urdf',
  // The LiDAR (assets/js/lidar.js). Husarion lists a SLAMTEC RPLIDAR S3 in the autonomy package
  // (https://husarion.com/manuals/rosbot-xl/rosbot-xl-options/). Numbers from https://www.slamtec.com/en/s3/spec: 0.05 to
  // 40 m on bright surfaces, 15 m on dark ones, rays 0.1125 degrees apart (all checked 2026-12-24).
  // Mount: rplidar_s3 in Husarion's config/rosbot_xl/autonomy.yaml, and the laser frame in slamtec_rplidar.urdf.xacro.
  lidar: {
    name: 'Slamtec RPLIDAR S3', where: 'on top of the body', mountSource: "Husarion's own robot file",
    parent: 'rplidar_link', xyz: [0, 0, 0.0305], rpy: [0, 0, Math.PI],
    hFov: [-180, 180], vFov: [0, 0],
    range: 40, blind: 0.05,
    light: 3, // this robot has dark parts, so it gets more light on the view's dark background
    sees: 'This is a 2D LiDAR: it sees one flat ring, about 16 cm above the floor, and nothing above or below. The camera holder and the antenna behind it each hide a thin strip.',
    fovText: 'It is a 2D LiDAR: one flat ring, 360° around.',
    rangeText: 'Slamtec gives 0.05 to 40 m on bright surfaces (15 m on dark ones). The real one has about 9 rays in each degree; this view has one.',
    sourceName: 'Slamtec RPLIDAR S3 specs', sourceUrl: 'https://www.slamtec.com/en/s3/spec',
  },
  // Camera view (assets/js/stereo.js). The autonomy package has a Luxonis OAK-D Pro on a camera holder.
  // Mount: oak_d_pro and camera_mount in autonomy.yaml. The left camera is 3.75 cm to the left of oak_link (luxonis_oak.urdf.xacro).
  cameras: [{
    ...OAK_D_PRO, id: 'front', label: 'Front', where: 'on a holder above the LiDAR, looking forward', mountSource: "Husarion's own robot file",
    parent: 'oak_link', skip: ['oak_model_origin'], xyz: [0, 0.0375, 0], rpy: [0, 0, 0], light: 3,
    sees: 'It looks forward from 25 cm above the floor, over the front of the robot. Slide sideways and see near things move faster than far ones.',
  }],
  room: {
    view: { target: [0.7, 0.35, 0], dir: [-0.8, 0.55, 0.8], distance: 3.3 },
    speed: 0.4, turn: 1.1,
    // Places, size and roller directions of the wheels: wheel.urdf.xacro (17 cm and 27 cm apart, 5 cm radius, `fdir`).
    drive: {
      kind: 'mecanum', radius: 0.05,
      wheels: [
        { roll: 'fl_wheel_joint', x: 0.085, y: 0.135, grip: -1 }, { roll: 'fr_wheel_joint', x: 0.085, y: -0.135, grip: 1 },
        { roll: 'rl_wheel_joint', x: -0.085, y: 0.135, grip: 1 }, { roll: 'rr_wheel_joint', x: -0.085, y: -0.135, grip: -1 },
      ],
    },
  },
  dofText: '4 wheels',
  meshColors: true,
  viewDir: [0.9, 0.6, 0.9],
  joints: {
    fl_wheel_joint: { group: 'Wheels', label: 'Front left wheel', help: 'Rolls this wheel. A positive angle rolls it forward.' },
    fr_wheel_joint: { group: 'Wheels', label: 'Front right wheel', help: 'Rolls this wheel. A positive angle rolls it forward.' },
    rl_wheel_joint: { group: 'Wheels', label: 'Rear left wheel', help: 'Rolls this wheel. A positive angle rolls it forward.' },
    rr_wheel_joint: { group: 'Wheels', label: 'Rear right wheel', help: 'Rolls this wheel. A positive angle rolls it forward.' },
  },
  linkLabels: {
    body_link: 'body', fl_wheel_link: 'front left wheel', fr_wheel_link: 'front right wheel', rl_wheel_link: 'rear left wheel', rr_wheel_link: 'rear right wheel',
    antenna_connector_link: 'antenna', antenna_link: 'antenna', rplidar_link: 'LiDAR',
    camera_mount_bot_link: 'camera holder', camera_mount_mid_link: 'camera holder', camera_mount_top_link: 'camera holder', oak_model_origin: 'camera',
  },
  // The antenna's connector sits in the body.
  collision: { voxel: 0.005, floor: 'start', floorMargin: 0.01, ignore: [['body_link', 'antenna_connector_link']] },
  floorName: 'floor',
  presets: [
    { id: 'forward', label: 'Wheels forward', values: wheels(1, 1, 1, 1) },
    { id: 'slide', label: 'Wheels to slide left', values: wheels(-1, 1, 1, -1) },
    { id: 'left', label: 'Wheels for a left turn', values: wheels(-1, 1, -1, 1) },
  ],
};
