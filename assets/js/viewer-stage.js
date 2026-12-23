// The 3D stage around the robot: scene, camera, lights, floor, grid, camera controls and
// the named camera views (Front, Side, Top, Under). Used by robot-viewer.js.
// showRoom() turns it into a wider stage with no floor, for the LiDAR view's room.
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
  let stageOn = true; // false hides the floor, grid and shadow (for clean images)
  const solidOn = () => !!floorToggle && floorToggle.checked;
  function updateStage() {
    solidFloor.visible = stageOn && solidOn();
    ground.visible = stageOn && !solidOn();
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
    const dark = isDark();
    shadowMat.opacity = dark ? 0.4 : 0.18;
    hemi.groundColor.set(dark ? 0x4a4f5c : 0x8a8f9c);
    floorMat.color.set(dark ? 0x3a3f4a : 0xdde1e9);
    if (grid) {
      grid.material.color = new Color(dark ? 0x4a5062 : 0xc9cfdc);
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
  let homeView = null;          // where Reset view and the named views look from
  let robotView = null;         // homeView for the robot alone
  let robotZoom = 0, robotFar = 0; // how far out the camera can go, and how far it sees, for the robot alone
  function frameRobot() {
    holder.updateMatrixWorld(true);
    const box = new Box3().setFromObject(holder);
    holder.position.y -= box.min.y;                  // stand on the floor
    holder.updateMatrixWorld(true);
    box.setFromObject(holder);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const radius = Math.max(size.x, size.y, size.z);

    grid = new GridHelper(radius * 4, 16);
    grid.material.transparent = true;
    grid.material.depthWrite = false;
    grid.position.y = radius * 0.001; // just above the solid floor, so the lines stay sharp
    scene.add(grid);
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
    robotZoom = radius * 8;
    robotFar = radius * 40;
    controls.minDistance = radius * 0.6;
    controls.maxDistance = robotZoom;
    camera.near = radius / 100; camera.far = robotFar;
    camera.updateProjectionMatrix();
    resetView();
    applyTheme();
  }
  // Room for a whole room around the robot (the LiDAR view): the camera can go farther out, Reset view
  // and the named views show the room, and the floor and grid are hidden.
  // view: { target: [x, y, z], dir: [x, y, z], distance } in three.js (Y-up) axes and light (how many times
  // brighter, so a dark robot shows on the dark background), or null to go back to the robot alone.
  // The camera itself moves only when resetView or showView is called next.
  function showRoom(view) {
    if (view) {
      const target = new Vector3(...view.target);
      homeView = { target, pos: target.clone().addScaledVector(new Vector3(...view.dir).normalize(), view.distance) };
    } else {
      homeView = robotView;
    }
    controls.maxDistance = view ? 25 : robotZoom;
    camera.far = view ? 60 : robotFar;
    camera.updateProjectionMatrix();
    [hemi, key, fill].forEach((l, i) => { l.intensity = LIGHTS[i] * (view ? view.light : 1); });
    stageOn = !view;
    updateStage();
  }
  // Back to the start camera view.
  function resetView() {
    if (!homeView) return;
    camera.position.copy(homeView.pos);
    controls.target.copy(homeView.target);
    controls.update();
    requestRender();
  }
  // One of the named views: 'front', 'side', 'top' or 'under', at the start view's distance.
  function showView(name) {
    if (!homeView || !VIEW_DIRS[name]) return;
    if (name === 'under' && solidOn()) return;
    const dist = homeView.pos.distanceTo(homeView.target);
    const dir = new Vector3(...VIEW_DIRS[name]).normalize();
    controls.target.copy(homeView.target);
    camera.position.copy(homeView.target).addScaledVector(dir, dist);
    controls.update();
    requestRender();
  }

  return {
    scene, camera, controls, holder,
    frameRobot, resetView, showView, showRoom, updateStage,
    /** Show or hide the floor, grid and shadow. */
    setStageOn(on) { stageOn = on; updateStage(); },
  };
}
