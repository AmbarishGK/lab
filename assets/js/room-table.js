// A few made-up things on the table between the two arms of ALOHA 2, for its camera view: the small brother of the
// room in room.js. Same shapes and the same floor frame (meters, z up; here z = 0 is the table top).
// The "Pick from table" pose puts a gripper over each of the two blocks.
const box = (x, y, sx, sy, sz, color, name) => ({ shape: 'box', x, y, z: 0, sx, sy, sz, color, name });
const pole = (x, y, r, h, color, name) => ({ shape: 'pole', x, y, z: 0, r, h, color, name });

export const TABLE_SHAPES = [
  box(-0.13, 0.145, 0.035, 0.035, 0.035, '#d2493f', 'the red block'),
  box(0.13, -0.185, 0.035, 0.035, 0.035, '#3f6fd2', 'the blue block'),
  pole(0, 0.02, 0.04, 0.095, '#2f8f83', 'the mug'),
  { shape: 'ball', x: 0.12, y: 0.12, z: 0.035, r: 0.035, color: '#e2b33c', name: 'the ball' },
  pole(0.02, 0.27, 0.032, 0.21, '#6d8f4e', 'the bottle'),
  box(-0.2, 0.3, 0.16, 0.1, 0.12, '#c79a63', 'the box'),
];
// How much floor to show, in meters.
export const TABLE = { x: [-1, 1], y: [-1, 1] };

// The same kind of things for a robot that stands at (0, 0) and looks at the table in front of it (OpenArm).
// They are farther than its arms hang down, so nothing is under them at the start.
export const DESK_SHAPES = [
  box(0.36, 0.12, 0.04, 0.04, 0.04, '#d2493f', 'the red block'),
  box(0.42, -0.14, 0.04, 0.04, 0.04, '#3f6fd2', 'the blue block'),
  pole(0.5, 0.02, 0.04, 0.095, '#2f8f83', 'the mug'),
  { shape: 'ball', x: 0.33, y: -0.02, z: 0.035, r: 0.035, color: '#e2b33c', name: 'the ball' },
  pole(0.58, 0.24, 0.032, 0.21, '#6d8f4e', 'the bottle'),
  box(0.62, -0.28, 0.16, 0.2, 0.12, '#c79a63', 'the box'),
];
