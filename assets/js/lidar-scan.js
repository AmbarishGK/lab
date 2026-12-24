// LiDAR math: where the rays go and what they hit. Used by lidar.js (the panel) and tools/check-lidar.mjs (the test).
// No drawing and no page code here, so it can be tested on its own.
//
// Every position here is in the "floor frame": meters, x to the robot's front, y to its left,
// z up, and the floor at z = 0. (The 3D scene itself is Y-up, see viewer-stage.js.)
//
// One sweep:
// 1. sensorRays() makes ray directions spread evenly over the sensor's field of view, in the sensor's
//    own frame (x forward, z up, as in the maker's robot file). Every sweep gets new directions, so
//    several sweeps together fill in the picture.
// 2. scan() turns them with the sensor's pose and follows each ray to the first thing it hits:
//    a part of the robot, the floor, or one of the shapes (the room, and obstacles you add).
// 3. Hits closer than the sensor's blind zone or farther than its range are dropped, as a real sensor drops them.
import { Matrix4, Vector3, Box3 } from '../../vendor/lab-vendor.min.js';

const DEG = Math.PI / 180;

// What a ray hit. A shape's hits carry the shape's own `id` (1 or more).
export const HIT_ROBOT = -1, HIT_FLOOR = 0;

/** A 2D sensor sends one flat ring of rays. */
export const isFlat = (s) => s.vFov[0] === s.vFov[1];

/**
 * Ray directions for one sweep, in the sensor's frame, as x, y, z, x, y, z, ...
 * @param {object} s  the robot's `lidar` settings from config.js:
 *   hFov [from, to] degrees around (0 = straight ahead, to the left is positive),
 *   vFov [from, to] degrees up from the sensor's flat plane (a 2D sensor has [0, 0]),
 *   beams (optional) the sensor sends this many flat fans of rays, evenly apart, and nothing between them
 * @param {number} count  how many rays
 * @param {number} sweep  the sweep's number (0, 1, 2, ...): each one fills the gaps of the ones before
 */
export function sensorRays(s, count, sweep = 0) {
  const [h0, h1] = s.hFov;
  const low = Math.sin(s.vFov[0] * DEG), high = Math.sin(s.vFov[1] * DEG);
  const flat = isFlat(s);
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Two numbers from 0 to 1: how far around, and how far up. A 2D sensor sends the same even ring every time.
    // For a 3D sensor they come from the R2 sequence (Martin Roberts, "The Unreasonable Effectiveness of
    // Quasirandom Sequences"): each new pair lands where there is still room, so the dots spread evenly.
    const n = sweep * count + i;
    const u = flat ? i / count : (0.5 + n * 0.7548776662466927) % 1;
    const v = flat ? 0 : (0.5 + n * 0.5698402909980532) % 1;
    const az = (h0 + (h1 - h0) * u) * DEG;
    const z = s.beams ? Math.sin((s.vFov[0] + (s.vFov[1] - s.vFov[0]) * Math.floor(v * s.beams) / (s.beams - 1)) * DEG)
      : low + (high - low) * v; // even steps in height cover a ball evenly
    const r = Math.sqrt(1 - z * z);
    out[i * 3] = r * Math.cos(az);
    out[i * 3 + 1] = r * Math.sin(az);
    out[i * 3 + 2] = z;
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
// so each mesh is cut in half again and again, until a part has GROUP triangles or fewer that lie close together.
// Every half has a box around it. A ray that misses a box skips everything inside it.
const GROUP = 16;

/**
 * Build the boxes for one three.js mesh (once, when the panel opens). Positions stay in the mesh's own frame.
 * `boxes` is a tree in a list: { box, tris, axis, low, high }. The smallest boxes have triangles (tris). The others
 * hold two more boxes, at `low` and `high` in the list: the halves with the low and the high numbers along `axis`.
 */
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
  const boxes = [];
  const split = (list) => {
    const box = new Box3();
    const { min, max } = box;
    for (const t of list) {
      for (let k = t * 9; k < t * 9 + 9; k += 3) {
        const x = tri[k], y = tri[k + 1], z = tri[k + 2];
        if (x < min.x) min.x = x; if (x > max.x) max.x = x;
        if (y < min.y) min.y = y; if (y > max.y) max.y = y;
        if (z < min.z) min.z = z; if (z > max.z) max.z = z;
      }
    }
    const node = { box, tris: null, axis: 0, low: 0, high: 0 }, at = boxes.push(node) - 1;
    if (list.length <= GROUP) { node.tris = list; return at; }
    const size = box.getSize(new Vector3());
    const ax = size.x >= size.y && size.x >= size.z ? 0 : size.y >= size.z ? 1 : 2;
    list.sort((a, b) => center(a, ax) - center(b, ax));
    const half = list.length >> 1;
    node.axis = ax;
    node.low = split(list.slice(0, half));
    node.high = split(list.slice(half));
    return at;
  };
  if (n) split(order);
  return { mesh, tri, boxes, box: n ? boxes[0].box : new Box3() };
}

