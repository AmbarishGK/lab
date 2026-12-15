# Unitree R1 Air model: source and changes

## Where these files come from

- Project: unitree_ros, the robot models Unitree Robotics shares on GitHub
- Repository: https://github.com/unitreerobotics/unitree_ros
- Commit: 42af0795621533717003885bdcbe1c88266a1ce4 (2026-12-12)
- Files used: `robots/r1_air_description/R1_AIR.urdf` and the meshes in `robots/r1_air_description/meshes/`
- License: BSD 3-Clause License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2016-2022 HangZhou YuShu TECHNOLOGY CO.,LTD. ("Unitree Robotics")"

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
2. Ankle rods: the four links `left_ankle_A_rod_link`, `left_ankle_B_rod_link`,
   `right_ankle_A_rod_link` and `right_ankle_B_rod_link` are left out. In the
   model they are fixed to the shin, so they cannot follow the foot and would
   stick through it when the ankle moves.
3. Colors: the ankle motor arms are pure red and pure blue in the model.
   They are shown dark gray, like the rest of the leg.
4. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 0.42 MB of GLB.
5. The pelvis is the root link and has no floating joint, so it stays
   still and the page shows the joints only.
6. The start pose on the page lowers the forearms (elbow 1.2 rad) and moves
   the arms a little away from the body. At all zeros the forearms point
   forward.

To rebuild: `sh tools/build-unitree-robots.sh /path/to/unitree_ros r1_air`
