#!/bin/sh
# Rebuild the robots that come from MuJoCo Menagerie: URDF + compressed GLB meshes.
# Needs: python3 with `pip install mujoco`, and `npm install` in this folder.
# Usage: sh build-menagerie-robots.sh /path/to/mujoco_menagerie [robot names...]
# With names, only those robots are rebuilt.
# The commit used for the site is listed in each robot's SOURCE.md.
set -eu
MEN=${1:?path to a mujoco_menagerie checkout}
shift
ONLY=" $* "
HERE=$(cd "$(dirname "$0")" && pwd)
ROBOTS="$HERE/../assets/robots"

# Hands get an extra turn (--mount-rpy) so the fingers point up and the palm faces the camera.
# name  model file  simplify error  extra converter options
build() {
  name=$1; model=$2; err=$3; shift 3
  case "$ONLY" in "  "|*" $name "*) ;; *) return 0 ;; esac
  out="$ROBOTS/$name"
  rm -rf "$out/meshes" "$out/$name.urdf"
  mkdir -p "$out"
  python3 "$HERE/mjcf_to_urdf.py" "$MEN/$model" "$out" "$name" --source "mujoco_menagerie/$model" "$@"
  log=$(node "$HERE/compress-glb.mjs" "$out/meshes" 0 "$err")
  echo "$log" | tail -n 1
}

build panda        franka_emika_panda/panda.xml 0.0008 --mimic finger_joint2=finger_joint1
build go2          unitree_go2/go2.xml          0.001
build g1           unitree_g1/g1.xml            0.001
build leap_hand    leap_hand/right_hand.xml     0.002 --mount-rpy 0 -1.5707963 1.5707963
build allegro_hand wonik_allegro/right_hand.xml 0.0008 --mount-rpy 0 -1.5707963 1.5707963
build shadow_hand  shadow_hand/right_hand.xml   0.0008 --mount-rpy -1.5707963 -1.5057993 3.1141386

# Added in the "community robots" round. Fingers that MuJoCo ties with an equality constraint are
# written as mimic joints (CHILD=LEADER:MULT:OFFSET). For a linkage, tools/fit_mimic.py finds the
# numbers: run it with the same leader and followers to check them.
build yam          i2rt_yam/yam.xml             0.0008 --mimic right_finger=left_finger:-1
build xarm7        ufactory_xarm7/xarm7.xml     0.0008 --mimic left_finger_joint=left_driver_joint \
  left_inner_knuckle_joint=left_driver_joint right_driver_joint=left_driver_joint \
  right_finger_joint=left_driver_joint right_inner_knuckle_joint=left_driver_joint
build wx250s       trossen_wx250s/wx250s.xml    0.0008 --mimic right_finger=left_finger:-1
build piper        agilex_piper/piper.xml       0.0008 --mimic joint8=joint7:-1
build iiwa14       kuka_iiwa_14/iiwa14.xml      0.0008
build ur5e         universal_robots_ur5e/ur5e.xml 0.0008
build h1           unitree_h1/h1.xml            0.001
build booster_t1   booster_t1/t1.xml            0.001
build op3          robotis_op3/op3.xml          0.001
build berkeley_humanoid berkeley_humanoid/berkeley_humanoid.xml 0.002
# Cassie: the shin and heel springs stay at 0. The tarsus follows the knee and the foot crank and
# plantar rod follow the foot (fit with fit_mimic.py, worst error under 0.005 rad). The Achilles rods
# sit on ball joints, which a URDF cannot move, so they are left out.
build cassie       agility_cassie/cassie.xml    0.001 --fix-joint left-shin right-shin left-heel-spring right-heel-spring \
  --hide-body left-achilles-rod right-achilles-rod \
  --mimic left-tarsus=left-knee:-0.9884:0.2366 right-tarsus=right-knee:-0.9884:0.2366 \
  left-foot-crank=left-foot:1.0130:0.1297 right-foot-crank=right-foot:1.0130:0.1297 \
  left-plantar-rod=left-foot:-1.0138:-0.1497 right-plantar-rod=right-foot:-1.0138:-0.1497

# Added in the "fun robots" round.
# Spot: the model with the arm on its back (spot_arm.xml).
build spot         boston_dynamics_spot/spot_arm.xml 0.001
# ALOHA: two arms with the same joint names under "left/" and "right/", so the names keep that part.
# The second finger of each gripper follows the first.
build aloha        aloha/aloha.xml              0.001 --keep-prefix \
  --mimic left_right_finger=left_left_finger right_right_finger=right_left_finger
build apollo       apptronik_apollo/apptronik_apollo.xml 0.006
# Stretch 3: the four telescope sections slide together, the two fingers follow the gripper slide
# (10 times, as in the MJCF), and the small rubber fingertip joints are joined to the fingers.
# The base is held still, so its two drive wheels stay at 0. The navigation camera has no motor on the
# real robot (Hello Robot's own URDF has it as a fixed joint), so it is fixed here too.
build stretch3     hello_robot_stretch_3/stretch.xml 0.001 \
  --fix-joint joint_left_wheel joint_right_wheel joint_head_nav_cam \
  --weld-joint rubber_left_x rubber_left_y rubber_right_x rubber_right_y \
  --mimic joint_arm_l2=joint_arm_l3 joint_arm_l1=joint_arm_l3 joint_arm_l0=joint_arm_l3 \
  joint_gripper_finger_left_open=joint_gripper_slide:10 joint_gripper_finger_right_open=joint_gripper_slide:10
