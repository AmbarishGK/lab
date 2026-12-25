# TurtleBot 4 model: source and changes

## Where these files come from

- Repository: https://github.com/turtlebot/turtlebot4
  - Commit: 7fd29fb420e906f3aca4a904adb54b69b11c7c00 (2025-09-09)
  - Files used: `turtlebot4_description/urdf/standard/turtlebot4.urdf.xacro`, the parts it includes, and 7 meshes in `turtlebot4_description/meshes/`
- Repository: https://github.com/iRobotEducation/create3_sim
  - Commit: 6c305843afcfe094bf8eb2a0c6997f531e526b9d (2026-09-24)
  - Files used: `irobot_create_common/irobot_create_description/urdf/create3.urdf.xacro`, the parts it includes, and `meshes/body_visual.dae` and `meshes/bumper_visual.dae`
- License: Apache License 2.0 for TurtleBot 4, BSD 3-Clause for the Create 3 (Copyright 2021 iRobot Corporation). Both are in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: the maker writes it as xacro (URDF with variables and macros). `tools/amr/turtlebot4.urdf` is a short plain URDF with
   the numbers filled in (standard model). Link and joint names, places and axes are the maker's, except where a line below says so.
   Collision shapes, weights, transmissions and simulator settings are left out.
2. The wheels turn without an end in the maker's file (`continuous`). Here they go from -180° to 180°, so each can have a slider.
3. The wheels sit on springs, and the simulator pushes them out until they reach the floor. Here they are fixed there, 4.5 mm below their top position.
4. Added: a light bar across each wheel. The maker's file draws a wheel as a plain disc, so without the bar you cannot see it turn.
5. Left out: links with no shape of their own that nothing here uses (buttons, infrared sensors, docking parts).
6. Meshes: 9 mesh files were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`, then simplified
   and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   278,881 triangles became 44,045.

To rebuild: `sh tools/build-amr-robots.sh /path/to/folder turtlebot4` (the folder holds a checkout of each repository above)
