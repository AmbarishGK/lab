// The 3D stage around the robot: scene, camera, lights, floor, grid, camera controls and
// the named camera views (Front, Side, Top, Under). Used by robot-viewer.js.
// On the pages of robots with a LiDAR view, openRoom() makes it as big as the room (room.js), setPlace()
// moves the robot in it, and setDark() gives it the LiDAR view's dark look.
// It does not know about joints; robot-viewer.js puts the robot model in `holder`.
import {
  Scene, PerspectiveCamera, Color, Group, Box3, Vector3,
  HemisphereLight, DirectionalLight, Mesh, PlaneGeometry, CircleGeometry, ShadowMaterial, GridHelper,
  MeshStandardMaterial, OrbitControls,
} from '../../vendor/lab-vendor.min.js';
import { isDark } from './viewer-format.js';

// Named camera views. URDF x points to the robot's front and y to its left;
// in the 3D scene they are +x and -z (y is up).
const VIEW_DIRS = { front: [1, 0, 0], side: [0, 0, -1], top: [0.001, 1, 0], under: [0.001, -1, 0] };
// How bright: the sky light, the main lamp and the second lamp.
const LIGHTS = [1.6, 2.2, 0.6];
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
  const ground = new Mesh(new PlaneGeometry(4, 4), shadowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  let grid = null;

  // Optional solid floor (the "Show a solid floor" check box). When it is on,
  // it takes the shadows and the see-through shadow plane is hidden.
  const floorMat = new MeshStandardMaterial({ color: 0xdde1e9, roughness: 0.95, metalness: 0 });
  const solidFloor = new Mesh(new CircleGeometry(1, 96), floorMat);
  solidFloor.rotation.x = -Math.PI / 2;
  solidFloor.receiveShadow = true;
  solidFloor.visible = false;
  scene.add(solidFloor);
  let darkLook = false; // the LiDAR view, see setDark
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

  // Fit the camera, lights and floor to the robot. Call it with the robot at its start pose.
  let homeView = null;          // where Reset view looks from: { target, pos }
  let robotView = null;         // the same for the robot alone; the named views (Front, Side, ...) use it
  function makeGrid(size, lines, height) {
    grid = new GridHelper(size, lines);
    grid.material.transparent = true;
    grid.material.depthWrite = false;
    grid.position.y = height; // just above the solid floor, so the lines stay sharp
    scene.add(grid);
  }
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
    makeGrid(radius * 4, 16, radius * 0.001);
    ground.scale.setScalar(radius * 2);
    solidFloor.scale.setScalar(radius * 2);
    updateStage();

    key.position.set(radius * 1.5, radius * 3, radius * 2);
    key.target.position.set(center.x, 0, center.z);
    const s = key.shadow.camera;
    s.left = s.bottom = -radius * 1.6; s.right = s.top = radius * 1.6;
    s.near = 0.01; s.far = radius * 8;
    s.updateProjectionMatrix();
    fill.position.set(-radius * 2, radius, -radius);

    const target = new Vector3(center.x, size.y * 0.42, center.z);
    const dir = new Vector3(...(viewDir || [1, 0.6, 1])).normalize();
    const dist = radius / Math.tan((camera.fov * Math.PI / 180) / 2) * 0.78;
    homeView = robotView = { target, pos: target.clone().addScaledVector(dir, dist) };
    controls.minDistance = radius * 0.6;
    controls.maxDistance = radius * 8;
    camera.near = radius / 100; camera.far = radius * 40;
    camera.updateProjectionMatrix();
    resetView();
    applyTheme();
  }
  // ---------- a room around the robot (only on pages with a LiDAR view, see room.js) ----------
  /**
   * Makes the floor, grid, shadows and zoom big enough for a room, and starts the camera with the room in view.
   * @param {object} r
   * @param {number[]} r.x, r.y   the room's floor from and to, in meters (x to the robot's front, y to its left)
   * @param {number[]} r.target   where the start view looks, in three.js (Y-up) axes
   * @param {number[]} r.dir      where it looks from: direction from the target
   * @param {number} r.distance   and how far away
   */
  function openRoom({ x, y, target, dir, distance }) {
    const w = x[1] - x[0], d = y[1] - y[0], cx = (x[0] + x[1]) / 2, cz = -(y[0] + y[1]) / 2;
    scene.remove(grid);
    grid.dispose();
    makeGrid(Math.max(w, d), Math.max(w, d) * 2, 0.002); // lines every half meter
    grid.position.x = cx; grid.position.z = cz;
    solidFloor.geometry = new PlaneGeometry(2, 2);
    for (const m of [ground, solidFloor]) { m.position.set(cx, 0, cz); m.scale.set(w / 2, d / 2, 1); }
    ground.scale.multiplyScalar(0.5); // its model is 4 m wide
    const half = Math.hypot(w, d) / 2;
    key.target.position.set(cx, 0, cz);
    key.position.set(cx + half, half * 2, cz + half * 1.33);
    key.shadow.mapSize.set(2048, 2048);
    if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } // make it again, at the new size
    key.shadow.normalBias = 0.01;
    const s = key.shadow.camera;
    s.left = s.bottom = -half; s.right = s.top = half;
    s.far = half * 5;
    s.updateProjectionMatrix();
    controls.maxDistance = 20;
    camera.far = 50;
    camera.updateProjectionMatrix();
    const at = new Vector3(...target);
    homeView = { target: at, pos: at.clone().addScaledVector(new Vector3(...dir).normalize(), distance) };
    updateStage();
    applyTheme();
    resetView();
  }
  // The LiDAR view's dark look: no solid floor or shadow, only the grid, and `light` times brighter lamps
  // (so a dark robot shows on the dark background). 0 goes back to the normal look.
  function setDark(light) {
    darkLook = !!light;
    [hemi, key, fill].forEach((l, i) => { l.intensity = LIGHTS[i] * (light || 1); });
    updateStage();
    applyTheme();
  }
  // Where the robot stands on the floor: x and y in meters from the start spot, turn in radians to the left.
  // The camera goes along with it.
  let place = { x: 0, y: 0, turn: 0 };
  let standing = 0; // the holder's height with the robot standing on the floor
  function setPlace({ x, y, turn, drop = 0 }) { // drop: how far the body sinks, in meters (while walking)
    const dx = x - place.x, dz = place.y - y;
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
  // One of the named views of the robot: 'front', 'side', 'top' or 'under', at the start view's distance.
  function showView(name) {
    if (!robotView || !VIEW_DIRS[name]) return;
    if (name === 'under' && solidOn()) return;
    const { target } = robotView, dist = robotView.pos.distanceTo(target);
    look(target, target.clone().addScaledVector(new Vector3(...VIEW_DIRS[name]).normalize(), dist), place.turn);
  }

  return {
    scene, camera, controls, holder,
    frameRobot, resetView, showView, openRoom, setDark, setPlace, updateStage,
    place: () => ({ ...place }),
    /** Show or hide the floor, grid and shadow. */
    setStageOn(on) { stageOn = on; updateStage(); },
  };
}
