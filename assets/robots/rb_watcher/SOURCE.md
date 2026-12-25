# Robotnik RB-WATCHER model: source and changes

## Where these files come from

- Repository: https://github.com/RobotnikAutomation/robotnik_description
  - Commit: 48b4d3cbe9c9db56cca7b6b1976890547c431d95 (2026-11-11)
  - Files used: `robots/rbwatcher/rbwatcher.urdf.xacro`, the parts it includes, 2 meshes in `meshes/bases/rbwatcher/` and `meshes/wheels/rubber_wheel/rubber_wheel.dae`
- Repository: https://github.com/RobotnikAutomation/robotnik_sensors
  - Commit: 0b86070f82b588cae5dd3abfe36fb6e478b7807e (2026-11-10)
  - Files used: the xacro files and 6 meshes of the LiDAR (`robosense_helios_16p`), the depth camera (`intel_realsense_d435`), the top camera (`link_750`) and the GPS antenna
- License: BSD 3-Clause, Copyright (c) 2025 and Copyright (c) 2023, Robotnik Automation S.L. Both are in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: the maker writes it as xacro (URDF with variables and macros). `tools/amr/rb_watcher.urdf` is a short plain URDF with
   the numbers filled in. Link and joint names, places and axes are the maker's, except where a line below says so.
   Collision shapes, weights, transmissions and simulator settings are left out.
2. The wheels turn without an end in the maker's file (`continuous`). Here they go from -180° to 180°, so each can have a slider. The limits of the top camera are the maker's.
3. Left out: the small motion sensor inside the body, and the separate mesh of the GPS mast (`mastil_gps.stl`). The frame's own mesh already
   has that mast, and the two sit inside each other.
4. Left out: two loose scraps of about 3 cm in `rbwatcher_chassis.dae` and `rbwatcher_top_structure.dae` that touch nothing (`--drop-piece` in the build script).
5. Meshes: 9 mesh files were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`, then simplified
   and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   423,023 triangles became 78,566.

To rebuild: `sh tools/build-amr-robots.sh /path/to/folder rb_watcher` (the folder holds a checkout of each repository above)
