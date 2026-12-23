// Stereo camera math: what two cameras side by side can measure. Used by stereo.js (the panel) and
// tools/check-stereo.mjs (the test). No drawing and no page code here, so it can be tested on its own.
//
// How a stereo camera measures distance: a near thing sits in a different place in the two pictures, a far
// thing in almost the same place. The shift, in pixels, gives the distance:
//     distance = focal length (pixels) x space between the two cameras (meters) / shift (pixels)
//
// This file does not compare two real pictures. It works out the answer from the 3D shapes, and then leaves
// out and blurs what a real pair would lose:
// 1. Rays go out through the pixels of both cameras and stop at the first thing they hit (scan() in lidar-scan.js).
// 2. A pixel of the first camera gets a distance only when the second camera sees the same spot. The edges
//    of near things therefore leave a "shadow" with no depth, as in a real depth picture.
// 3. The shift gets a small error (ERROR_PX), so far things come out rougher: the error in meters grows with
//    the square of the distance.
//
// Frames: the "picture frame" of a camera has x forward (into the picture), y to the left and z up.
// Everything else is in the floor frame, as in lidar-scan.js.
import { Matrix4, Vector3 } from '../../vendor/lab-vendor.min.js';
import { mountMatrix, scan } from './lidar-scan.js';

const DEG = Math.PI / 180;

// How far off a measured shift is, in pixels (one standard deviation). Intel's tuning guide for the RealSense D400
// cameras says below 0.1 for a well calibrated one ("Best Known Methods for Tuning Intel RealSense D400 Depth Cameras").
export const ERROR_PX = 0.08;

/**
 * Where the two cameras sit on their parent link, and how they are turned: { first, second }, matrices from
 * the picture frame to the link.
 * @param {object} c  one entry of the robot's `cameras` in config.js:
 *   xyz, rpy   the first camera, as in a URDF <origin> (x forward, y left, z up)
 *   second     where the second camera is, seen from the first (meters, in the first one's own axes)
 *   roll       degrees to turn the picture so that it is upright, for a camera that is mounted on its side
 */
export function eyePoses(c) {
  const mount = mountMatrix(c);
  const upright = new Matrix4().makeRotationX((c.roll || 0) * DEG);
  const second = mount.clone().multiply(new Matrix4().makeTranslation(...c.second));
  return { first: mount.multiply(upright), second: second.multiply(upright) };
}

/** Half the width and half the height of the picture, one meter in front of the camera. */
export const halfSize = (c) => ({ w: Math.tan((c.view[0] / 2) * DEG), h: Math.tan((c.view[1] / 2) * DEG) });
/** The space between the two cameras, in meters. */
export const baseline = (c) => Math.hypot(...c.second);
/** The focal length in pixels of the real depth picture, which is c.pixels wide. */
export const focal = (c) => c.pixels / 2 / halfSize(c).w;
/** The shift between the two pictures, in the real camera's pixels, of something `z` meters in front of it. */
export const shiftAt = (c, z) => (focal(c) * baseline(c)) / z;
/** How far off (one standard deviation, in meters) a distance of `z` meters comes out. */
export const errorAt = (c, z) => (z * z * ERROR_PX) / (focal(c) * baseline(c));

// A number from a normal distribution that is always the same for a pixel, so a still picture does not flicker.
function noise(i) {
  const u = (k) => { const x = Math.sin((i + 1) * k) * 43758.5453; return x - Math.floor(x); };
  return Math.sqrt(-2 * Math.log(1 - u(12.9898))) * Math.cos(2 * Math.PI * u(78.233));
}

/**
 * Works out one depth picture, a few rows at a time, so the page stays responsive on a phone.
 * Everything is measured at the moment this is made; call step() until it returns true.
 * @param {object} c          the camera's settings (see eyePoses), and
 *   view [across, up and down] degrees, pixels: width of the real depth picture, near and far: meters
 * @param {number} w, h       size of this view's depth picture, in pixels
 * @param {object} eyes       { first, second }: from each camera's picture frame to the floor frame
 * @param {Array} parts       the robot meshes the camera can see (see scan)
 * @param {Array} shapes      the room and the obstacles (see scan)
 */
