# Amazing Hand model: source and changes

## Where these files come from

- Repository: https://github.com/pollen-robotics/AmazingHand
- Commit: 3e8241074df3436a3044ced4881e3bb2133aa725 (2026-04-03)
- Files used: `Demo/AHSimulation` (the MuJoCo model of the right hand) and its meshes
- License: Apache License 2.0 (the mechanical design is under CC BY 4.0,
  https://creativecommons.org/licenses/by/4.0/). A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: the maker's model has closed loops (motor, push rod, finger). A URDF cannot have loops, so
   `tools/buildable/amazing_hand.urdf` is a plain copy with two joints for each finger: `_side` and `_bend`.
2. The tip and the bar of a finger follow `_bend` (mimic, 0.97 and 1.02). The factors are a fit to a MuJoCo
   simulation of the maker's model, within about 5 degrees.
3. The limits of `_bend` are about where the real motors stop in that simulation. The limit of `_side` (0.35
   rad) is chosen: the simulated finger reaches more when it is half bent, and less when it is straight.
4. Left out: the push rods, their ball ends that move with them, and the screws.
5. A fixed `mount` link turns the hand so the palm faces the default camera.
6. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 344,810 triangles became 55,902, in 0.23 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder amazing_hand` (the folder holds a checkout of the repository above)
