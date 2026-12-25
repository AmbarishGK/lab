# Solo12 model: source and changes

## Where these files come from

- Repository: https://github.com/Gepetto/example-robot-data
- Commit: 3bc9c932e5c1e097a811dcb877c76d74f1dd5442 (2026-12-23)
- Files used: `robots/solo_description/robots/solo12.urdf` and its meshes
- Origin: The files come from the Open Dynamic Robot Initiative (https://github.com/open-dynamic-robot-initiative/robot_properties_solo).
- License: BSD 3-Clause for the Solo files (stated in `robots/solo_description/README.md`), BSD 2-Clause for the
  collection. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Limits: the file gives 10 radians each way for every joint, which is not a real limit. Here the side joints
   (HAA) go 90° each way and the others 180° each way. The makers say that the hips and knees of the real robot
   can turn more than once.
2. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 50,736 triangles became 22,022, in 0.10 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder solo12` (the folder holds a checkout of the repository above)
