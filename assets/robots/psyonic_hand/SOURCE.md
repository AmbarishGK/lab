# PSYONIC Ability Hand model: source and changes

## Where these files come from

- Project: ability-hand-api, the code and models PSYONIC shares on GitHub
- Repository: https://github.com/psyonicinc/ability-hand-api
- Commit: 26ca07956df2caa471b935b6dafd2ced40c887a8 (2026-11-16)
- Files used: `URDF/ability_hand_right_large.urdf` and the meshes in `URDF/meshes/`
- License: MIT License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2024 PSYONIC, Inc."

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
   - The meshes are .STL files, so the hand is shown in one color.
2. Turn: a fixed link named `mount` is added at the top of the model, and the
   hand is turned half a turn around the up axis, so on the page the fingers point up and the
   palm faces the camera. The hand itself is not changed.
3. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 0.08 MB of GLB.

To rebuild: `sh tools/build-hand-robots.sh /path/to/folder psyonic_hand`
