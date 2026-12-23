// LiDAR math: where the rays go and what they hit. Used by lidar.js (the panel) and tools/check-lidar.mjs (the test).
// No drawing and no page code here, so it can be tested on its own.
//
// Every position here is in the "floor frame": meters, x to the robot's front, y to its left,
// z up, and the floor at z = 0. (The 3D scene itself is Y-up, see viewer-stage.js.)
//
// One scan:
// 1. sensorRays() makes the ray directions once, on an even grid inside the sensor's field of view,
//    in the sensor's own frame (x forward, z up, as in the maker's robot file).
// 2. scan() turns them with the sensor's pose and follows each ray to the first thing it hits:
//    a part of the robot, an obstacle, or the floor.
// 3. Hits closer than the sensor's blind zone or farther than its range are dropped, as a real sensor drops them.
import { Matrix4, Vector3, Box3 } from '../../vendor/lab-vendor.min.js';

const DEG = Math.PI / 180;

// What each hit is, for the dot colors.
export const HIT_ROBOT = 0, HIT_OBSTACLE = 1, HIT_FLOOR = 2;

/**
 * Ray directions in the sensor's frame, as x, y, z, x, y, z, ...
 * @param {object} s  the robot's `lidar` settings from config.js:
 *   hFov [from, to] degrees around (0 = straight ahead, to the left is positive),
 *   vFov [from, to] degrees up from the sensor's flat plane (a 2D sensor has [0, 0]),
 *   rays { around, rings } on a computer, and raysPhone { around, rings } on a phone
 * @param {boolean} phone  use the smaller grid
 */
export function sensorRays(s, phone = false) {
  const { around, rings } = (phone && s.raysPhone) || s.rays;
  const [h0, h1] = s.hFov, [v0, v1] = s.vFov;
  const full = h1 - h0 >= 360; // a full circle: do not put a ray twice on the same line
  const out = new Float32Array(around * rings * 3);
  let i = 0;
  for (let r = 0; r < rings; r++) {
    // Rings spread evenly from the bottom to the top of the field of view (one ring: in the middle).
    const el = (rings === 1 ? (v0 + v1) / 2 : v0 + ((v1 - v0) * r) / (rings - 1)) * DEG;
    for (let a = 0; a < around; a++) {
      const az = (h0 + ((h1 - h0) * a) / (full ? around : Math.max(1, around - 1))) * DEG;
      out[i++] = Math.cos(el) * Math.cos(az);
      out[i++] = Math.cos(el) * Math.sin(az);
      out[i++] = Math.sin(el);
    }
  }
  return out;
}

// The sensor's place on the robot as a matrix: settings.xyz and settings.rpy (roll, pitch, yaw in
// radians, the same order and meaning as a URDF <origin>), relative to its parent link.
export function mountMatrix(s) {
  const [r, p, y] = s.rpy || [0, 0, 0];
  // URDF rpy: turn about x by roll, then about y by pitch, then about z by yaw (fixed axes).
  const m = new Matrix4().makeRotationZ(y)
    .multiply(new Matrix4().makeRotationY(p))
    .multiply(new Matrix4().makeRotationX(r));
  m.setPosition(...(s.xyz || [0, 0, 0]));
  return m;
}

// ---------- robot parts: triangles in small groups, so a ray tests few of them ----------
// A robot mesh has thousands of triangles. Testing every one for every ray is too slow on a phone,
// so each mesh is cut once into groups of about GROUP triangles that lie close together, each group
// with a box around it. A ray tests a group's triangles only when it passes through the group's box.
const GROUP = 32;

