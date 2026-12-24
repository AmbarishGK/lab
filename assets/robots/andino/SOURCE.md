# Andino model: source and changes

## Where these files come from

- Repository: https://github.com/Ekumen-OS/andino
- Commit: 2e634f637695a016c6805748cd4149a650ca68f4 (2026-12-23)
- Files used: `andino_description/urdf/andino.urdf.xacro`, the parts it includes, and 10 meshes
- License: BSD 3-Clause License. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: written as xacro (URDF with variables). `tools/buildable/andino.urdf` is a short plain URDF with
   the numbers filled in and one link for each part that moves.
2. The caster at the back does not turn.
3. The wheels turn without an end in the maker's file (`continuous`). Here they go from -180° to 180°, so each
   can have a slider.
4. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 94,764 triangles became 38,894, in 0.14 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder andino` (the folder holds a checkout of the repository above)
