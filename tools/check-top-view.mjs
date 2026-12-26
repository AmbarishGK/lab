// Checks the "Top" view in the room (lookFromAbove in assets/js/viewer-stage.js, and the arrow in room.js).
// Usage (from this folder, after `npm install`): node check-top-view.mjs      Exits with 1 when a check fails.
//
// It uses the page's own camera code with a stand-in for the page, on a wide, a square and a narrow screen:
//   fits    every wall is on the screen, up to its top, and the room is not much smaller than the screen.
//   map     the front of the room is at the top of the screen, and the robot's left is on the left.
//   still   the camera stays where it is while the robot moves; in the start view it goes along with the robot.
//   arrow   the orange arrow shows only from above, in front of the robot, and turns with it.
//   alone   without a room, Top shows the robot from close by, as before.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseHTML } from 'linkedom';

const lab = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (file) => import(pathToFileURL(path.join(lab, file)));
const { document, window } = parseHTML('<!doctype html><html><body><div id="viewport"></div></body></html>');
globalThis.document = document;
globalThis.window = window;
globalThis.matchMedia = () => ({ matches: true }); // less motion: the camera jumps
globalThis.MutationObserver = class { observe() {} };
const { Mesh, BoxGeometry, Vector3 } = await load('vendor/lab-vendor.min.js');
const { createStage } = await load('assets/js/viewer-stage.js');
const { addRoom, ROOM, ROOM_SHAPES } = await load('assets/js/room.js');

let fails = 0;
const report = (ok, text) => { if (!ok) fails++; console.log(`  ${ok ? 'PASS' : 'FAIL'} ${text}`); };
const near = (a, b, gap = 1e-3) => a.every((v, i) => Math.abs(v - b[i]) < gap);

for (const [name, aspect] of [['wide', 1.6], ['square', 1], ['narrow', 0.6]]) {
  console.log(`${name} screen`);
  // What the camera controls need of the 3D view's canvas.
  const canvas = { style: {}, addEventListener() {}, removeEventListener() {}, getRootNode: () => canvas, ownerDocument: document };
  const stage = createStage({ canvas, requestRender() {} });
  stage.camera.aspect = aspect;
  stage.camera.updateProjectionMatrix();
  const robot = new Mesh(new BoxGeometry(0.6, 0.4, 0.3)); // 0.3 m from its middle to its front
  stage.holder.add(robot);
  stage.frameRobot();
  const frames = [], getView = () => [...stage.camera.position.toArray(), ...stage.controls.target.toArray()];
  const viewer = { ...stage, robot, room: null, getView, onReady: (f) => f(viewer), onFrame: (f) => frames.push(f), redraw() {} };
  addRoom(viewer, { room: { view: { target: [0.8, 0.5, 0], dir: [-0.8, 0.5, 0.8], distance: 3.6 } } });
  const arrow = stage.scene.getObjectByName('heading');
  const draw = () => frames.forEach((f) => f());
  // Where a spot in the room (x front, y left, z up) is on the screen: -1 to 1, to the right and up.
  const onScreen = (x, y, z) => { stage.camera.updateMatrixWorld(true); return new Vector3(x, z, -y).project(stage.camera); };

  stage.showView('top');
  const alone = getView();
  report(alone[1] < 3 && !stage.fromAbove(), `alone: Top is ${alone[1].toFixed(1)} m above the robot`);
  viewer.room.open(); draw();
  report(!arrow.visible, 'arrow: not in the start view');
  const start = getView();
  stage.setPlace({ x: 0.5, y: 0.2, turn: 0 });
  report(near(getView(), start.map((v, i) => v + [0.5, 0, -0.2][i % 3])), 'still: in the start view the camera goes along');

  stage.showView('top'); draw();
  let most = 0;
  for (const sh of ROOM_SHAPES.filter((s) => s.inside)) {
    for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const z of [0, sh.z + sh.sz]) {
      const p = onScreen(sh.x + i * sh.sx, sh.y + j * sh.sy, z);
      most = Math.max(most, Math.abs(p.x), Math.abs(p.y));
    }
  }
  report(most <= 1 && most > 0.85, `fits: the walls reach ${(most * 100).toFixed(0)}% of the way to the edge of the screen`);
  const front = onScreen(ROOM.x[1], 0, 0), back = onScreen(ROOM.x[0], 0, 0), left = onScreen(1, ROOM.y[1], 0);
  report(front.y > 0 && back.y < 0 && Math.abs(front.x) < 0.01 && left.x < 0 && Math.abs(left.y) < 0.01, 'map: front is up and left is left');

  const top = getView();
  stage.setPlace({ x: 1, y: -1, turn: Math.PI / 2 }); draw();
  report(near(getView(), top), 'still: from above the camera stays');
  // The robot faces left now, so the arrow is to its left (y is -z in the scene).
  report(arrow.visible && Math.abs(arrow.position.x - 1) < 1e-6 && -arrow.position.z > -1 + 0.3 && -arrow.position.z < 0.5 && arrow.rotation.z === Math.PI / 2, 'arrow: in front of the robot, and turned with it');
  viewer.room.asSeen(() => report(!arrow.visible, "arrow: not in the robot's own camera pictures"));

  viewer.room.close(); draw();
  report(!arrow.visible && near(getView(), alone, 2e-3), 'alone: closing the room brings the camera back');
}
console.log(fails ? `${fails} check(s) failed.` : 'All Top view checks pass.');
process.exit(fails ? 1 : 0);
