# Rysen Apex Hand model: source and changes

## Where these files come from

- Project: apex-hand-urdf, the model Rysen Robotics shares on GitHub
- Repository: https://github.com/RysenRobotics/apex-hand-urdf
- Commit: fe190bf4ac748ab23605cd99d6b2a96408b1bffd (2026-11-02)
- Files used: `apex_hand_right/apex_hand_right.urdf` and its meshes
- License: BSD 3-Clause License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2024-2026, Rysen Robotics (Shenzhen) Co. Ltd."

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
2. Turn: a fixed link named `mount` is added at the top of the model, and the
   hand is turned a quarter turn around the up axis, so on the page the fingers point up and the
   palm faces the camera. The hand itself is not changed.
3. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 0.35 MB of GLB.

To rebuild: `sh tools/build-hand-robots.sh /path/to/folder apex_hand`
