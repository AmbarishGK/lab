// Self-collision check for a robot loaded with urdf-loader.
//
// When the model has loaded, the surface of each link's meshes is sampled into
// small cubes (voxels) in that link's own frame. To test a pose, the voxels of
// one link are moved into the frame of another link and looked up there: a hit
// means the two surfaces are within about one voxel of each other.
//
// A parent and child link always touch at the joint between them, so those pairs
// are skipped. Other pairs that touch by design can be listed in `ignore`.
// The floor is the plane under the lowest point of the root link. With floor: 'start'
// it is the plane under the lowest point of the whole robot when the check is built
// (for legged robots, whose feet stand on the floor and whose body is held still).
import { Matrix4, Vector3 } from '../../vendor/lab-vendor.min.js';

// Cell index -> one number. Each axis gets 11 bits, so a link may span
// +-1024 cells (about +-4 m at 4 mm), far more than any link needs.
const OFF = 1024, SPAN = 2048;
const keyOf = (x, y, z) => ((x + OFF) * SPAN + (y + OFF)) * SPAN + (z + OFF);

/**
 * @param {object} robot  URDFRobot from urdf-loader, with all meshes loaded
 * @param {object} [opt]
 * @param {number} [opt.voxel=0.004]   voxel size in meters (URDF units)
 * @param {string[][]} [opt.ignore]    extra link pairs to skip, e.g. [['base_link', 'shoulder_link']]
 * @param {boolean|string} [opt.floor=true]  also report links that go below the floor;
 *                                     'start' puts the floor under the robot's lowest point at build time
 * @param {number} [opt.floorMargin=0] how far (meters) a link may dip under the floor before it counts
 */
