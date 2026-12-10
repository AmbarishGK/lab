# Unitree Go2 model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: 526cc497b73413ecd990200b926be9357c6e6b26 (2026-12-03)
- Files used: `unitree_go2/go2.xml` and the meshes it uses in `unitree_go2/assets/`
- Origin: This model is derived from the public go2_description URDF in [unitreerobotics/unitree_ros](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/go2_description).
- License: BSD 3-Clause License. A copy of `unitree_go2/LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2016-2022 HangZhou YuShu TECHNOLOGY CO.,LTD. ("Unitree Robotics")"

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These files are modified versions of the upstream model.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names, axes and limits are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - Only the visual meshes are used (geom group 0 to 2). Collision shapes,
     inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 16 visual OBJ meshes (28.4 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.35 MB of GLB.
3. The free joint of the base (the body floating in the world) is left out. The body is fixed, so the page shows the legs only.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie go2`
