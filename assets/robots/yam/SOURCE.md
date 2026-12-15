# I2RT YAM arm model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `i2rt_yam/yam.xml` and the meshes it uses in `i2rt_yam/assets/`
- Origin: This model is derived from I2RT's public [yam.urdf](https://github.com/i2rt-robotics/i2rt/blob/main/robot_models/yam/yam.urdf).
- License: MIT License. A copy of `i2rt_yam/LICENSE` is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names, axes and limits are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - Only the visual meshes are used (geom group 0 to 2). Collision shapes,
     inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 17 visual STL meshes (5.2 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.08 MB of GLB.
3. The second finger (`right_finger`) is written as a mimic of `left_finger` with multiplier -1, so one slider opens and closes both fingers. In the MJCF the two fingers are tied by an equality constraint.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie yam`
