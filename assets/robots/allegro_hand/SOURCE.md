# Allegro Hand v3 (right hand) model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: 526cc497b73413ecd990200b926be9357c6e6b26 (2026-12-03)
- Files used: `wonik_allegro/right_hand.xml` and the meshes it uses in `wonik_allegro/assets/`
- Origin: The Allegro Hand is made by Wonik Robotics. This model is derived from the public allegro_hand_description URDF in [simlabrobotics/allegro_hand_ros](https://github.com/simlabrobotics/allegro_hand_ros).
- License: BSD 2-Clause License. A copy of `wonik_allegro/LICENSE` is in `LICENSE.txt` in this folder.
  Copyright line in the license: "Copyright (c) 2016, SimLab"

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
2. Meshes: the 11 visual STL meshes (0.8 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.09 MB of GLB.
3. A fixed `mount` link turns the hand (roll 0, pitch -90°, yaw 90°) so the fingers point up and the palm faces the default camera.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie allegro_hand`
