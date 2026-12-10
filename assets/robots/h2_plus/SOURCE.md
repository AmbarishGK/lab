# Unitree H2 Plus model: source and changes

## Where these files come from

- Project: unitree_ros, the robot models Unitree Robotics shares on GitHub
- Repository: https://github.com/unitreerobotics/unitree_ros
- Commit: 9f64f72886f224f1b9fb040aac9fa80c68864c99 (2026-12-09)
- Files used: `robots/h2_plus/H2_Plus.urdf` and the meshes in `robots/h2_plus/meshes/`
- License: BSD 3-Clause License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2016-2022 HangZhou YuShu TECHNOLOGY CO.,LTD. ("Unitree Robotics")"
- Hands: the hands are the Sharpa Wave hand. Their meshes are in the same Unitree
  folder (`meshes/left_sharpa`, `meshes/right_sharpa`) and come under the same license.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These files are modified versions of the upstream model.

1. Model file: the URDF was rewritten with `tools/urdf_to_web.py`.
   - Links, joint names, axes, limits and positions are copied as they are,
     so sizes are unchanged.
   - Collision shapes and inertias are left out.
   - All visual meshes of a link are baked into one GLB file per link, in
     the link frame.
2. Colors: the model has a plain .stl and a colored .dae file for most body
   parts. Where the .dae has the same size as the .stl (within 12 mm), the
   .dae is used so each part keeps its colors. The two head links (`head_pitch_link`, `head_yaw_link`) and the hands use the .stl,
   because their .dae files have a different shape. Pure black parts are
   shown dark gray so their shape stays visible.
3. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 1.11 MB of GLB.
4. The pelvis is fixed (the model's floating base joint is already
   commented out upstream), so the page shows the joints only.
5. The start pose on the page lowers the forearms (elbow 1.2 rad) and moves
   the arms a little away from the body. At all zeros the forearms point
   forward.

To rebuild: `sh tools/build-unitree-robots.sh /path/to/unitree_ros h2_plus`
