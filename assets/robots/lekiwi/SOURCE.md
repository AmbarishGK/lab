# LeKiwi model: source and changes

## Where these files come from

- Repository: https://github.com/SIGRobotics-UIUC/LeKiwi
- Commit: efa608d7ee5a495a4803b1d28cd0c955b4f1e033 (2026-08-05)
- Files used: `URDF/LeKiwi.urdf` and its meshes
- License: Apache License 2.0. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: `tools/buildable/lekiwi.urdf` is a short copy with one link for each part that moves, and simple
   names.
2. The arm has the zero pose, the directions and the limits of the SO-101 (the maker's file starts it in another
   pose and has no real limits). The lengths match the lab's SO-101.
3. The rollers of an omni wheel do not turn on their own: they are part of the wheel.
4. The wheels turn without an end in the maker's file. Here they go from -180° to 180°, so each can have a
   slider.
5. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 1,222,606 triangles became 63,408, in 0.25 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder lekiwi` (the folder holds a checkout of the repository above)
