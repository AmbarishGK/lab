# Unitree R1-D model: source and changes

## Where these files come from

- Project: unitree_ros, the robot models Unitree Robotics shares on GitHub
- Repository: https://github.com/unitreerobotics/unitree_ros
- Commit: 42af0795621533717003885bdcbe1c88266a1ce4 (2026-12-12)
- Files used: `robots/r1d_description/r1d.urdf` and the meshes in `robots/r1d_description/meshes/`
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
2. Wheeled base: the two wheels and the four casters (10 joints in all) are
   made fixed joints. The page holds the base still, so turning them would
   not move the robot.
3. Grippers: `left_dex1_finger_joint_2` and `right_dex1_finger_joint_2` copy
   the first finger of the same gripper (a mimic joint), so one slider opens
   and closes each gripper. Upstream the lift column already uses a mimic
   joint for its second stage.
4. Colors: the light purple of the CAD export is shown light gray.
5. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 0.57 MB of GLB.
6. The start pose on the page holds the arms a little away from the body
   with the elbows bent (0.6 rad), because straight arms hanging down would
   touch the wide base.

To rebuild: `sh tools/build-unitree-robots.sh /path/to/unitree_ros r1d`
