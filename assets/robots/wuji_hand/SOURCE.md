# Wuji Hand model: source and changes

## Where these files come from

- Project: wuji-hand-description, the model Wuji Technology shares on GitHub
- Repository: https://github.com/wuji-technology/wuji-hand-description
- Commit: bbc2f64eec834aae616eacc2db1f69016f860c2d (2026-04-27)
- Files used: `urdf/right.urdf` and its meshes
- License: MIT License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2025 Wuji Technology"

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
   Result: 0.20 MB of GLB.

To rebuild: `sh tools/build-hand-robots.sh /path/to/folder wuji_hand`