export function createCollisionChecker(robot, opt = {}) {
  const voxel = opt.voxel || 0.004;
  const inv = 1 / voxel;
  const skip = new Set();
  const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  for (const [a, b] of opt.ignore || []) skip.add(pairKey(a, b));

  robot.updateMatrixWorld(true);
  const rootInv = new Matrix4().copy(robot.matrixWorld).invert();
  const tmp = new Matrix4();
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), p = new Vector3();

  // ---------- sample every link ----------
  const links = [];
  for (const link of Object.values(robot.links)) {
    const meshes = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (ch.isURDFJoint) continue;
        if (ch.isMesh) meshes.push(ch);
        walk(ch);
      }
    };
    walk(link);
    if (!meshes.length) continue;

    const linkInv = new Matrix4().copy(link.matrixWorld).invert();
    const cells = new Set();
    const pts = [];
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    const add = (v) => {
      const x = Math.floor(v.x * inv), y = Math.floor(v.y * inv), z = Math.floor(v.z * inv);
      const k = keyOf(x, y, z);
      if (cells.has(k)) return;
      cells.add(k);
      // store the cell center
      const cx = (x + 0.5) * voxel, cy = (y + 0.5) * voxel, cz = (z + 0.5) * voxel;
      pts.push(cx, cy, cz);
      if (cx < min[0]) min[0] = cx; if (cy < min[1]) min[1] = cy; if (cz < min[2]) min[2] = cz;
      if (cx > max[0]) max[0] = cx; if (cy > max[1]) max[1] = cy; if (cz > max[2]) max[2] = cz;
    };
    for (const m of meshes) {
      // Mesh frame -> link frame. This also undoes the GLB position quantization.
      tmp.multiplyMatrices(linkInv, m.matrixWorld);
      const pos = m.geometry.getAttribute('position');
      const index = m.geometry.getIndex();
      const n = index ? index.count : pos.count;
      const at = (i, out) => out.fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(tmp);
      for (let i = 0; i < n; i += 3) {
        at(i, a); at(i + 1, b); at(i + 2, c);
        const edge = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
        // Sample at half a voxel so every cell the triangle passes through is hit.
        const steps = Math.max(1, Math.ceil(edge * inv * 2));
        for (let u = 0; u <= steps; u++) {
          for (let w = 0; w <= steps - u; w++) {
            const s = u / steps, t = w / steps;
            p.set(
              a.x + (b.x - a.x) * s + (c.x - a.x) * t,
              a.y + (b.y - a.y) * s + (c.y - a.y) * t,
              a.z + (b.z - a.z) * s + (c.z - a.z) * t);
            add(p);
          }
        }
      }
    }
    links.push({
      name: link.name, link, cells, pts: new Float32Array(pts),
      min: new Vector3(...min), max: new Vector3(...max),
      toRoot: new Matrix4(), fromRoot: new Matrix4(),
    });
  }

  // Parent and child links touch at their joint.
  for (const j of Object.values(robot.joints)) {
    const parentLink = j.parent && j.parent.isURDFLink ? j.parent.name : null;
    for (const ch of j.children) {
      if (ch.isURDFLink && parentLink) skip.add(pairKey(parentLink, ch.name));
    }
  }
  // Note: links joined by a fixed joint never move apart. If a robot has two such links
  // that both have meshes and touch, list the pair in `ignore`. (The SO-101 has none:
  // its only fixed joint holds a frame link with no meshes.)

  const rootLink = links.find((l) => l.link === robot) || links[0];
  rootLink.link.updateMatrixWorld(true);
  // Floor height in the root frame (URDF is Z-up): lowest point of the root link,
  // or of every link when floor is 'start'.
  let floorZ = Infinity;
  for (const L of (opt.floor === 'start' ? links : [rootLink])) {
    const m = new Matrix4().multiplyMatrices(rootInv, L.link.matrixWorld);
    const v = new Vector3();
    for (let i = 0; i < L.pts.length; i += 3) {
      v.set(L.pts[i], L.pts[i + 1], L.pts[i + 2]).applyMatrix4(m);
      if (v.z < floorZ) floorZ = v.z;
    }
  }

  // Each pair keeps the last pose of B in A's frame and the answer for it. Moving one
  // joint leaves most pairs where they were, so their answer is reused (a big win on
  // robots with many links, like a humanoid with two hands).
  const pairs = [];
  for (let i = 0; i < links.length; i++) {
    for (let k = i + 1; k < links.length; k++) {
      if (skip.has(pairKey(links[i].name, links[k].name))) continue;
      // Test the smaller set of voxels against the larger one.
      const [A, B] = links[k].pts.length > links[i].pts.length ? [links[k], links[i]] : [links[i], links[k]];
      pairs.push({ A, B, names: [links[i].name, links[k].name], last: new Float64Array(16).fill(NaN), hit: false });
    }
  }

  const rel = new Matrix4();
  const q = new Vector3();
  const corner = new Vector3();

  // Do the bounding boxes of B (moved by m into A's frame) and A overlap?
  function boxesOverlap(A, B, m) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let n = 0; n < 8; n++) {
      corner.set(n & 1 ? B.max.x : B.min.x, n & 2 ? B.max.y : B.min.y, n & 4 ? B.max.z : B.min.z).applyMatrix4(m);
      lo[0] = Math.min(lo[0], corner.x); lo[1] = Math.min(lo[1], corner.y); lo[2] = Math.min(lo[2], corner.z);
      hi[0] = Math.max(hi[0], corner.x); hi[1] = Math.max(hi[1], corner.y); hi[2] = Math.max(hi[2], corner.z);
    }
    const pad = voxel;
    return lo[0] <= A.max.x + pad && hi[0] >= A.min.x - pad &&
      lo[1] <= A.max.y + pad && hi[1] >= A.min.y - pad &&
      lo[2] <= A.max.z + pad && hi[2] >= A.min.z - pad;
  }

  function touches(pair) {
    const { A, B, last } = pair;
    rel.multiplyMatrices(A.fromRoot, B.toRoot);
    const e = rel.elements;
    let same = true;
    for (let n = 0; n < 16; n++) if (e[n] !== last[n]) { same = false; break; }
    if (same) return pair.hit;
    last.set(e);
    pair.hit = touchesAt(A, B, e);
    return pair.hit;
  }

  // Move B's voxels into A's frame (by rel, whose elements are e) and look them up in A's cells.
  function touchesAt(A, B, e) {
    if (!boxesOverlap(A, B, rel)) return false;
    const P = B.pts;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2];
      const qx = e[0] * x + e[4] * y + e[8] * z + e[12];
      const qy = e[1] * x + e[5] * y + e[9] * z + e[13];
      const qz = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (A.cells.has(keyOf(Math.floor(qx * inv), Math.floor(qy * inv), Math.floor(qz * inv)))) return true;
    }
    return false;
  }

  function belowFloor(L) {
    if (L === rootLink) return false;
    const e = L.toRoot.elements;
    const P = L.pts;
    // A voxel center more than one voxel under the floor means the link is in the table.
    const limit = floorZ - voxel - (opt.floorMargin || 0);
    for (let i = 0; i < P.length; i += 3) {
      const z = e[2] * P[i] + e[6] * P[i + 1] + e[10] * P[i + 2] + e[14];
      if (z < limit) return true;
    }
    return false;
  }

  /**
   * Test the robot's current joint values.
   * @returns {{ pairs: string[][], floor: string[] }} links that touch, and links under the floor
   */
  function check({ stopAtFirst = false } = {}) {
    robot.updateMatrixWorld(true);
    rootInv.copy(robot.matrixWorld).invert();
    for (const L of links) {
      L.toRoot.multiplyMatrices(rootInv, L.link.matrixWorld);
      L.fromRoot.copy(L.toRoot).invert();
    }
    const out = { pairs: [], floor: [] };
    for (const pair of pairs) {
      if (touches(pair)) {
        out.pairs.push([...pair.names]);
        if (stopAtFirst) return out;
      }
    }
    if (opt.floor !== false) {
      for (const L of links) {
        if (belowFloor(L)) {
          out.floor.push(L.name);
          if (stopAtFirst) return out;
        }
      }
    }
    return out;
  }

  return {
    check,
    collides: () => { const r = check({ stopAtFirst: true }); return r.pairs.length > 0 || r.floor.length > 0; },
    linkNames: () => links.map((l) => l.name),
    stats: () => links.map((l) => ({ name: l.name, voxels: l.pts.length / 3 })),
    checkedPairs: () => pairs.map((pair) => [...pair.names]),
  };
}