/** Build the groups for one three.js mesh (once, when the panel opens). Positions stay in the mesh's own frame. */
export function meshGroups(mesh) {
  const pos = mesh.geometry.attributes.position, idx = mesh.geometry.index;
  const n = idx ? idx.count / 3 : pos.count / 3;
  const tri = new Float32Array(n * 9);
  for (let t = 0; t < n; t++) {
    for (let k = 0; k < 3; k++) {
      const v = idx ? idx.getX(t * 3 + k) : t * 3 + k;
      tri[t * 9 + k * 3] = pos.getX(v); tri[t * 9 + k * 3 + 1] = pos.getY(v); tri[t * 9 + k * 3 + 2] = pos.getZ(v);
    }
  }
  // Split the triangle list in half along its longest side, again and again, until a part is small enough.
  const order = Array.from({ length: n }, (_, t) => t);
  const center = (t, ax) => (tri[t * 9 + ax] + tri[t * 9 + 3 + ax] + tri[t * 9 + 6 + ax]) / 3;
  const groups = [];
  const split = (list) => {
    const box = new Box3();
    for (const t of list) for (let k = 0; k < 3; k++) box.expandByPoint(new Vector3(tri[t * 9 + k * 3], tri[t * 9 + k * 3 + 1], tri[t * 9 + k * 3 + 2]));
    if (list.length <= GROUP) { groups.push({ box, tris: list }); return; }
    const size = box.getSize(new Vector3());
    const ax = size.x >= size.y && size.x >= size.z ? 0 : size.y >= size.z ? 1 : 2;
    list.sort((a, b) => center(a, ax) - center(b, ax));
    const half = list.length >> 1;
    split(list.slice(0, half));
    split(list.slice(half));
  };
  if (n) split(order);
  // One box around the whole mesh, tested first: most rays miss most parts.
  const box = new Box3();
  for (const g of groups) box.union(g.box);
  return { mesh, tri, groups, box };
}

