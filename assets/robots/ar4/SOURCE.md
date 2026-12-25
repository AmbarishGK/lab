# AR4 model: source and changes

## Where these files come from

- Repository: https://github.com/ycheng517/ar4_ros_driver
- Commit: 4b88db1c924515f7ce343105d46a637ecf2d7659 (2026-04-04)
- Files used: `annin_ar4_description/urdf/` (the mk3 arm and the gripper) and their meshes
- License: MIT License. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: written as xacro (URDF with variables). `tools/buildable/ar4.urdf` is a plain URDF with the
   numbers of the mk3 filled in.
2. The second gripper jaw copies the first one, so one slider moves both.
3. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 99,673 triangles became 44,844, in 0.16 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder ar4` (the folder holds a checkout of the repository above)
