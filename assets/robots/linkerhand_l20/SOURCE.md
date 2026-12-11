# LinkerHand L20 model: source and changes

## Where these files come from

- Project: linkerhand-urdf, the models LinkerHand shares on GitHub
- Repository: https://github.com/linker-bot/linkerhand-urdf
- Commit: 49f26021b0a91ff5c33150df22970c07bb548672 (2026-10-20)
- Files used: `L20/right/linkerhand_l20_right.urdf` and its meshes
- License: Apache License 2.0. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright 2025 LinkerHand,Ltd."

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
   Result: 0.74 MB of GLB.

To rebuild: `sh tools/build-hand-robots.sh /path/to/folder linkerhand_l20`
