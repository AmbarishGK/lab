# Pupper v3 model: source and changes

## Where these files come from

- Repository: https://github.com/G-Levine/pupper_v3_description
- Commit: 1a3c8590189d3a406219d155f4177afc491a7d77 (2024-11-08)
- Files used: `description/mujoco_xml/pupper_v3_complete.xml` and its meshes
- License: MIT License. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with `tools/mjcf_to_urdf.py` (uses the
   `mujoco` Python package). Each body that has a joint becomes a URDF link, and bodies with no joint between
   them are joined. Joint names, axes and limits are copied, except where a line below says so. Only the visual
   meshes are used.
2. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/mjcf_to_urdf.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 149,128 triangles became 99,797, in 0.35 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder pupper_v3` (the folder holds a checkout of the repository above)
