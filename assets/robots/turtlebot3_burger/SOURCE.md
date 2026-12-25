# TurtleBot3 Burger model: source and changes

## Where these files come from

- Repository: https://github.com/ROBOTIS-GIT/turtlebot3
- Commit: 328f6c97d369e60ee237a49ee5362946e169954b (2026-12-18)
- Files used: `turtlebot3_description/urdf/turtlebot3_burger.urdf` and its 4 meshes
- License: Apache License 2.0. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: `tools/buildable/turtlebot3_burger.urdf` is a short copy with one link for each part that moves.
   Places and axes are the maker's.
2. The wheels turn without an end in the maker's file (`continuous`). Here they go from -180° to 180°, so each
   can have a slider.
3. The colors are a little lighter than in the file, so the dark parts can be seen.
4. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 154,434 triangles became 83,942, in 0.28 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder turtlebot3_burger` (the folder holds a checkout of the repository above)
