# LEAP Hand (right hand) model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: 526cc497b73413ecd990200b926be9357c6e6b26 (2026-12-03)
- Files used: `leap_hand/right_hand.xml` and the meshes it uses in `leap_hand/assets/`
- Origin: The LEAP Hand was made at Carnegie Mellon University. This model is derived from the public URDF in [dexsuite/dex-urdf](https://github.com/dexsuite/dex-urdf/tree/main/robots/hands/leap_hand).
- License: MIT License. A copy of `leap_hand/LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright 2023 Ananye Agarwal"

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These files are modified versions of the upstream model.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names, axes and limits are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - Only the visual meshes are used (geom group 0 to 2). Collision shapes,
     inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 10 visual OBJ meshes (8.1 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.57 MB of GLB.
3. A fixed `mount` link turns the hand (roll 0, pitch -90°, yaw 90°) so the fingers point up and the palm faces the default camera.
4. The fingertip meshes are in geom group 0 in the MJCF; they are kept as visual parts.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie leap_hand`
