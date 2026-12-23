// The walk check, for check-lidar.mjs and check-stereo.mjs: the simple steps (assets/js/move.js) of a robot with legs
// stay inside the joint limits, no part hits another part, the feet reach the floor and do not go through it, and a
// foot on the floor does not slide.
import { Box3 } from '../vendor/lab-vendor.min.js';
import { walkPose, stepsFor } from '../assets/js/move.js';
import { createCollisionChecker } from '../assets/js/collision.js';

/** robot, scene and holder: the loaded model, standing on the floor at homePose. report(ok, text) prints a result. */
export function checkWalk({ robot, scene, holder, cfg, homePose, report }) {
  // A whole step in small parts, at the full stride.
  const walk = cfg.room.walk;
  if (!walk) return;
  const checker = createCollisionChecker(robot, cfg.collision || {});
  const stand = holder.position.y, foot = robot.joints[walk.legs[0].ankle || walk.legs[0].knee];
  const footSize = new Box3(), N = 40;
  let hits = 0, limits = 0, low = 0, high = 0, slide = 0, first = null;
  for (let i = 0; i < N; i++) {
    const { joints, sink } = walkPose(walk, homePose, i / N, 1, 1);
    for (const [name, v] of Object.entries(joints)) {
      const { lower, upper } = robot.joints[name].limit;
      if (v < lower || v > upper) limits++;
      robot.setJointValue(name, v);
    }
    holder.position.y = stand - sink;
    scene.updateMatrixWorld(true);
    if (checker.check().pairs.length) hits++;
    const z = new Box3().setFromObject(holder).min.y;
    low = Math.min(low, z); high = Math.max(high, z);
    // Leg 0 is on the floor in the first half of a step. Its foot must stay where it is while the body moves on.
    if (i < N / 2 && !walk.legs[0].phase) {
      footSize.setFromObject(foot);
      const x = footSize.min.x + (footSize.max.x - footSize.min.x) / 2 * (walk.legs[0].ankle ? 1 : 0) + i / N / stepsFor(walk, 1);
      first ??= x;
      if (walk.legs[0].ankle) slide = Math.max(slide, Math.abs(x - first));
    }
  }
  for (const [name, v] of Object.entries(homePose)) robot.setJointValue(name, v);
  holder.position.y = stand;
  scene.updateMatrixWorld(true);
  report(!hits && !limits, `walk: ${hits} poses where parts hit, ${limits} joint values past a limit`);
  report(low > -0.02 && high < 0.02, `walk: the lowest foot is between ${(low * 100).toFixed(1)} and ${(high * 100).toFixed(1)} cm from the floor`);
  if (walk.legs[0].ankle) report(slide < 0.04, `walk: a foot on the floor slides ${(slide * 100).toFixed(1)} cm at most`);
}
