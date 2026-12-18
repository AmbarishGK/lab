# ALOHA 2 model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `aloha/aloha.xml` and the meshes it uses in `aloha/assets/`
- Origin: This model is derived from Menagerie's [ViperX 300 6DOF](https://github.com/google-deepmind/mujoco_menagerie/tree/main/trossen_vx300s) model, with the ALOHA 2 gripper design.
- License: BSD 3-Clause License. A copy of `aloha/LICENSE` is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names, axes and limits are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - Only the visual meshes are used (geom group 0 to 2). Collision shapes,
     inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 12 visual STL meshes (8.3 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.17 MB of GLB.
3. The model has two copies of the same arm, with names under `left/` and `right/`. That part is kept, written with `_` (for example `left_waist`), so the names stay unique.
4. The two arms have no shared parent body in the MJCF, so a `mount` link holds both of them where they sit in the MJCF. The table and the frame (in `scene.xml`) are left out.
5. In each gripper the second finger (`left_right_finger`, `right_right_finger`) is written as a mimic of the first, so one slider moves both fingers. In the MJCF they are tied by an equality constraint.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie aloha`
