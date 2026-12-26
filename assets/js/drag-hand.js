// "Drag the hand" on the pages of robots with an arm: a ring sits on the gripper. Drag the ring, and all the
// joints of that arm turn so that the hand follows. A robot with two arms has two rings.
// Opened by panels.js. The page's config.js has a `hands` entry. The math is in arm-follow.js.
//
// Dragging another part of the robot still moves only that part's joint (viewer-drag.js).
import { Raycaster, Vector2, Vector3 } from '../../vendor/lab-vendor.min.js';
import { createFollower } from './arm-follow.js';

const SPEED = 240;      // small steps (1 degree for each joint) in a second, so the arm never jumps
const BUDGET_MS = 10;   // time for the math in one frame, so a slow phone keeps drawing
const KEY_STEP = 0.01;  // an arrow key moves the hand 1 cm
const FAR = 0.02;       // say why when the hand stays more than 2 cm behind
const ARROWS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/**
 * @param {object} viewer   from createRobotViewer
 * @param {object[]} hands  [{ link, at: [x, y, z], name }], see arm-follow.js; name is 'Left hand' or 'Right hand' on robots with two
 * @returns {{ show: Function, hide: Function }}
 */
export function openHands(viewer, hands) {
  const { robot, camera, viewport } = viewer;
  const layer = document.createElement('div');
  layer.className = 'hand-layer';
  layer.hidden = true;
  viewport.insertBefore(layer, viewport.querySelector('.viewer-bar')); // under the buttons
  const rings = hands.map((hand) => addRing(hand));
  let lastFrame = 0;

  function addRing(hand) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hand-ring';
    el.setAttribute('aria-label', `${hand.name || 'Hand'}: drag it, or press the arrow keys, to move the whole arm`);
    el.innerHTML = '<span class="hand-tip" aria-hidden="true">Drag me</span>';
    layer.appendChild(el);

    const arm = createFollower(robot, hand, viewer.jointNames());
    // target: where the hand should go, in the robot's own frame, or null when there is nothing to do.
    // drag: while the ring is held { id, at, normal, offset }, see pointOn.
    const ring = { el, arm, target: null, drag: null };

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || ring.drag) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      viewer.stopAll();
      // The hand moves in the plane that faces the camera, at the depth where it is now.
      const at = robot.localToWorld(arm.handPoint());
      const normal = camera.getWorldDirection(new Vector3());
      const grabbed = pointOn({ at, normal }, e);
      if (!grabbed) return;
      ring.drag = { id: e.pointerId, at, normal, offset: at.clone().sub(grabbed) };
      el.setPointerCapture(e.pointerId);
      layer.classList.add('is-used'); // hides "Drag me"
      el.classList.add('is-held');
    });
    el.addEventListener('pointermove', (e) => {
      if (!ring.drag || e.pointerId !== ring.drag.id) return;
      const point = pointOn(ring.drag, e);
      if (point) goTo(ring, point.add(ring.drag.offset));
    });
    const letGo = (e) => {
      if (!ring.drag || e.pointerId !== ring.drag.id) return;
      ring.drag = null;
      ring.target = null; // the arm stops where it is
      el.classList.remove('is-held', 'is-behind');
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, letGo);

    el.addEventListener('keydown', (e) => {
      const way = ARROWS[e.key];
      if (!way || ring.drag) return;
      e.preventDefault();
      layer.classList.add('is-used');
      const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const from = robot.localToWorld(ring.target ? ring.target.clone() : arm.handPoint());
      goTo(ring, from.addScaledVector(right, way[0] * KEY_STEP).addScaledVector(up, way[1] * KEY_STEP));
    });
    return ring;
  }

  const raycaster = new Raycaster(), ndc = new Vector2();
  // The point under the pointer, on the plane through `at` that has this normal, or null.
  function pointOn({ at, normal }, e) {
    const r = layer.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const { origin, direction } = raycaster.ray;
    const far = at.clone().sub(origin).dot(normal) / direction.dot(normal);
    return far > 0 && Number.isFinite(far) ? origin.clone().addScaledVector(direction, far) : null;
  }

  function goTo(ring, worldPoint) {
    ring.target = robot.worldToLocal(worldPoint);
    viewer.redraw();
  }

  // Move the arm some small steps toward its target, with the page's joint limits, locks and collision check.
  function follow(ring, steps) {
    const { arm, target } = ring;
    viewer.stopAll(); // the hand wins over a pose or a motion that was still on its way
    const locks = viewer.locks();
    const now = viewer.trySteps((tryPose) => {
      const until = performance.now() + BUDGET_MS;
      return arm.moveToward(target, steps, locks, tryPose, () => performance.now() > until);
    });
    if (now.state === 'moving') { viewer.redraw(); return; }
    ring.target = null; // wait for the next move of the pointer
    const behind = arm.handPoint().distanceTo(target) > FAR;
    ring.el.classList.toggle('is-behind', behind && !!ring.drag);
    if (now.state === 'blocked') viewer.setPose(now.values); // once more, so that the page says what is in the way
    else if (now.state === 'limit' && (behind || !ring.drag)) viewer.showNote(whyNot(arm, now.atLimit, locks));
  }

  // "Closer" is only from this pose: the arm may reach the point another way round, so the text does not say "cannot reach".
  function whyNot(arm, atLimit, locks) {
    const info = new Map(viewer.joints().map((j) => [j.name, `J${j.num} ${j.label}`]));
    const locked = arm.names.filter((name) => locks.has(name));
    const list = (names) => names.slice(0, 2).map((name) => info.get(name)).join(' and ');
    return ['The hand gets no closer this way. Try another way round.',
      atLimit.length ? `${list(atLimit)} ${atLimit.length > 1 ? 'are' : 'is'} at the end of ${atLimit.length > 1 ? 'their' : 'its'} range.` : '',
      locked.length ? `${list(locked)} ${locked.length > 1 ? 'are' : 'is'} locked.` : ''].filter(Boolean).join(' ');
  }

  // Before each frame is drawn: move the arms, then put the rings on the hands.
  const spot = new Vector3();
  function frame() {
    if (layer.hidden) return;
    const now = performance.now();
    const steps = Math.max(1, Math.round((Math.min(now - lastFrame, 50) / 1000) * SPEED));
    lastFrame = now;
    camera.updateMatrixWorld();
    for (const ring of rings) {
      if (ring.target) follow(ring, steps);
      robot.localToWorld(ring.arm.handPoint(spot)).project(camera);
      ring.el.hidden = spot.z > 1; // behind the camera
      const x = ((spot.x + 1) / 2) * viewport.clientWidth, y = ((1 - spot.y) / 2) * viewport.clientHeight;
      ring.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
  viewer.onFrame(frame);

  return {
    show() { layer.hidden = false; viewer.redraw(); },
    hide() {
      layer.hidden = true;
      for (const ring of rings) { ring.target = null; ring.drag = null; ring.el.classList.remove('is-held', 'is-behind'); }
    },
  };
}
