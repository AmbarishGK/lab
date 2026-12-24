# RUKA model: source and changes

## Where these files come from

- Repository: https://github.com/ruka-hand/RUKA
- Commit: fe4f60805e7415bbeda8e7d49ef6fc094d653c41 (2025-08-11)
- Files used: `assets/xml/hand_assembly.xml` and its meshes
- License: MIT License. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with `tools/mjcf_to_urdf.py` (uses the
   `mujoco` Python package). Each body that has a joint becomes a URDF link, and bodies with no joint between
   them are joined. Joint names, axes and limits are copied, except where a line below says so. Only the visual
   meshes are used.
2. The joint `Palm_Joint`, which turns the whole hand on its stand, is fixed.
3. Each tip joint (called PIP in the file) copies the joint before it (DIP), because one cable moves both on the
   real hand. The same angle for both is a choice for this page.
4. A fixed `mount` link turns the hand so the fingers point up and the palm faces the default camera.
5. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/mjcf_to_urdf.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 52,518 triangles became 27,680, in 0.12 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder ruka` (the folder holds a checkout of the repository above)
