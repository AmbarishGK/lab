// The made-up room that the LiDAR view scans (lidar.js), so there is something to see: walls with a
// doorway, a person, a table and a chair, shelves, two boxes and a sofa. It is not a real place.
// Positions are in the floor frame (lidar-scan.js): meters, the robot stands at (0, 0) and looks along x,
// y is to its left. The room keeps about 1.2 m free around the robot, so its arms do not go through anything.
const box = (x, y, z, sx, sy, sz) => ({ shape: 'box', x, y, z, sx, sy, sz });
const pole = (x, y, z, r, h) => ({ shape: 'pole', x, y, z, r, h });

// The inside of the room goes from x = -2 to 4 and from y = -2.5 to 2.5. There is no ceiling, and the walls
// behind the robot and to its right are only 1 m high, so you can look in from there.
export const ROOM = { x: [-2, 4], y: [-2.5, 2.5] };

const walls = [
  box(-2.05, 0, 0, 0.1, 5.2, 1),      // behind the robot
  box(1, -2.55, 0, 6.2, 0.1, 1),      // right
  box(1, 2.55, 0, 6.2, 0.1, 2.5),     // left
  // In front, with a doorway 0.9 m wide and 2 m high.
  box(4.05, -0.2, 0, 0.1, 2.8, 2.5),
  box(4.05, -2.55, 0, 0.1, 0.1, 2.5),
  box(4.05, -2.05, 2, 0.1, 0.9, 0.5),
  box(4.05, 1.9, 0, 0.1, 1.4, 2.5),
];

// Four legs under a table or chair: center (x, y), distance between the legs dx and dy, leg width w, height h.
const legs = (x, y, dx, dy, w, h) => [-1, 1].flatMap((i) => [-1, 1].map((j) => box(x + (i * dx) / 2, y + (j * dy) / 2, 0, w, w, h)));

const table = [box(3.1, 1.95, 0.7, 1.3, 0.75, 0.04), ...legs(3.1, 1.95, 1.2, 0.65, 0.05, 0.7)];
const chair = [box(3.1, 1.25, 0.42, 0.42, 0.42, 0.04), box(3.1, 1.06, 0.46, 0.42, 0.04, 0.44), ...legs(3.1, 1.25, 0.38, 0.38, 0.04, 0.42)];
// 1.2 m wide and 0.35 m deep, against the left wall.
const shelves = [
  box(0.62, 2.32, 0, 0.04, 0.35, 1.8), box(1.78, 2.32, 0, 0.04, 0.35, 1.8),
  ...[0.06, 0.5, 0.94, 1.38, 1.76].map((z) => box(1.2, 2.32, z, 1.2, 0.35, 0.04)),
];
const boxes = [box(3.55, -0.9, 0, 0.6, 0.6, 0.5), box(3.6, -0.95, 0.5, 0.4, 0.4, 0.35)];
const sofa = [box(0.9, -2.08, 0, 1.7, 0.8, 0.42), box(0.9, -2.4, 0.42, 1.7, 0.18, 0.4)];
// 1.75 m tall, standing in front of the robot.
const PX = 2.6, PY = 0;
const person = [
  pole(PX, PY + 0.11, 0, 0.075, 0.85), pole(PX, PY - 0.11, 0, 0.075, 0.85),       // legs
  pole(PX, PY, 0.85, 0.17, 0.6),                                                // body
  pole(PX, PY + 0.23, 0.8, 0.05, 0.62), pole(PX, PY - 0.23, 0.8, 0.05, 0.62),     // arms
  pole(PX, PY, 1.45, 0.05, 0.1),                                                // neck
  { shape: 'ball', x: PX, y: PY, z: 1.64, r: 0.11 },                            // head
];

export const ROOM_SHAPES = [...walls, ...table, ...chair, ...shelves, ...boxes, ...sofa, ...person];
