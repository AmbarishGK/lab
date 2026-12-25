// The stereo cameras that the lab's robots carry, with the numbers their makers publish (checked 2026-12-23).
// A robot's config.js puts one of these in its `cameras` list and adds where it sits (see stereo-math.js eyePoses):
//   id, label      its short name, and the text on its button
//   where          "on the head", for the text; mountSource: who says so
//   parent, xyz, rpy   the link it is on and the first camera's place there (x forward, y left, z up)
//   sees           what a visitor should look for
//   skip           more links that are left out of the pictures, next to the parent (the housing around the camera)
//   light          how much more light the robot gets on the dark background when the points are on
// and these fields come from here:
//   view           what the pictures show: degrees across, and up and down
//   second         the second camera's place, seen from the first (meters)
//   pixels         how many pixels wide the real depth picture is, over this view (it sets how exact the depth is)
//   near, far      meters: closest and farthest depth this view shows
//   scale          meters: where the depth colors end
const LEFT_RIGHT = ['Left camera', 'Right camera'];

// https://realsenseai.com/stereo-depth-cameras/stereo-depth-camera-d435/ and the RealSense D400 datasheet (March 2026, table 3-49).
export const D435 = {
  name: 'RealSense D435', names: LEFT_RIGHT,
  view: [87, 58], second: [0, -0.05, 0], pixels: 848, near: 0.2, far: 10, scale: 5,
  fovText: 'It sees 87° across and 58° up and down, with 5 cm between its two cameras.',
  rangeText: 'RealSense gives 0.3 to 3 m as its best range and 20 cm as the closest. This view goes on past 3 m, so you can see how rough it gets.',
  sourceName: 'RealSense D435 page', sourceUrl: 'https://realsenseai.com/stereo-depth-cameras/stereo-depth-camera-d435/',
};
// https://realsenseai.com/products/stereo-depth-camera-d405/ and the same datasheet.
export const D405 = {
  name: 'RealSense D405', names: LEFT_RIGHT,
  view: [84, 58], second: [0, -0.018, 0], pixels: 848, near: 0.07, far: 3, scale: 1, cone: 0.3,
  fovText: 'It sees 84° across and 58° up and down, with only 1.8 cm between its two cameras, because it is made for close work.',
  rangeText: 'RealSense gives 7 to 50 cm as its best range. This view goes on past that, so you can see how rough it gets.',
  sourceName: 'RealSense D405 page', sourceUrl: 'https://realsenseai.com/products/stereo-depth-camera-d405/',
};
// Unitree's camera with two wide lenses. Unitree gives no picture size. The R1 manual of a reseller (MYBOTSHOP) lists
// a depth picture 544 pixels wide, which is about 213 pixels for each radian near the middle: 508 pixels over 100 degrees.
export const UNITREE_BINOCULAR = {
  name: 'two lens camera from Unitree', names: LEFT_RIGHT,
  view: [100, 75], second: [0, -0.06, 0], pixels: 508, near: 0.4, far: 10, scale: 5,
};
// https://docs.luxonis.com/hardware/products/OAK-D Pro W
export const OAK_D_PRO_W = {
  name: 'Luxonis OAK-D Pro W', names: LEFT_RIGHT,
  view: [100, 79.5], second: [0, -0.075, 0], pixels: 760, near: 0.4, far: 12, scale: 3,
  fovText: 'The real one sees 127° across and 79.5° up and down, with 7.5 cm between its two cameras. This view shows the middle 100° across, because a flat picture stretches the edges.',
  rangeText: 'Luxonis gives about 0.7 to 12 m as its best range, and about 40 cm as the closest.',
  sourceName: 'Luxonis OAK-D Pro W page', sourceUrl: 'https://docs.luxonis.com/hardware/products/OAK-D%20Pro%20W',
};
// https://docs.luxonis.com/hardware/products/OAK-D Pro (checked 2026-12-24). 1280 by 800 pixels is from the field of view
// calculator that the page links to.
export const OAK_D_PRO = {
  name: 'Luxonis OAK-D Pro', names: LEFT_RIGHT,
  view: [80, 55], second: [0, -0.075, 0], pixels: 1280, near: 0.4, far: 12, scale: 5,
  fovText: 'It sees 80° across and 55° up and down, with 7.5 cm between its two cameras.',
  rangeText: 'Luxonis gives about 0.8 to 12 m as its best range. Its closest distance is 20 to 80 cm, depending on the settings; this view uses 40 cm.',
  sourceName: 'Luxonis OAK-D Pro page', sourceUrl: 'https://docs.luxonis.com/hardware/products/OAK-D%20Pro',
};
// https://www.stereolabs.com/store/products/zed-mini (checked 2026-12-24). 1280 pixels wide is its 720p mode.
export const ZED_MINI = {
  name: 'Stereolabs ZED Mini', names: LEFT_RIGHT,
  view: [102, 57], second: [0, -0.063, 0], pixels: 1280, near: 0.1, far: 15, scale: 1,
  fovText: 'It sees up to 102° across and 57° up and down, with 6.3 cm between its two cameras.',
  rangeText: 'Stereolabs gives 0.1 to 15 m as its largest range.',
  sourceName: 'Stereolabs ZED Mini page', sourceUrl: 'https://www.stereolabs.com/store/products/zed-mini',
};
