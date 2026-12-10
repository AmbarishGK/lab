# Unitree A2 model: source and changes

## Where these files come from

- Project: unitree_ros, the robot models Unitree Robotics shares on GitHub
- Repository: https://github.com/unitreerobotics/unitree_ros
- Commit: 9f64f72886f224f1b9fb040aac9fa80c68864c99 (2026-12-09)
- Files used: `robots/a2_description/a2.xml` and the STL meshes it uses in `robots/a2_description/meshes/`
- License: BSD 3-Clause License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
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
   - The legs are written in the order front left, front right, rear left,
     rear right, the same as the Go2 page.
   - Only the visual meshes are used. Collision shapes, inertias, actuators
     and sensors are left out.
2. Meshes: the 17 STL meshes (15 MB) were baked into one GLB file per link
   with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.27 MB of GLB.
3. The free joint of the base (the body floating in the world) is left out.
   The body is fixed, so the page shows the legs only.
4. The model has no start pose of its own. The start pose on the page uses
   the same leg angles as the Go2 page.

To rebuild: `sh tools/build-unitree-robots.sh /path/to/unitree_ros a2`
