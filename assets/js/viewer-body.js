// Points on the robot's surface, a few centimeters apart. move.js uses them to stop the robot before it
// drives into something. (collision.js has a finer check, for the robot against itself.)
import { Vector3 } from '../../vendor/lab-vendor.min.js';

const CELL = 0.04; // meters: at most one point in each cube of this size
const cellOf = (p) => (Math.round(p.x / CELL) + 500) * 1e6 + (Math.round(p.y / CELL) + 500) * 1e3 + Math.round(p.z / CELL) + 500;

// The points of one mesh, in its own axes. Made once, because it goes through every triangle.
const clouds = new WeakMap();
function cloudOf(mesh) {
  if (clouds.has(mesh)) return clouds.get(mesh);
  const { position } = mesh.geometry.attributes, { index } = mesh.geometry;
  const size = mesh.getWorldScale(new Vector3()); // the files store sizes scaled, so turn them into meters here
  const cells = new Map(); // a cube's number -> the point in it
  const v = [new Vector3(), new Vector3(), new Vector3()], p = new Vector3();
  const count = index ? index.count : position.count;
  for (let i = 0; i < count; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(position, index ? index.getX(i + k) : i + k).multiply(size);
    // Points over the triangle, close enough together to leave no hole.
    const longest = Math.max(v[0].distanceTo(v[1]), v[0].distanceTo(v[2]), v[1].distanceTo(v[2]));
    const steps = Math.min(50, Math.ceil(longest / CELL)) || 1;
    for (let a = 0; a <= steps; a++) {
      for (let b = 0; a + b <= steps; b++) {
        p.copy(v[0]).multiplyScalar(steps - a - b).addScaledVector(v[1], a).addScaledVector(v[2], b).divideScalar(steps);
        const cell = cellOf(p);
        if (!cells.has(cell)) cells.set(cell, p.clone().divide(size));
      }
    }
  }
  const cloud = [...cells.values()];
  clouds.set(mesh, cloud);
  return cloud;
}

/**
 * The points of the robot in its own frame on the floor (meters: x front, y left, z up from the floor),
 * as one list x, y, z, x, y, z, ...
 * @param {object} robot       the urdf-loader robot
 * @param {object} holder      the group it stands in (viewer-stage.js)
 * @param {object[]} [poses]   more poses to add, { joint: value }, such as the two ends of a step
 */
export function bodyPoints(robot, holder, poses = []) {
  const cells = new Map(), p = new Vector3();
  function addPose() {
    holder.updateMatrixWorld(true);
    robot.traverse((m) => {
      if (!m.isMesh) return;
      for (const q of cloudOf(m)) {
        holder.worldToLocal(p.copy(q).applyMatrix4(m.matrixWorld));
        const cell = cellOf(p);
        if (!cells.has(cell)) cells.set(cell, [p.x, p.y, p.z + holder.position.y]);
      }
    });
  }
  addPose();
  if (poses.length) {
    const was = Object.keys(poses[0]).map((name) => [name, robot.joints[name].angle]);
    for (const pose of poses) {
      for (const [name, value] of Object.entries(pose)) robot.setJointValue(name, value);
      addPose();
    }
    for (const [name, value] of was) robot.setJointValue(name, value);
    holder.updateMatrixWorld(true);
  }
  return Float32Array.from([...cells.values()].flat());
}
