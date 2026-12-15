# Agility Robotics Cassie model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `agility_cassie/cassie.xml` and the meshes it uses in `agility_cassie/assets/`
- Origin: This model is derived from the MJCF and assets provided by Agility Robotics.
- License: MIT License. A copy of `agility_cassie/LICENSE` is in `LICENSE.txt` in this folder.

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
2. Meshes: the 13 visual OBJ meshes (5.2 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.27 MB of GLB.
3. Each leg is a closed linkage. A URDF can only describe a tree, so the loop is opened:
   - The shin and heel springs (`left-shin`, `right-shin`, `left-heel-spring`, `right-heel-spring`) are written as fixed joints at 0, as if the springs were stiff.
   - The tarsus is a mimic of the knee (multiplier -0.9884, offset 0.2366). The foot crank (1.0130, 0.1297) and plantar rod (-1.0138, -0.1497) are mimics of the foot. These numbers were fitted with `tools/fit_mimic.py`, which solves the MJCF equality constraints across the joint range. The worst error is under 0.005 rad. At the far ends of the knee and foot range the fitted tarsus and foot crank go up to 0.12 rad past their own MJCF limits, so their URDF limits are widened to match (the viewer would otherwise stop them there).
   - The two Achilles rods hang on ball joints, which a URDF cannot move, so they are not shown.
4. The model has one material, and it uses a small texture. Its color is multiplied by the average color of that texture, so the robot shows the same blue-grey as in MuJoCo.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie cassie`