const todo = new Int32Array(64); // for scan(): places in a mesh's list of boxes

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

// ---------- shapes: the room and the obstacles ----------
// { shape: 'box',  id, x, y, z, sx, sy, sz }  a box: center at (x, y), bottom at z, sides sx, sy and height sz
// { shape: 'pole', id, x, y, z, r, h }        an upright cylinder: bottom at z, radius r, height h
// { shape: 'ball', id, x, y, z, r }           a ball: center at (x, y, z), radius r
// z can be left out: then a box or a pole stands on the floor. Shapes are lined up with the floor frame (no turning).
function rayShape(ox, oy, oz, dx, dy, dz, sh) {
  if (sh.shape === 'box') return rayBox(ox, oy, oz, dx, dy, dz, sh.min, sh.max);
  const z0 = sh.z || 0;
  const fx = ox - sh.x, fy = oy - sh.y;
  if (sh.shape === 'ball') {
    const fz = oz - z0;
    const b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - sh.r * sh.r;
    const disc = b * b - c;
    const t = disc < 0 ? -1 : -b - Math.sqrt(disc);
    return t > 0 ? t : Infinity;
  }
  // Pole: solve for where the ray meets the circle around it (seen from above), then check the height.
  const a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - sh.r * sh.r;
  let t = Infinity;
  if (a > 1e-12) {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const t0 = (-b - Math.sqrt(disc)) / (2 * a);
      const z = oz + t0 * dz;
      if (t0 > 0 && z >= z0 && z <= z0 + sh.h) t = t0;
    }
  }
  // The flat end that faces the ray: the top when it goes down, the bottom when it goes up.
  if (dz !== 0) {
    const tt = ((dz < 0 ? z0 + sh.h : z0) - oz) / dz, hx = fx + tt * dx, hy = fy + tt * dy;
    if (tt > 0 && tt < t && hx * hx + hy * hy <= sh.r * sh.r) t = tt;
  }
  return t;
}
// A box with its two corners, so they are worked out once per sweep and not once per ray.
const withCorners = (sh) => (sh.shape !== 'box' ? sh : {
  ...sh,
  min: { x: sh.x - sh.sx / 2, y: sh.y - sh.sy / 2, z: sh.z || 0 },
  max: { x: sh.x + sh.sx / 2, y: sh.y + sh.sy / 2, z: (sh.z || 0) + sh.sz },
});

/**
 * Follow every ray to its first hit.
 * @param {Float32Array} dirs     from sensorRays()
 * @param {Matrix4} sensor        the sensor's pose in the floor frame
 * @param {Array} parts           [{ groups (from meshGroups), toFloor: Matrix4 }] the robot meshes the sensor can see,
 *                                with each mesh's pose in the floor frame right now
 * @param {Array} shapes          the shapes above
 * @param {object} s              settings: range and blind (meters)
 * @param {Float32Array} out      room for the hits: x, y, z, what (HIT_* or a shape's id) for each ray
 * @returns {number}              how many hits were written
 */
