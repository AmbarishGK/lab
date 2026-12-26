// The 3D stage around the robot: scene, camera, lights, floor, grid, camera controls and
// the named camera views (Front, Side, Top, Under). Used by robot-viewer.js.
// For the LiDAR mode, openRoom() makes it as big as the room (room.js) and closeRoom() makes it small again,
// setPlace() moves the robot in the room, and setDark() gives it the point cloud's dark look.
// It does not know about joints; robot-viewer.js puts the robot model in `holder`.
import {
  Scene, PerspectiveCamera, Color, Group, Box3, Vector3,
  HemisphereLight, DirectionalLight, Mesh, PlaneGeometry, CircleGeometry, ShadowMaterial, GridHelper,
  MeshStandardMaterial, OrbitControls,
} from '../../vendor/lab-vendor.min.js';
import { isDark } from './viewer-format.js';
import { prefersLessMotion } from './motion.js';

// Named camera views. URDF x points to the robot's front and y to its left;
// in the 3D scene they are +x and -z (y is up).
const VIEW_DIRS = { front: [1, 0, 0], side: [0, 0, -1], top: [0.001, 1, 0], under: [0.001, -1, 0] };
// In a room, Top looks at the whole room from straight above, with the front of the room at the top of the screen.
// The camera counts as "from above" when it looks this steeply down (1 is straight down), from at least this far (meters).
const STEEP = 0.95, HIGH = 5;
// How bright: the sky light, the main lamp and the second lamp.
const LIGHTS = [1.6, 2.2, 0.6];
const GLIDE_MS = 700; // time for the camera to go to the room and back
// The "Show a solid floor" choice is remembered in this browser under this key.
const FLOOR_KEY = 'lab-solid-floor';

/**
 * @param {object} s
 * @param {HTMLCanvasElement} s.canvas          the renderer's canvas (the camera controls listen on it)
 * @param {Function} s.requestRender            asks the viewer to draw a new frame
 * @param {HTMLInputElement} [s.floorToggle]    "Show a solid floor" check box
 * @param {HTMLButtonElement} [s.underButton]   "Under" view button (off while the solid floor is on)
 * @param {number[]} [s.viewDir]                start camera direction from the robot, in three.js (Y-up) axes
 */
