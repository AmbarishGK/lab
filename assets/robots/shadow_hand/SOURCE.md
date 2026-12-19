# Shadow Dexterous Hand, E3M5 version (right hand) model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: 526cc497b73413ecd990200b926be9357c6e6b26 (2026-12-03)
- Files used: `shadow_hand/right_hand.xml` and the meshes it uses in `shadow_hand/assets/`
- Origin: The original URDF and meshes were provided by Shadow Robot Company to MuJoCo Menagerie under the Apache License 2.0.
- License: Apache License 2.0. A copy of `shadow_hand/LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright 2022 Shadow Robot Company Ltd"

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files, as required by section 4(b) of the Apache License 2.0.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names, axes and limits are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - Only the visual meshes are used (geom group 0 to 2). Collision shapes,
     inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 12 visual OBJ meshes (3.4 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.16 MB of GLB.
3. A fixed `mount` link turns the hand (roll -90°, pitch -86.3°, yaw 178.4°) so the fingers point up and the palm faces the default camera.
4. The presets on the page use poses from `shadow_hand/keyframes.xml`. "Hold a ball" and "Pinch" are moved back a little so the fingers stop just before they touch. "Fist" uses the finger values of the "rock" pose, with the thumb pulled back (thumb values changed) so it does not run into the fingers.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie shadow_hand`
