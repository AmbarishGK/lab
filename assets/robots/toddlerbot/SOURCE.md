# ToddlerBot model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: 0b8773ab17a2472e819ac366cd9f73d4df352435 (2026-12-22)
- Files used: `toddlerbot_2xc/toddlerbot_2xc.xml` and its meshes
- Origin: ToddlerBot is made at Stanford University (https://toddlerbot.github.io).
- License: MIT License. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Model format: the MuJoCo MJCF model was turned into a URDF file with `tools/mjcf_to_urdf.py` (uses the
   `mujoco` Python package). Each body that has a joint becomes a URDF link, and bodies with no joint between
   them are joined. Joint names, axes and limits are copied, except where a line below says so. Only the visual
   meshes are used.
2. Gears: the slider is the joint that moves the part (`_driven`). The gear on the motor (`_drive`) follows it,
   with the ratio in the MJCF.
3. The rods and the plate behind the neck follow `neck_pitch`. `tools/fit_mimic.py` finds a factor of 1, within
   0.13 degrees.
4. The two small gears in the waist (`waist_act_1` and `waist_act_2`) are fixed: each one turns with both waist
   joints, which a URDF cannot say.
5. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/mjcf_to_urdf.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 1,352,016 triangles became 229,224, in 0.84 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder toddlerbot` (the folder holds a checkout of the repository above)
