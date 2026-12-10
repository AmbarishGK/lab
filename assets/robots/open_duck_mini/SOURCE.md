# Open Duck Mini v2 model: source and changes

## Where these files come from

- Project: Open Duck Mini
- Repository: https://github.com/apirrone/Open_Duck_Mini
- Commit: b23317a485b3cec7d8417f352478778b3475173c (2026-01-31)
- Files used: `mini_bdx/robots/open_duck_mini_v2/robot.xml` and the STL meshes next to it
- License: Apache License 2.0. A copy of the repository's `LICENSE` is in `LICENSE.txt` in this folder.
  The license file names no copyright owner, so the copyright stays with the Open Duck Mini authors.

Project names are used only to say what the model is. This site is not made
by or connected to the Open Duck Mini project.

## What was changed

These files are modified versions of the upstream model (Apache License 2.0, section 4(b)).

1. Model format: the MuJoCo MJCF model was turned into a URDF file with
   `tools/mjcf_to_urdf.py` (uses the `mujoco` Python package).
   - Each body that has a joint becomes a URDF link. Bodies with no joint
     between them are joined into the link above them.
   - Joint names, axes and limits are copied from the MJCF. Link positions
     come from the model at its zero pose, so sizes are unchanged.
   - The joints are written legs first (left, then right), then the neck,
     head and antennas, so the sliders are numbered in that order.
   - Inertias, actuators, sensors and the scene files are left out.
2. Meshes: the 45 STL meshes (18 MB) were baked into one GLB file per link
   with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.57 MB of GLB.
3. The body is fixed (the model's free joint is already commented out
   upstream), so the page shows the legs, neck, head and antennas only.
4. The start pose on the page uses the standing pose from the project's
   v2 walking code (`experiments/v2/onnx_AWD_mujoco.py`), rounded.

To rebuild: `sh tools/build-open-duck-mini.sh /path/to/Open_Duck_Mini`