export function createStage({ canvas, requestRender, floorToggle, underButton, viewDir }) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.01, 20);
  const hemi = new HemisphereLight(0xffffff, 0x8a8f9c, LIGHTS[0]);
  scene.add(hemi);
  const key = new DirectionalLight(0xffffff, LIGHTS[1]);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  const fill = new DirectionalLight(0xffffff, LIGHTS[2]);
  scene.add(fill);

  const shadowMat = new ShadowMaterial({ opacity: 0.18 });
  // Floor shapes: for the shadows of the robot alone, for its solid floor, and for both in a room.
  const WIDE = new PlaneGeometry(4, 4), ROUND = new CircleGeometry(1, 96), SQUARE = new PlaneGeometry(2, 2);
  const ground = new Mesh(WIDE, shadowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  let grid = null;

  // Optional solid floor (the "Show a solid floor" check box). When it is on,
  // it takes the shadows and the see-through shadow plane is hidden.
  const floorMat = new MeshStandardMaterial({ color: 0xdde1e9, roughness: 0.95, metalness: 0 });
  const solidFloor = new Mesh(ROUND, floorMat);
  solidFloor.rotation.x = -Math.PI / 2;
  solidFloor.receiveShadow = true;
  solidFloor.visible = false;
  scene.add(solidFloor);
  let darkLook = false; // the point cloud's look, see setDark
  let stageOn = true; // false hides the floor, grid and shadow (for clean images)
  const solidOn = () => !!floorToggle && floorToggle.checked;
  function updateStage() {
    solidFloor.visible = stageOn && solidOn() && !darkLook;
    ground.visible = stageOn && !solidOn() && !darkLook;
    if (grid) grid.visible = stageOn;
    controls.maxPolarAngle = solidOn() ? ABOVE_FLOOR : ANY_ANGLE;
    controls.update(); // moves the camera back above a solid floor if it was under it
    if (underButton) {
      underButton.disabled = solidOn();
      underButton.title = solidOn() ? 'Turn off the solid floor to look from under the robot' : '';
    }
    requestRender();
  }
  if (floorToggle) {
    try { const v = localStorage.getItem(FLOOR_KEY); if (v !== null) floorToggle.checked = v === '1'; } catch { /* no storage */ }
    floorToggle.addEventListener('change', () => {
      try { localStorage.setItem(FLOOR_KEY, floorToggle.checked ? '1' : '0'); } catch { /* no storage */ }
      updateStage();
    });
  }

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.screenSpacePanning = true;
  // Stay above a solid floor. With the see-through floor you may look from under the robot.
  const ABOVE_FLOOR = Math.PI * 0.495, ANY_ANGLE = Math.PI * 0.995;
  controls.maxPolarAngle = ABOVE_FLOOR;

  // Colors that follow the light or dark theme.
  function applyTheme() {
    const dark = isDark() || darkLook;
    shadowMat.opacity = dark ? 0.4 : 0.18;
    hemi.groundColor.set(dark ? 0x4a4f5c : 0x8a8f9c);
    floorMat.color.set(dark ? 0x3a3f4a : 0xdde1e9);
    if (grid) {
      grid.material.color = new Color(darkLook ? 0x6a7390 : dark ? 0x4a5062 : 0xc9cfdc);
      grid.material.opacity = dark ? 0.5 : 0.6;
    }
    requestRender();
  }
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // The robot model goes in here.
  const holder = new Group();
  holder.rotation.x = -Math.PI / 2; // URDF is Z-up, three.js is Y-up
  scene.add(holder);

  // ---------- how big the stage is: the robot alone, or a room ----------
  let homeView = null;          // where Reset view looks from: { target, pos }
  let robotView = null;         // the same for the robot alone; the named views (Front, Side, ...) use it
  let robotStage = null;        // the stage's size for the robot alone, see setStage
  let openedRoom = null;        // the room that is open now (see openRoom), or null
  let standing = 0;             // the holder's height with the robot standing on the floor

  /**
   * Fits the floor, grid, lights and zoom to what is on the stage.
   * @param {object} v
   * @param {number[]} v.center    the middle of the floor, x and z in the scene
   * @param {number[]} v.floor     half the solid floor's size, along x and z
   * @param {number[]} v.grid      the grid's size, its number of lines, and its height (just above the solid floor, so the lines stay sharp)
   * @param {number[]} v.lamp      the main lamp's place
   * @param {number[]} v.lampTo    where it shines on the floor, x and z
   * @param {number} v.shadow      half the size of the area with shadows
   * @param {number} v.zoomOut     how far away the camera can go
   * @param {boolean} [v.inRoom]   a room's square floor, and sharper shadows
   */
  function setStage({ center: [x, z], floor, grid: [size, lines, height], lamp, lampTo, shadow, zoomOut, inRoom }) {
    if (grid) { scene.remove(grid); grid.dispose(); }
    grid = new GridHelper(size, lines);
    grid.material.transparent = true;
    grid.material.depthWrite = false;
    grid.position.set(x, height, z);
    scene.add(grid);

    solidFloor.geometry = inRoom ? SQUARE : ROUND;
    ground.geometry = inRoom ? SQUARE : WIDE;
    for (const m of [ground, solidFloor]) { m.position.set(x, 0, z); m.scale.set(floor[0], floor[1], 1); }

    key.position.set(...lamp);
    key.target.position.set(lampTo[0], 0, lampTo[1]);
    key.shadow.mapSize.setScalar(inRoom ? 2048 : 1024);
    if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } // made again, at the new size
    key.shadow.normalBias = inRoom ? 0.01 : 0;
    const s = key.shadow.camera;
    s.left = s.bottom = -shadow; s.right = s.top = shadow;
    s.near = 0.01; s.far = shadow * 5;
    s.updateProjectionMatrix();

    controls.maxDistance = zoomOut;
    camera.far = zoomOut * 5;
    camera.updateProjectionMatrix();
    updateStage();
    applyTheme();
  }

  // Fit the stage to the robot. Call it with the robot at its start pose.
  function frameRobot() {
    holder.updateMatrixWorld(true);
    const box = new Box3().setFromObject(holder);
    holder.position.y -= box.min.y;                  // stand on the floor
    holder.updateMatrixWorld(true);
    box.setFromObject(holder);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const radius = Math.max(size.x, size.y, size.z);
    standing = holder.position.y;

    fill.position.set(-radius * 2, radius, -radius);
    controls.minDistance = radius * 0.6;
    camera.near = radius / 100;
    const target = new Vector3(center.x, size.y * 0.42, center.z);
    const dir = new Vector3(...(viewDir || [1, 0.6, 1])).normalize();
    const dist = radius / Math.tan((camera.fov * Math.PI / 180) / 2) * 0.78;
    homeView = robotView = { target, pos: target.clone().addScaledVector(dir, dist) };
    robotStage = {
      center: [0, 0], floor: [radius * 2, radius * 2], grid: [radius * 4, 16, radius * 0.001],
      lamp: [radius * 1.5, radius * 3, radius * 2], lampTo: [center.x, center.z], shadow: radius * 1.6, zoomOut: radius * 8,
    };
    setStage(robotStage);
    resetView();
  }

  /**
   * Makes the stage big enough for a room, and moves the camera to see it.
   * @param {object} r
   * @param {number[]} r.x, r.y   the room's floor from and to, in meters (x to the robot's front, y to its left)
   * @param {number} [r.height]   its walls' height. Then Top shows the whole room; without walls it shows the robot
   * @param {number[]} r.target   where the room's start view looks, in three.js (Y-up) axes
   * @param {number[]} r.dir      where it looks from: direction from the target
   * @param {number} r.distance   and how far away
   */
  function openRoom({ x, y, height, target, dir, distance }) {
    openedRoom = { x, y, height };
    const w = x[1] - x[0], d = y[1] - y[0], cx = (x[0] + x[1]) / 2, cz = -(y[0] + y[1]) / 2;
    const half = Math.hypot(w, d) / 2, side = Math.max(w, d);
    setStage({
      center: [cx, cz], floor: [w / 2, d / 2], grid: [side, side * 2, 0.002], // lines every half meter
      lamp: [cx + half, half * 2, cz + half * 1.33], lampTo: [cx, cz], shadow: half, zoomOut: 20, inRoom: true,
    });
    const at = new Vector3(...target);
    homeView = { target: at, pos: at.clone().addScaledVector(new Vector3(...dir).normalize(), distance) };
    glideTo(homeView);
  }
  /** Back to the robot alone, at its start spot, with the camera at `view` ([x, y, z, targetX, targetY, targetZ]). */
  function closeRoom(view) {
    setPlace({ x: 0, y: 0, turn: 0 });
    openedRoom = null;
    setStage(robotStage);
    homeView = robotView;
    glideTo({ pos: new Vector3(...view.slice(0, 3)), target: new Vector3(...view.slice(3)) });
  }

  // ---------- the camera ----------
  // Moves the camera to a view in a short glide, so you can follow where it goes. Anything else that moves
  // the camera (a drag, a view button, a shared link) stops the glide.
  let glide = null; // { from, to, start }
  function glideTo(to) {
    if (prefersLessMotion()) { look(to.target, to.pos); return; }
    glide = { from: { pos: camera.position.clone(), target: controls.target.clone() }, to, start: performance.now() };
    requestRender();
  }
  const stopGlide = () => { glide = null; };
  controls.addEventListener('start', stopGlide);
  canvas.addEventListener('wheel', stopGlide, { passive: true });
  /** Call this before each frame. */
  function stepGlide() {
    if (!glide) return;
    const { from, to, start } = glide, t = Math.min(1, (performance.now() - start) / GLIDE_MS), k = t * t * (3 - 2 * t);
    camera.position.lerpVectors(from.pos, to.pos, k);
    controls.target.lerpVectors(from.target, to.target, k);
    if (t === 1) glide = null;
    requestRender();
  }

  // ---------- the point cloud's look, and the robot's place ----------
  // The point cloud's dark look: no solid floor or shadow, only the grid, and `light` times brighter lamps
  // (so a dark robot shows on the dark background). 0 goes back to the normal look.
  function setDark(light) {
    darkLook = !!light;
    [hemi, key, fill].forEach((l, i) => { l.intensity = LIGHTS[i] * (light || 1); });
    updateStage();
    applyTheme();
  }
  // Runs f with the normal lamps, for a picture of the scene as it is (stereo.js).
  function asSeen(f) {
    const lamps = [hemi, key, fill], was = lamps.map((l) => l.intensity);
    lamps.forEach((l, i) => { l.intensity = LIGHTS[i]; });
    try { f(); } finally { lamps.forEach((l, i) => { l.intensity = was[i]; }); }
  }
  /** Does the camera look down on the whole room? Then the page is like a map, see setPlace and room.js. */
  function fromAbove() {
    const height = camera.position.y - controls.target.y, far = camera.position.distanceTo(controls.target);
    return !!(openedRoom && openedRoom.height) && far > HIGH && height > STEEP * far;
  }
  // Where the robot stands on the floor: x and y in meters from the start spot, turn in radians to the left.
  // The camera goes along with it, but not from above: there the room stays still and you see the robot move in it.
  let place = { x: 0, y: 0, turn: 0 };
  function setPlace({ x, y, turn, drop = 0 }) { // drop: how far the body sinks, in meters (while walking)
    const follow = !fromAbove(), dx = follow ? x - place.x : 0, dz = follow ? place.y - y : 0;
    if (glide) for (const v of [glide.from.pos, glide.from.target, glide.to.pos, glide.to.target]) { v.x += dx; v.z += dz; }
    place = { x, y, turn };
    holder.position.set(x, standing - drop, -y);
    holder.rotation.z = turn;
    camera.position.x += dx; camera.position.z += dz;
    controls.target.x += dx; controls.target.z += dz;
    controls.update();
    requestRender();
  }
  // Moves the camera to a view that was made for the robot at its start spot.
  function look(target, pos, turn = 0) {
    stopGlide();
    const up = new Vector3(0, 1, 0), here = new Vector3(place.x, 0, -place.y);
    controls.target.copy(target).applyAxisAngle(up, turn).add(here);
    camera.position.copy(pos).applyAxisAngle(up, turn).add(here);
    controls.update();
    requestRender();
  }
  // Back to the start camera view.
  function resetView() {
    if (homeView) look(homeView.target, homeView.pos);
  }
  // The whole room from straight above, as big as it fits. The tops of the walls are nearer, so they need the most space.
  function lookFromAbove({ x, y, height }) {
    stopGlide();
    const long = (x[1] - x[0]) / 2, wide = (y[1] - y[0]) / 2; // half the room, up and across the screen
    const far = Math.max(long, wide / camera.aspect) / Math.tan(camera.fov * Math.PI / 360) * 1.05 + height;
    controls.target.set((x[0] + x[1]) / 2, 0, -(y[0] + y[1]) / 2);
    camera.position.copy(controls.target).add(new Vector3(-0.001 * far, far, 0)); // a hair behind, so the front is up
    controls.update();
    requestRender();
  }
  // One of the named views of the robot: 'front', 'side', 'top' or 'under', at the start view's distance.
  function showView(name) {
    if (!robotView || !VIEW_DIRS[name]) return;
    if (name === 'under' && solidOn()) return;
    if (name === 'top' && openedRoom && openedRoom.height) { lookFromAbove(openedRoom); return; }
    const { target } = robotView, dist = robotView.pos.distanceTo(target);
    look(target, target.clone().addScaledVector(new Vector3(...VIEW_DIRS[name]).normalize(), dist), place.turn);
  }

  return {
    scene, camera, controls, holder,
    frameRobot, resetView, showView, openRoom, closeRoom, setDark, asSeen, setPlace, fromAbove, updateStage, stepGlide, stopGlide,
    glidingTo: () => glide && glide.to,
    place: () => ({ ...place }),
    /** Show or hide the floor, grid and shadow. */
    setStageOn(on) { stageOn = on; updateStage(); },
  };
}
