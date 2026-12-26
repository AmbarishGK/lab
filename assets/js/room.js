// The room of the LiDAR mode, the Camera mode and the Drive mode: walls with a doorway, a person, a table and a chair, shelves, two boxes and a sofa.
// It is not a real place. The page shows the robot alone, as every robot page does. open() puts the robot in
// the room, with arrow buttons to move it (move.js), and close() brings the robot alone back.
//
// A sensor shows what it sees in this room. It adds a check box to the box on the 3D view (addSwitch) to turn
// its picture on and off. lidar.js and stereo.js do that with their point clouds. The same shapes are drawn here
// and scanned there, so every dot lands on something you can see.
// A robot that stands still can have its own things around it, such as the table of ALOHA 2 (room-table.js).
// Obstacles that the visitor adds belong to the room, and stay when it closes.
//
// The view button "Top" shows the whole room like a map (lookFromAbove in viewer-stage.js).
//
// Positions are in the floor frame (see lidar-scan.js, also for the shapes): meters, x to the robot's front and
// y to its left at the start, z up. The robot starts at (0, 0), with about 1 m free around it.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, BufferGeometry, BufferAttribute, MeshStandardMaterial, Color, Box3 } from '../../vendor/lab-vendor.min.js';
import { isDark } from './viewer-format.js';
import { setupMove } from './move.js';

const box = (x, y, z, sx, sy, sz) => ({ shape: 'box', x, y, z, sx, sy, sz });
const pole = (x, y, z, r, h) => ({ shape: 'pole', x, y, z, r, h });
const ball = (x, y, z, r) => ({ shape: 'ball', x, y, z, r });

// The inside of the room, 6 by 6 m. There is no ceiling, and the walls behind the robot and to its right are
// only 1 m high, so you can look in from there.
export const ROOM = { x: [-2, 4], y: [-3, 3], height: 2.5 };

// `inside` says on which side of a wall the room is: a wall is not drawn when you look at it from outside.
const wall = (inside, ...shape) => ({ ...box(...shape), inside });
const walls = [
  wall([1, 0], -2.05, 0, 0, 0.1, 6.2, 1),      // behind the robot
  wall([0, 1], 1, -3.05, 0, 6.2, 0.1, 1),      // right
  wall([0, -1], 1, 3.05, 0, 6.2, 0.1, 2.5),    // left
  // In front, with a doorway 0.9 m wide and 2 m high.
  wall([-1, 0], 4.05, 0.75, 0, 0.1, 4.7, 2.5),
  wall([-1, 0], 4.05, -2.8, 0, 0.1, 0.6, 2.5),
  wall([-1, 0], 4.05, -2.05, 2, 0.1, 0.9, 0.5),
];

// Four legs under a table or chair: center (x, y), distance between the legs dx and dy, leg width w, height h.
const legs = (x, y, dx, dy, w, h) => [-1, 1].flatMap((i) => [-1, 1].map((j) => box(x + (i * dx) / 2, y + (j * dy) / 2, 0, w, w, h)));

const table = [box(3.15, 2.35, 0.7, 1.3, 0.75, 0.04), ...legs(3.15, 2.35, 1.2, 0.65, 0.05, 0.7)];
const chair = [box(3.15, 1.65, 0.42, 0.42, 0.42, 0.04), box(3.15, 1.46, 0.46, 0.42, 0.04, 0.44), ...legs(3.15, 1.65, 0.38, 0.38, 0.04, 0.42)];
// 1.2 m wide and 0.35 m deep, against the left wall.
const shelves = [
  box(0.42, 2.82, 0, 0.04, 0.35, 1.8), box(1.58, 2.82, 0, 0.04, 0.35, 1.8),
  ...[0.06, 0.5, 0.94, 1.38, 1.76].map((z) => box(1, 2.82, z, 1.2, 0.35, 0.04)),
];
const sofa = [box(-1.55, 1.3, 0, 0.8, 1.7, 0.42), box(-1.88, 1.3, 0.42, 0.18, 1.7, 0.4)];
// 1.75 m tall.
const PX = 2.3, PY = 0.95;
const person = {
  trousers: [pole(PX, PY + 0.11, 0, 0.075, 0.85), pole(PX, PY - 0.11, 0, 0.075, 0.85)],
  shirt: [pole(PX, PY, 0.85, 0.17, 0.6), pole(PX, PY + 0.23, 0.8, 0.05, 0.62), pole(PX, PY - 0.23, 0.8, 0.05, 0.62)],
  head: [pole(PX, PY, 1.45, 0.05, 0.1), ball(PX, PY, 1.64, 0.11)],
};

