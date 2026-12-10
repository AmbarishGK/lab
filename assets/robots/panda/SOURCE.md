# Franka Emika Panda model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: 526cc497b73413ecd990200b926be9357c6e6b26 (2026-12-03)
- Files used: `franka_emika_panda/panda.xml` and the meshes it uses in `franka_emika_panda/assets/`
- Origin: This model is derived from the public franka_description URDF in [frankaemika/franka_ros](https://github.com/frankaemika/franka_ros/tree/develop/franka_description).
- License: Apache License 2.0. A copy of `franka_emika_panda/LICENSE` is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files, as required by section 4(b) of the Apache License 2.0.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names, axes and limits are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - Only the visual meshes are used (geom group 0 to 2). Collision shapes,
     inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 56 visual OBJ meshes (34.2 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.19 MB of GLB.
3. The second finger joint (`finger_joint2`) is written as a mimic of `finger_joint1`, so one slider moves both fingers. In the MJCF the two fingers are tied by an equality constraint.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie panda`