// Ray against an axis-aligned box: distance where the ray goes in, or Infinity. (o: start, d: direction)
// Written out per axis, with no arrays, because it runs many times per scan.
function rayBox(ox, oy, oz, dx, dy, dz, min, max) {
  let t0 = 0, t1 = Infinity, ta, tb;
  if (Math.abs(dx) < 1e-12) { if (ox < min.x || ox > max.x) return Infinity; }
  else { ta = (min.x - ox) / dx; tb = (max.x - ox) / dx; if (ta > tb) { const k = ta; ta = tb; tb = k; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return Infinity; }
  if (Math.abs(dy) < 1e-12) { if (oy < min.y || oy > max.y) return Infinity; }
  else { ta = (min.y - oy) / dy; tb = (max.y - oy) / dy; if (ta > tb) { const k = ta; ta = tb; tb = k; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return Infinity; }
  if (Math.abs(dz) < 1e-12) { if (oz < min.z || oz > max.z) return Infinity; }
  else { ta = (min.z - oz) / dz; tb = (max.z - oz) / dz; if (ta > tb) { const k = ta; ta = tb; tb = k; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return Infinity; }
  return t0;
}

// Ray against one triangle (Moller-Trumbore), both sides: distance, or Infinity.
function rayTri(ox, oy, oz, dx, dy, dz, T, i) {
  const ax = T[i], ay = T[i + 1], az = T[i + 2];
  const e1x = T[i + 3] - ax, e1y = T[i + 4] - ay, e1z = T[i + 5] - az;
  const e2x = T[i + 6] - ax, e2y = T[i + 7] - ay, e2z = T[i + 8] - az;
  const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
  const det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-12) return Infinity;
  const inv = 1 / det;
  const sx = ox - ax, sy = oy - ay, sz = oz - az;
  const u = (sx * px + sy * py + sz * pz) * inv;
  if (u < 0 || u > 1) return Infinity;
  const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
  const v = (dx * qx + dy * qy + dz * qz) * inv;
  if (v < 0 || u + v > 1) return Infinity;
  const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
  return t > 0 ? t : Infinity;
}

// ---------- obstacles: simple shapes standing on the floor ----------
// { shape: 'box', x, y, sx, sy, sz }  a box with its center at (x, y), sides sx, sy and height sz
// { shape: 'pole', x, y, r, h }       an upright cylinder with radius r and height h
// Both stand on the floor (bottom at z = 0) and are lined up with the floor frame (no turning).
function rayObstacle(ox, oy, oz, dx, dy, dz, ob) {
  if (ob.shape === 'box') {
    return rayBox(ox, oy, oz, dx, dy, dz,
      { x: ob.x - ob.sx / 2, y: ob.y - ob.sy / 2, z: 0 }, { x: ob.x + ob.sx / 2, y: ob.y + ob.sy / 2, z: ob.sz });
  }
  // Pole: solve for where the ray meets the circle around it (seen from above), then check the height.
  const fx = ox - ob.x, fy = oy - ob.y;
  const a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - ob.r * ob.r;
  let t = Infinity;
  if (a > 1e-12) {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const t0 = (-b - Math.sqrt(disc)) / (2 * a);
      const z = oz + t0 * dz;
      if (t0 > 0 && z >= 0 && z <= ob.h) t = t0;
    }
  }
  // The flat top of the pole.
  if (dz < 0 && oz > ob.h) {
    const tt = (ob.h - oz) / dz, hx = fx + tt * dx, hy = fy + tt * dy;
    if (hx * hx + hy * hy <= ob.r * ob.r && tt < t) t = tt;
  }
  return t;
}

/**
 * Follow every ray to its first hit.
 * @param {Float32Array} dirs     from sensorRays()
 * @param {Matrix4} sensor        the sensor's pose in the floor frame
 * @param {Array} parts           [{ groups (from meshGroups), toFloor: Matrix4 }] the robot meshes the sensor can see,
 *                                with each mesh's pose in the floor frame right now
 * @param {Array} obstacles       the shapes above
 * @param {object} s              settings: range and blind (meters)
 * @param {Float32Array} out      room for the hits: x, y, z, kind (HIT_*) for each ray
 * @returns {number}              how many hits were written
 */
export function scan(dirs, sensor, parts, obstacles, s, out) {
  const e = sensor.elements;
  const ox = e[12], oy = e[13], oz = e[14];
  // The ray start and direction in each part's own frame are found with that part's inverse pose.
  const local = parts.map((p) => ({ ...p, inv: new Matrix4().copy(p.toFloor).invert() }));
  let n = 0;
  for (let i = 0; i < dirs.length; i += 3) {
    // Direction in the floor frame (the sensor's turn only, no move).
    const sx = dirs[i], sy = dirs[i + 1], sz = dirs[i + 2];
    const dx = e[0] * sx + e[4] * sy + e[8] * sz, dy = e[1] * sx + e[5] * sy + e[9] * sz, dz = e[2] * sx + e[6] * sy + e[10] * sz;
    let best = s.range, kind = -1;
    // Floor.
    if (dz < 0) { const t = -oz / dz; if (t < best) { best = t; kind = HIT_FLOOR; } }
    // Obstacles.
    for (const ob of obstacles) { const t = rayObstacle(ox, oy, oz, dx, dy, dz, ob); if (t < best) { best = t; kind = HIT_OBSTACLE; } }
    // Robot parts.
    for (const p of local) {
      const m = p.inv.elements;
      const lx = m[0] * ox + m[4] * oy + m[8] * oz + m[12], ly = m[1] * ox + m[5] * oy + m[9] * oz + m[13], lz = m[2] * ox + m[6] * oy + m[10] * oz + m[14];
      // Direction in the part's frame. Mesh frames may be scaled, so the distance along it is
      // measured in "direction lengths"; ldl turns it back into meters.
      const ldx = m[0] * dx + m[4] * dy + m[8] * dz, ldy = m[1] * dx + m[5] * dy + m[9] * dz, ldz = m[2] * dx + m[6] * dy + m[10] * dz;
      const ldl = Math.hypot(ldx, ldy, ldz);
      const nx = ldx / ldl, ny = ldy / ldl, nz = ldz / ldl;
      const limit = best * ldl; // the nearest hit so far, in this frame's units
      let near = limit;
      if (rayBox(lx, ly, lz, nx, ny, nz, p.groups.box.min, p.groups.box.max) >= near) continue;
      for (const g of p.groups.groups) {
        if (rayBox(lx, ly, lz, nx, ny, nz, g.box.min, g.box.max) >= near) continue;
        for (const t of g.tris) { const d = rayTri(lx, ly, lz, nx, ny, nz, p.groups.tri, t * 9); if (d < near) near = d; }
      }
      if (near < limit) { best = near / ldl; kind = HIT_ROBOT; }
    }
    if (kind < 0 || best < s.blind) continue; // nothing in range, or too close for the sensor to measure
    out[n * 4] = ox + dx * best; out[n * 4 + 1] = oy + dy * best; out[n * 4 + 2] = oz + dz * best; out[n * 4 + 3] = kind;
    n++;
  }
  return n;
}