// Every shape in the room, with its color and the name used in messages ("... is in the way").
const as = (name, color, shapes) => shapes.map((sh) => ({ ...sh, name, color }));
export const ROOM_SHAPES = [
  ...as('the wall', 'wall', walls),
  ...as('the table', '#b98a5a', table),
  ...as('the chair', '#8a6242', chair),
  ...as('the shelves', '#c9a77c', shelves),
  ...as('a box', '#c79a63', [box(3.4, -1.1, 0, 0.6, 0.6, 0.5), box(3.45, -1.15, 0.5, 0.4, 0.4, 0.35)]),
  ...as('the sofa', '#5f7fa8', sofa),
  ...as('the person', '#3f4a63', person.trousers),
  ...as('the person', '#2f8f83', person.shirt),
  ...as('the person', '#d9b48f', person.head),
];
const WALL = { light: '#dfe3ec', dark: '#4b5263' };
const LIDAR_COLOR = '#2b3245'; // every shape under the point cloud: dark, so the dots on it stand out

// The obstacles a visitor can add.
const MAX_OBSTACLES = 8;
export const KINDS = {
  box: { label: 'Box', make: (x, y) => box(x, y, 0, 0.5, 0.5, 0.5) },
  pole: { label: 'Pole', make: (x, y) => pole(x, y, 0, 0.05, 1.5) },
  wall: { label: 'Wall', make: (x, y) => box(x, y, 0, 0.1, 1.5, 1) }, // across the robot's path; Turn swaps
};
// Where a new obstacle goes: the first spot here that no other obstacle and not the robot is near.
const SPOTS = [[1.3, 0], [1.2, -1.3], [1.2, 1.5], [-1.4, -0.7], [2.4, -1.9], [-1.4, -2.2], [-0.4, 2.2], [0, -1.7], [0, 0]];

// Is the point (x, y, z) inside the shape, or closer to it than `gap` (meters)?
function inShape(sh, x, y, z, gap) {
  if (sh.shape === 'ball') return Math.hypot(x - sh.x, y - sh.y, z - sh.z) < sh.r + gap;
  if (z < sh.z || z > sh.z + (sh.shape === 'box' ? sh.sz : sh.h)) return false;
  if (sh.shape === 'pole') return Math.hypot(x - sh.x, y - sh.y) < sh.r + gap;
  return Math.abs(x - sh.x) < sh.sx / 2 + gap && Math.abs(y - sh.y) < sh.sy / 2 + gap;
}

/** Makes viewer.room, closed, once the model has loaded. */
export function addRoom(viewer, config) {
  viewer.onReady(() => { viewer.room = createRoom(viewer, config); });
}

