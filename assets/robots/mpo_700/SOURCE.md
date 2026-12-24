# Neobotix MPO-700 model: source and changes

## Where these files come from

- Repository: https://github.com/neobotix/neo_simulation2
  - Commit: 832041452c1a0199afea1e9b65adf37381e96214 (2025-05-12)
  - Files used: `robots/mpo_700/mpo_700.urdf.xacro`, the files in `robots/mpo_700/urdf/`, 3 meshes in `robots/mpo_700/meshes/` and `components/meshes/SICK-S300.dae`
- License: MIT License. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Robot file: the maker writes it as xacro (URDF with variables and macros). `tools/amr/mpo_700.urdf` is a short plain URDF with
   the numbers filled in. Link and joint names, places and axes are the maker's, except where a line below says so.
   Collision shapes, weights, transmissions and simulator settings are left out.
2. The four drive modules can turn and their wheels can roll, from -180° to 180°. The maker's file holds them still, because its simulator moves the whole robot instead.
3. The wheels are 10 mm lower (0.13 m below the body's middle instead of 0.12), so that they touch the floor. Neobotix's own drawing has
   180 mm wheels, the top plate 348 mm above the floor and 23 mm of free space under the body, and with this change the model has that too
   (https://neobotix-docs.de/hardware/en/platforms/mpo-700/mechanical.html, checked 2026-12-24).
4. The drive modules stand 0.19 m to the side of the middle instead of 0.18. The same page gives 380 mm between them, Neobotix's own
   drive settings (`configs/kinematics/kinematics.yaml` in https://github.com/neobotix/neo_mpo_700-2) have 0.19, and the round
   openings in the body mesh are there too.
5. A half turn is written as 3.141593 instead of 3.14, so that the rings of the laser scanners are level.
6. The left wheels turn around +y instead of -y, so that a positive angle rolls every wheel forward.
7. The two laser scanners are moved to the places of the standard robot: the middle of the front and of the back, 360 mm from the
   middle and 181 mm above the floor (table and drawing on the same page). The robot file has them on two corners, which that page
   lists as an option, and has no holders for them, so there they float beside the body.
8. Meshes: 4 mesh files were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`, then simplified
   and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize, `EXT_meshopt_compression`).
   21,402 triangles became 17,158.

To rebuild: `sh tools/build-amr-robots.sh /path/to/folder mpo_700` (the folder holds a checkout of each repository above)
