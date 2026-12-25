# Husarion ROSbot XL model: source and changes

## Where these files come from

- Repository: https://github.com/husarion/rosbot_ros
  - Commit: 9291521c8b6075eed313ce63612889a3ec1b7b61 (2026-12-23)
  - Files used: `rosbot_description/urdf/rosbot_xl.urdf.xacro` with `mecanum:=True configuration:=autonomy`, `rosbot_description/config/rosbot_xl/autonomy.yaml`, and 8 meshes in `rosbot_description/meshes/rosbot_xl/`
- Repository: https://github.com/husarion/husarion_components_description
  - Commit: 6855ff2d8a9c412a7be3da55975071aa38702d07 (2026-12-21)
  - Files used: `urdf/slamtec_rplidar.urdf.xacro`, `urdf/luxonis_oak.urdf.xacro`, `meshes/rplidar/s3.glb` and `meshes/luxonis_oak_d_pro.glb`
- License: Apache License 2.0 (the same text in both repositories). A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: the maker writes it as xacro (URDF with variables and macros). `tools/amr/rosbot_xl.urdf` is a short plain URDF with
   the numbers filled in. Link and joint names, places and axes are the maker's, except where a line below says so.
   Collision shapes, weights, transmissions and simulator settings are left out.
2. The wheels turn without an end in the maker's file (`continuous`). Here they go from -180° to 180°, so each can have a slider.
3. The small rollers of the mecanum wheels are part of the wheel. They do not turn on their own, as in the maker's file.
4. Meshes: 10 mesh files were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`, then simplified
   and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   85,392 triangles became 40,029.

To rebuild: `sh tools/build-amr-robots.sh /path/to/folder rosbot_xl` (the folder holds a checkout of each repository above)