// Draws the room and keeps its shapes.
function createRoom(viewer, config) {
  const viewport = document.getElementById('viewport');
  let light = 1; // how much brighter the lamps are under the point cloud
  const group = new Group(); // in the floor frame: z up, floor at z = 0
  group.name = 'room';
  group.rotation.x = -Math.PI / 2;
  group.visible = false;
  viewer.scene.add(group);

  // ---------- open and close ----------
  let before = null;  // the camera's view before the room opened, or null while the room is closed
  let shown = true;   // false hides the shapes in an open room, see show()
  const size = config.room.size || ROOM;
  const move = config.room.speed ? setupMove(viewer, config) : null; // null: this robot stands still
  // The box on the 3D view with a check box for each sensor.
  const switches = document.createElement('div');
  switches.className = 'room-switches';
  switches.hidden = true;
  viewport.append(switches);

  function open() {
    if (before) return;
    before = viewer.getView(true);
    nose = new Box3().setFromObject(viewer.robot).max.x;
    // The start view: from behind the robot, to its right and above. A narrow screen looks from farther away.
    const { target, dir, distance } = config.room.view;
    const aspect = viewport.clientWidth / viewport.clientHeight || 1.5;
    viewer.openRoom({ ...size, target, dir, distance: distance * Math.max(1, 1.3 / aspect) });
    group.visible = shown;
    switches.hidden = false;
    if (move) move.show(true);
  }
  function close() {
    if (!before) return;
    if (move) move.show(false);
    switches.hidden = true;
    group.visible = false;
    viewer.closeRoom(before);
    before = null;
  }
  function addSwitch(label, onChange) {
    const el = document.createElement('div');
    el.innerHTML = `<label class="check"><input type="checkbox" checked> ${label}</label>`;
    const input = el.querySelector('input');
    input.addEventListener('change', onChange);
    switches.append(el);
    return { el, input };
  }

  // ---------- which way the robot faces, seen from above ----------
  // From above a small robot is only a few dots wide, so an orange arrow points ahead, just in front of it.
  const arrow = new Mesh(
    new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.of(0.5, 0, 0, -0.5, 0.45, 0, -0.2, 0, 0, 0.5, 0, 0, -0.2, 0, 0, -0.5, -0.45, 0), 3)),
    new MeshStandardMaterial({ color: 0x000000, emissive: 0xff8a00, flatShading: true, depthTest: false }),
  );
  arrow.name = 'heading';
  arrow.rotation.x = -Math.PI / 2; // flat on the floor
  arrow.renderOrder = 10;     // on top of the dots
  arrow.raycast = () => {};   // it never catches a click or a drag
  arrow.visible = false;
  viewer.scene.add(arrow);
  let nose = 0;               // meters from the robot's middle to its front, measured when the room opens
  function placeArrow() {
    arrow.visible = !!before && viewer.fromAbove();
    if (!arrow.visible) return;
    const [, height] = viewer.getView(), { x, y, turn } = viewer.place();
    const long = height * 0.04, ahead = nose + long; // the same size on the screen from any height
    arrow.scale.setScalar(long);
    arrow.position.set(x + Math.cos(turn) * ahead, 0, -(y + Math.sin(turn) * ahead));
    arrow.rotation.z = turn;
  }

  // ---------- drawing ----------
  let lidarOn = false;
  const materials = new Map(); // color name -> material
  function paint() {
    for (const [name, m] of materials) {
      if (lidarOn) m.color.set(LIDAR_COLOR).multiplyScalar(1 / light); // the lamps are `light` times brighter then
      else m.color.set(name === 'wall' ? WALL[isDark() ? 'dark' : 'light'] : name);
    }
  }
  function materialFor(name) {
    if (!materials.has(name)) {
      // polygonOffset draws the shapes a hair farther away, so the dots on them are never half hidden.
      materials.set(name, new MeshStandardMaterial({ color: new Color(), roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
      paint();
    }
    return materials.get(name);
  }
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Models of size 1, scaled to each shape. The cylinder is turned to stand up (z).
  const UNIT = { box: new BoxGeometry(1, 1, 1), pole: new CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2), ball: new SphereGeometry(1, 24, 16) };
  const meshes = new Map(); // shape -> mesh
  function fit(sh) {
    const mesh = meshes.get(sh);
    if (sh.shape === 'box') { mesh.scale.set(sh.sx, sh.sy, sh.sz); mesh.position.set(sh.x, sh.y, sh.z + sh.sz / 2); }
    else if (sh.shape === 'pole') { mesh.scale.set(sh.r, sh.r, sh.h); mesh.position.set(sh.x, sh.y, sh.z + sh.h / 2); }
    else { mesh.scale.setScalar(sh.r); mesh.position.set(sh.x, sh.y, sh.z); }
  }
  // Every shape gets an id. The LiDAR's dots carry it, so the dots on a shape that moves can be taken away.
  const shapes = [];
  let lastId = 0;
  function put(sh) {
    sh.id = ++lastId;
    shapes.push(sh);
    const mesh = new Mesh(UNIT[sh.shape], materialFor(sh.color));
    mesh.castShadow = !sh.inside; // not the walls: they would put half the room in the dark
    meshes.set(sh, mesh);
    fit(sh);
    group.add(mesh);
  }
  (config.room.shapes || ROOM_SHAPES).forEach((sh) => put({ ...sh }));

  // Just before each frame: leave out the walls that are seen from outside.
  viewer.onFrame(() => {
    placeArrow();
    const [cx, , cz] = viewer.getView();
    for (const sh of shapes) if (sh.inside) meshes.get(sh).visible = (cx - sh.x) * sh.inside[0] + (-cz - sh.y) * sh.inside[1] > 0;
  });

  // ---------- obstacles ----------
  const listeners = [];
  const obstacles = []; // { kind, label, shape }
  const count = { box: 0, pole: 0, wall: 0 };
  /** Call this after changing an obstacle's shape. */
  function changed(sh) {
    if (meshes.has(sh)) fit(sh);
    listeners.forEach((f) => f(sh.id));
    viewer.redraw();
  }
  function addObstacle(kind) {
    const robot = viewer.place();
    const near = ([x, y]) => [robot, ...obstacles.map((o) => o.shape)].some((p) => Math.hypot(p.x - x, p.y - y) < 0.7);
    const [x, y] = SPOTS.find((p) => !near(p)) || SPOTS[0];
    const label = `${KINDS[kind].label} ${++count[kind]}`;
    const shape = { ...KINDS[kind].make(x, y), name: label, color: '#d9763f' };
    obstacles.push({ kind, label, shape });
    put(shape);
    changed(shape);
  }
  function removeObstacle(o) {
    obstacles.splice(obstacles.indexOf(o), 1);
    shapes.splice(shapes.indexOf(o.shape), 1);
    group.remove(meshes.get(o.shape));
    meshes.delete(o.shape);
    changed(o.shape);
  }

  return {
    open, close, addSwitch,
    size, shapes, obstacles, addObstacle, removeObstacle, changed,
    get full() { return obstacles.length >= MAX_OBSTACLES; },
    /** f(id) runs when an obstacle is added, moved or removed. */
    onChange: (f) => { listeners.push(f); },
    /** Dark shapes for the point cloud (with lamps this much brighter, see setDark in viewer-stage.js), or the normal colors. */
    setLidar(on, lamps = 1) { lidarOn = on; light = lamps; paint(); },
    /** Runs f with the normal colors and all walls showing, as someone in the room sees it. */
    asSeen(f) {
      arrow.visible = false;
      const was = lidarOn, hidden = shapes.map((sh) => meshes.get(sh)).filter((m) => !m.visible), shown = group.visible;
      lidarOn = false; paint();
      hidden.forEach((m) => { m.visible = true; });
      group.visible = true;
      try { f(); } finally { placeArrow(); lidarOn = was; paint(); hidden.forEach((m) => { m.visible = false; }); group.visible = shown; }
    },
    /**
     * The shape that a robot with these surface points (viewer.bodyPoints) touches at this place, or comes
     * closer to than `gap` (meters): the first one found that is not in `ignore`, or null.
     */
    touching(points, { x, y, turn }, gap, ignore = []) {
      const c = Math.cos(turn), s = Math.sin(turn);
      // Only the shapes near the robot, to keep this quick on a phone.
      let reach = 0;
      for (let i = 0; i < points.length; i += 3) reach = Math.max(reach, Math.hypot(points[i], points[i + 1]));
      const near = shapes.filter((sh) => !ignore.includes(sh)
        && Math.hypot(sh.x - x, sh.y - y) < reach + gap + (sh.shape === 'box' ? Math.hypot(sh.sx, sh.sy) / 2 : sh.r));
      if (!near.length) return null;
      for (let i = 0; i < points.length; i += 3) {
        const px = x + c * points[i] - s * points[i + 1], py = y + s * points[i] + c * points[i + 1];
        for (const sh of near) if (inShape(sh, px, py, points[i + 2], gap)) return sh;
      }
      return null;
    },
    /** Puts the robot at a place from a shared link, kept inside the room. */
    putRobot(x, y, turn) {
      const inside = (v, [from, to]) => Math.min(to, Math.max(from, v));
      viewer.setPlace({ x: inside(x, size.x), y: inside(y, size.y), turn });
    },
    /** Hides the shapes, or shows them again. */
    show(on) { shown = on; group.visible = on && !!before; viewer.redraw(); },
  };
}
