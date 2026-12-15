# UFACTORY xArm7 model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `ufactory_xarm7/xarm7.xml` and the meshes it uses in `ufactory_xarm7/assets/`
- Origin: This model is derived from the public [xarm_ros description](https://github.com/xArm-Developer/xarm_ros/tree/master/xarm_description/urdf/xarm7).
- License: BSD 3-Clause License. A copy of `ufactory_xarm7/LICENSE` is in `LICENSE.txt` in this folder.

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
2. Meshes: the 15 visual STL meshes (4.3 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.18 MB of GLB.
3. The gripper is a linkage of six joints. Five of them (`left_finger_joint`, `left_inner_knuckle_joint`, `right_driver_joint`, `right_finger_joint`, `right_inner_knuckle_joint`) are written as mimics of `left_driver_joint`, so one slider closes the gripper. In the MJCF they are tied by equality constraints.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie xarm7`
