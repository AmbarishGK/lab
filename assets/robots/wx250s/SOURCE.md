# Trossen WidowX 250 S model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `trossen_wx250s/wx250s.xml` and the meshes it uses in `trossen_wx250s/assets/`
- Origin: This model is derived from the public [Interbotix description](https://github.com/Interbotix/interbotix_ros_manipulators/blob/main/interbotix_ros_xsarms/interbotix_xsarm_descriptions/urdf/wx250s.urdf.xacro).
- License: BSD 3-Clause License. A copy of `trossen_wx250s/LICENSE` is in `LICENSE.txt` in this folder.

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
2. Meshes: the 9 visual STL meshes (0.5 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.04 MB of GLB.
3. The model names start with `wx250s/`. That prefix is removed from link and joint names.
4. The arm material uses a small texture. Its color is multiplied by the average color of that texture, so the arm shows black as in MuJoCo.
5. The second finger (`right_finger`) is written as a mimic of `left_finger` with multiplier -1, so one slider moves both fingers.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie wx250s`