export function scan(dirs, sensor, parts, shapes, s, out) {
  const e = sensor.elements;
  const ox = e[12], oy = e[13], oz = e[14];
  // For each part: the ray start in the part's own frame, and a ball around the part in the floor frame.
  // Most rays miss that ball, which is quick to see, so they skip the part.
  const local = parts.map((p) => {
    const inv = new Matrix4().copy(p.toFloor).invert();
    const { box } = p.groups;
    return {
      ...p, inv,
      start: new Vector3(ox, oy, oz).applyMatrix4(inv),
      center: box.getCenter(new Vector3()).applyMatrix4(p.toFloor),
      radius: (box.getSize(new Vector3()).length() / 2) * p.toFloor.getMaxScaleOnAxis(),
    };
  });
  const solid = shapes.map(withCorners);
  let n = 0;
  for (let i = 0; i < dirs.length; i += 3) {
    // Direction in the floor frame (the sensor's turn only, no move).
    const sx = dirs[i], sy = dirs[i + 1], sz = dirs[i + 2];
    const dx = e[0] * sx + e[4] * sy + e[8] * sz, dy = e[1] * sx + e[5] * sy + e[9] * sz, dz = e[2] * sx + e[6] * sy + e[10] * sz;
    let best = s.range, what = null;
    // Floor.
    if (dz < 0) { const t = -oz / dz; if (t < best) { best = t; what = HIT_FLOOR; } }
    // The room and the obstacles.
    for (const sh of solid) { const t = rayShape(ox, oy, oz, dx, dy, dz, sh); if (t < best) { best = t; what = sh.id; } }
    // Robot parts.
    for (const p of local) {
      const cx = p.center.x - ox, cy = p.center.y - oy, cz = p.center.z - oz;
      const along = cx * dx + cy * dy + cz * dz; // how far along the ray it comes closest to the ball's center
      if (along < -p.radius || cx * cx + cy * cy + cz * cz - along * along > p.radius * p.radius) continue;
      const m = p.inv.elements;
      const { x: lx, y: ly, z: lz } = p.start;
      // Direction in the part's frame. Mesh frames may be scaled, so the distance along it is
      // measured in "direction lengths"; ldl turns it back into meters.
      const ldx = m[0] * dx + m[4] * dy + m[8] * dz, ldy = m[1] * dx + m[5] * dy + m[9] * dz, ldz = m[2] * dx + m[6] * dy + m[10] * dz;
      const ldl = Math.hypot(ldx, ldy, ldz);
      const nx = ldx / ldl, ny = ldy / ldl, nz = ldz / ldl;
      const limit = best * ldl; // the nearest hit so far, in this frame's units
      let near = limit;
      // Go down the tree, the half that the ray reaches first before the other one: after a hit, most of the rest is
      // farther away and can be skipped. `todo` holds the boxes that are still to be looked at.
      const { boxes, tri } = p.groups;
      let left = boxes.length ? 1 : 0;
      todo[0] = 0;
      while (left) {
        const g = boxes[todo[--left]];
        if (rayBox(lx, ly, lz, nx, ny, nz, g.box.min, g.box.max) >= near) continue;
        if (!g.tris) {
          const up = (g.axis === 0 ? nx : g.axis === 1 ? ny : nz) > 0;
          todo[left++] = up ? g.high : g.low;
          todo[left++] = up ? g.low : g.high;
        } else for (const t of g.tris) { const d = rayTri(lx, ly, lz, nx, ny, nz, tri, t * 9); if (d < near) near = d; }
      }
      if (near < limit) { best = near / ldl; what = HIT_ROBOT; }
    }
    if (what === null || best < s.blind) continue; // nothing in range, or too close for the sensor to measure
    out[n * 4] = ox + dx * best; out[n * 4 + 1] = oy + dy * best; out[n * 4 + 2] = oz + dz * best; out[n * 4 + 3] = what;
    n++;
  }
  return n;
}