export function createDepthJob(c, w, h, eyes, parts, shapes) {
  const half = halfSize(c);
  const n = w * h;
  const solid = shapes.map((sh) => ({ ...sh })); // a copy: an obstacle may move before the job is done
  const reach = { range: Infinity, blind: 0 };
  // One eye: how far in front of it (along x, not along the ray) the first hit is, per pixel. 0 is nothing.
  const eye = (pose) => ({ pose, back: pose.clone().invert(), z: new Float32Array(n), row: 0 });
  const first = eye(eyes.first), second = eye(eyes.second);
  const hits = new Float32Array(w * 4);
  const dirs = new Float32Array(w * 3);
  const p = new Vector3();
  // The pixel at which a point (in an eye's picture frame) shows, or -1 when it is outside the picture.
  const pixelOf = (v) => {
    if (v.x <= 0) return -1;
    const i = Math.floor(((1 - v.y / v.x / half.w) / 2) * w), j = Math.floor(((1 - v.z / v.x / half.h) / 2) * h);
    return i < 0 || i >= w || j < 0 || j >= h ? -1 : j * w + i;
  };
  function row(e, j) {
    const z = -(((j + 0.5) / h) * 2 - 1) * half.h;
    for (let i = 0; i < w; i++) {
      const y = -(((i + 0.5) / w) * 2 - 1) * half.w, len = Math.hypot(1, y, z);
      dirs[i * 3] = 1 / len; dirs[i * 3 + 1] = y / len; dirs[i * 3 + 2] = z / len;
    }
    const count = scan(dirs, e.pose, parts, solid, reach, hits);
    for (let k = 0; k < count; k++) {
      p.set(hits[k * 4], hits[k * 4 + 1], hits[k * 4 + 2]).applyMatrix4(e.back);
      const at = pixelOf(p);
      if (at >= 0) e.z[at] = p.x;
    }
  }

  const depth = new Float32Array(n);       // what the pair measures, in meters; 0 is no depth
  const points = new Float32Array(n * 3);  // the same as points in the floor frame (only where depth is not 0)
  const toSecond = second.back.clone().multiply(first.pose);
  const space = baseline(c), f = focal(c);
  function match() {
    for (let at = 0; at < n; at++) {
      const z = first.z[at];
      if (z < c.near) continue; // nothing there, or too close
      const y = -((((at % w) + 0.5) / w) * 2 - 1) * half.w * z, up = -(((Math.floor(at / w) + 0.5) / h) * 2 - 1) * half.h * z;
      // Does the second camera see this spot, or is something in front of it? Look at the pixel it falls on and the
      // ones around it, because the pixels of the two cameras do not line up.
      const there = pixelOf(p.set(z, y, up).applyMatrix4(toSecond));
      if (there < 0) continue;
      const slack = 0.02 + 0.03 * z, x0 = there % w, y0 = Math.floor(there / w);
      let seen = false;
      for (let dy = -1; dy <= 1 && !seen; dy++) {
        for (let dx = -1; dx <= 1 && !seen; dx++) {
          const x = x0 + dx, yy = y0 + dy;
          if (x >= 0 && x < w && yy >= 0 && yy < h) seen = Math.abs(second.z[yy * w + x] - z) < slack;
        }
      }
      if (!seen) continue;
      const shift = (f * space) / z + ERROR_PX * noise(at);
      const measured = (f * space) / shift;
      if (!(measured >= c.near && measured <= c.far)) continue;
      depth[at] = measured;
      const k = measured / z;
      p.set(measured, y * k, up * k).applyMatrix4(first.pose);
      points[at * 3] = p.x; points[at * 3 + 1] = p.y; points[at * 3 + 2] = p.z;
    }
  }

  let done = false;
  return {
    w, h, depth, points,
    /** The true distance along x for each pixel of the first camera, before anything is left out (for the test). */
    truth: first.z,
    /** Works for about `ms` milliseconds. Returns true when the picture is ready. */
    step(ms) {
      const end = performance.now() + ms;
      while (!done) {
        const e = first.row < h ? first : second;
        if (e.row < h) row(e, e.row++);
        else { match(); done = true; }
        if (performance.now() >= end) break;
      }
      return done;
    },
  };
}
