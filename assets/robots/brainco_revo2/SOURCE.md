# BrainCo Revo2 model: source and changes

## Where these files come from

- Project: revo2_description, the model BrainCo shares on GitHub
- Repository: https://github.com/BrainCoTech/revo2_description
- Commit: 92cc697c7fa691db59404ce52344f3969a5ef7a6 (2026-08-20)
- Files used: `urdf/revo2_right_hand.urdf` and the meshes in `meshes/`
- License: Apache License 2.0. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  The license file has no copyright line filled in.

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
   - The URDF names its meshes as `package://revo2_description/meshes/...`; the converter reads them from the repository folder (`--package-dir`).
2. Turn: a fixed link named `mount` is added at the top of the model, and the
   hand is turned a quarter turn around the up axis, so on the page the fingers point up and the
   palm faces the camera. The hand itself is not changed.
3. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 0.28 MB of GLB.

To rebuild: `sh tools/build-hand-robots.sh /path/to/folder brainco_revo2`
