# Tesollo DG-5F-M model: source and changes

The upstream folder `dg5f` is the DG-5F-M (the upstream README maps `dg5f` to DG-5F-M; the smaller DG-5F-S is in `dg5fs`).

## Where these files come from

- Project: tesollo_model, the models Tesollo shares on GitHub
- Repository: https://github.com/tesollodelto/tesollo_model
- Commit: 2ce9aca00945af09bb1ad038f3f509824167119e (2026-11-12)
- Files used: `dg5f/dg5f_right.urdf` and the meshes in `dg5f/meshes/`
- License: BSD 3-Clause License. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2026, Tesollo"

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
   - The URDF names its meshes as `package://meshes/...`; the converter reads them from `dg5f/meshes` (`--package-dir`). Its meshes are .dae files, so the parts keep their colors.
2. Turn: a fixed link named `mount` is added at the top of the model, and the
   hand is turned a quarter turn around the up axis, so on the page the fingers point up and the
   palm faces the camera. The hand itself is not changed.
3. Meshes: simplified and compressed with `tools/compress-glb.mjs`
   (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   Result: 0.25 MB of GLB.

To rebuild: `sh tools/build-hand-robots.sh /path/to/folder tesollo_dg5f`
