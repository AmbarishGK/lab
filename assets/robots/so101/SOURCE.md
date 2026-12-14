# SO-101 model: source and changes

## Where these files come from

- Project: Standard Open SO-100 & SO-101 Arms (SO-ARM100), designed by
  The Robot Studio in collaboration with Hugging Face (LeRobot)
- Repository: https://github.com/TheRobotStudio/SO-ARM100
- Commit: 141aea7bcac2744d92998e30268c413202a56f96 (2026-11-20)
- Files used:
  - `Simulation/SO101/so101_new_calib.urdf` (follower arm, "new calibration")
  - the 13 STL meshes in `Simulation/SO101/assets/` that this URDF references
- License: Apache License 2.0. A copy is in `LICENSE.txt` in this folder (renamed from `LICENSE` so browsers show it as text).
  The upstream repository's license applies to the URDF and the meshes;
  the meshes sit in the same folder as the URDF and carry no separate license.

## What was changed

These are modified versions of the upstream files, as required by
section 4(b) of the Apache License 2.0.

1. Meshes: converted from STL to GLB so the page stays small and fast.
   - Vertices welded, positions quantized to 14 bits, then compressed with
     meshoptimizer (`EXT_meshopt_compression`).
   - Simplified with a shape error limit of 0.05% of each part's size
     (about 0.05 mm on a 10 cm part): 322,564 triangles became 44,446.
     Normals dropped; the viewer uses flat shading.
   - Size: 15.4 MB of STL became 0.17 MB of GLB.
   - Scripts: `tools/convert-meshes.mjs`, then
     `node tools/compress-glb.mjs assets/robots/so101/meshes 0 0.0005`.
   - The decoder is vendored in `vendor/lab-vendor.min.js` (meshoptimizer, MIT).
2. URDF: the only change is the mesh file paths,
   `assets/<name>.stl` became `meshes/<name>.glb` (34 lines).
   Joint names, axes, origins, limits, inertias and materials are unchanged.

## Files not used

The leader arm URDF, the MuJoCo files, and the leader-only meshes
(`Handle_SO101.stl`, `Trigger_SO101.stl`, `Wrist_Roll_SO101.stl`) and wrist
camera meshes are not included.
