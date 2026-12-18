# Apptronik Apollo model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `apptronik_apollo/apptronik_apollo.xml` and the meshes it uses in `apptronik_apollo/assets/`
- Origin: This model is derived from the Apptronik Apollo description in MuJoCo Menagerie (its README does not name an upstream file).
- License: Apache License 2.0. A copy of `apptronik_apollo/LICENSE` is in `LICENSE.txt` in this folder.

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
2. Meshes: the 44 visual STL meshes (71.2 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.84 MB of GLB.
3. The model has an empty marker body on the world (`world_link`), which is not part of the robot, so it is left out.
4. The source meshes have about 1.5 million triangles, so they are simplified more than the other models (shape error 0.006 of each mesh's size) to keep the download small.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie apollo`
