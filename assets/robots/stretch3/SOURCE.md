# Hello Robot Stretch 3 model: source and changes

## Where these files come from

- Collection: MuJoCo Menagerie by Google DeepMind
- Repository: https://github.com/google-deepmind/mujoco_menagerie
- Commit: c78175e250ba36b0c131b8886bdce64eb77bb22a (2026-12-13)
- Files used: `hello_robot_stretch_3/stretch.xml` and the meshes it uses in `hello_robot_stretch_3/assets/`
- Origin: This model is derived from the MJCF provided directly by Hello Robot.
- License: Apache License 2.0. A copy of `hello_robot_stretch_3/LICENSE` is in `LICENSE.txt` in this folder.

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
2. Meshes: the 74 visual OBJ and STL meshes (69.4 MB) were baked into one GLB file
   per link with their colors, then simplified and compressed with
   `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). Result: 0.38 MB of GLB.
3. The base is held still, so the two drive wheels (`joint_left_wheel`, `joint_right_wheel`) are written as fixed joints at 0.
4. Each rubber fingertip sits on two small joints with no range (`rubber_left_x`, `rubber_left_y`, `rubber_right_x`, `rubber_right_y`). They are dropped, and the fingertips are joined to their fingers.
5. The telescoping arm has four sections. In the MJCF, equality constraints make them slide together, so `joint_arm_l2`, `joint_arm_l1` and `joint_arm_l0` are written as mimics of `joint_arm_l3`. One slider moves the whole arm, up to 0.52 m.
6. The two fingers (`joint_gripper_finger_left_open`, `joint_gripper_finger_right_open`) are mimics of `joint_gripper_slide` with multiplier 10, as in the MJCF equality constraints.
7. The navigation camera joint (`joint_head_nav_cam`) is written as a fixed joint at 0. In the MJCF it has only a spring and no motor, and Hello Robot's own URDF (stretch_urdf) has it as a fixed joint: the camera does not tilt on its own on the real robot.

To rebuild: `sh tools/build-menagerie-robots.sh /path/to/mujoco_menagerie stretch3`
