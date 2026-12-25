# Koch v1.1 model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: 0b8773ab17a2472e819ac366cd9f73d4df352435 (2026-12-22)
- Files used: `low_cost_robot_arm/low_cost_robot_arm.xml` and its meshes
- Origin: The arm was designed by Alexander Koch (https://github.com/AlexanderKoch-Koch/low_cost_robot).
- License: Apache License 2.0. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with `tools/mjcf_to_urdf.py` (uses the
   `mujoco` Python package). Each body that has a joint becomes a URDF link, and bodies with no joint between
   them are joined. Joint names, axes and limits are copied, except where a line below says so. Only the visual
   meshes are used.
2. A fixed `mount` link turns the arm half a turn, so it points to the front.
3. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/mjcf_to_urdf.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 84,307 triangles became 65,796, in 0.22 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder koch` (the folder holds a checkout of the repository above)
