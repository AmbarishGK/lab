# Inspire RH56DFQ hand model: source and changes

## Where these files come from

- Project: unitree_ros, the robot models Unitree Robotics shares on GitHub
- Repository: https://github.com/unitreerobotics/unitree_ros
- Commit: 9f64f72886f224f1b9fb040aac9fa80c68864c99 (2026-12-09)
- Files used: `robots/g1_description/inspire_hand/DFQ_right_hand.urdf` and its meshes from `robots/g1_description/meshes/`
- License: BSD 3-Clause License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2016-2022 HangZhou YuShu TECHNOLOGY CO.,LTD. ("Unitree Robotics")"

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These files are modified versions of the upstream model.

1. Model file: the URDF was rewritten with `tools/urdf_to_web.py`.
   - Links, joint names, axes, limits, positions and mimic joints are copied as
     they are, so sizes are unchanged.
   - Collision shapes and inertias are left out.
   - All visual meshes of a link are baked into one GLB file per link, in
     the link frame.
   - The URDF names its meshes as `meshes/...`, which sit in the `g1_description` folder; the converter reads them from there (`--mesh-base`).
2. Turn: a fixed link named `mount` is added at the top of the model, and the
   hand is turned so the fingers point up (rpy 0, -90°, 180°), so on the page the fingers point up and the
   palm faces the camera. The hand itself is not changed.
3. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 0.24 MB of GLB.

To rebuild: `sh tools/build-unitree-robots.sh /path/to/unitree_ros inspire_hand`
