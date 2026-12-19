# ROBOTIS OP3 model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `robotis_op3/op3.xml` and the meshes it uses in `robotis_op3/assets/`
- Origin: This model is derived from the public [ROBOTIS-OP3-Common description](https://github.com/ROBOTIS-GIT/ROBOTIS-OP3-Common/tree/master/op3_description/urdf).
- License: Apache License 2.0. A copy of `robotis_op3/LICENSE` is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files, as required by section 4(b) of the Apache License 2.0.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names and axes are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - The OP3 MJCF joints have no range, so `tools/mjcf_to_urdf.py` gives each
     joint plus or minus pi (the range of its position motor in the MJCF).
     ROBOTIS's own URDF (ROBOTIS-OP3-Common, op3_description) uses about
     plus or minus 0.9 pi for every joint.
   - Only the visual meshes are used (geom group 0 to 2). Collision shapes,
     inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 21 visual STL meshes (46.5 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.48 MB of GLB.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie op3`
