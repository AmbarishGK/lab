#!/bin/sh
# Rebuild the robots that people can build themselves: URDF + compressed GLB meshes.
# (SO-101, LEAP Hand, Open Duck Mini v2 and ALOHA 2 can be built too. They have their own scripts.)
# Needs: python3 with `pip install mujoco numpy`, and `npm install` in this folder.
# Usage: sh build-buildable-robots.sh /path/to/folder [robot names...]
# The folder holds one checkout per repository, named as on GitHub:
#   mujoco_menagerie (google-deepmind), AmazingHand (pollen-robotics), RUKA (ruka-hand),
#   orcahand_description (orcahand), openarm_description (enactic), ar4_ros_driver (ycheng517), LeKiwi (SIGRobotics-UIUC),
#   turtlebot3 (ROBOTIS-GIT), andino (Ekumen-OS), pupper_v3_description (G-Levine), example-robot-data (Gepetto),
#   Berkeley-Humanoid-Lite-Assets (HybridRobotics)
# With names, only those robots are rebuilt.
# The commit used for the site is listed in each robot's SOURCE.md.
# tools/buildable/ has a short plain URDF for the robots whose own file the converters cannot read. The top of each says what changed.
set -eu
SRC=${1:?path to a folder with the repositories}
shift
ONLY=" $* "
HERE=$(cd "$(dirname "$0")" && pwd)
ROBOTS="$HERE/../assets/robots"

# from_mjcf  name  simplify error  model file  extra options of mjcf_to_urdf.py
# from_urdf  name  simplify error  robot file  extra options of urdf_to_web.py
# from_short name  simplify error  extra options (the robot file is tools/buildable/<name>.urdf)
wanted() { case "$ONLY" in "  "|*" $1 "*) return 0 ;; *) return 1 ;; esac; }
empty() { rm -rf "$ROBOTS/$1/meshes" "$ROBOTS/$1/$1.urdf"; mkdir -p "$ROBOTS/$1"; }
compress() { node "$HERE/compress-glb.mjs" "$ROBOTS/$1/meshes" 0 "$2" | tail -n 1; }
from_mjcf() {
  name=$1; err=$2; model=$3; shift 3
  wanted "$name" || return 0
  empty "$name"
  python3 "$HERE/mjcf_to_urdf.py" "$SRC/$model" "$ROBOTS/$name" "$name" --source "$model" "$@"
  compress "$name" "$err"
}
from_urdf() {
  name=$1; err=$2; model=$3; shift 3
  wanted "$name" || return 0
  empty "$name"
  python3 "$HERE/urdf_to_web.py" "$SRC/$model" "$ROBOTS/$name" "$name" --source "$model" "$@"
  compress "$name" "$err"
}
from_short() {
  name=$1; err=$2; shift 2
  wanted "$name" || return 0
  empty "$name"
  python3 "$HERE/urdf_to_web.py" "$HERE/buildable/$name.urdf" "$ROBOTS/$name" "$name" --mesh-base "$SRC" --source "tools/buildable/$name.urdf" "$@"
  compress "$name" "$err"
}

# Hands. --mount-rpy turns the hand so the fingers point up and the palm faces the camera.
from_short amazing_hand 0.001 --mount-rpy 0 0 -1.5707963
from_mjcf aero_hand 0.001 mujoco_menagerie/tetheria_aero_hand_open/right_hand.xml --mount-rpy 0 -1.5707963 1.5707963 \
  --mimic right_index_dip=right_index_pip right_middle_dip=right_middle_pip right_ring_dip=right_ring_pip right_pinky_dip=right_pinky_pip right_thumb_ip=right_thumb_mcp
from_mjcf ruka 0.001 RUKA/assets/xml/hand_assembly.xml --weld-joint Palm_Joint --mount-rpy 3.1415927 0 0 \
  --mimic Index_PIP_Joint=Index_DIP_Joint Middle_PIP_Joint=Middle_DIP_Joint Ring_PIP_Joint=Ring_DIP_Joint Pinky_PIP_Joint=Pinky_DIP_Joint
from_urdf orca_hand 0.001 orcahand_description/v1/models/urdf/orcahand_right.urdf --package-dir "$SRC/orcahand_description" --mount-rpy 0 0 3.1415927

# Arms.
from_mjcf koch 0.0008 mujoco_menagerie/low_cost_robot_arm/low_cost_robot_arm.xml --mount-rpy 0 0 3.1415927
from_mjcf rebot 0.0008 mujoco_menagerie/seeed_rebot_devarm/seeed_rebot_devarm.xml --mimic joint_right=joint_left
from_urdf openarm 0.001 openarm_description/assets/robot/openarm_v2.0/urdf/example/v2.urdf --package-dir "$SRC/openarm_description" \
  --drop-link openarm_body_zed_camera_center openarm_body_zed_left_camera_frame openarm_body_zed_right_camera_frame \
  openarm_body_zed_left_camera_frame_optical openarm_body_zed_right_camera_frame_optical
from_short ar4 0.0008

# Mobile robots.
from_short lekiwi 0.004
from_short turtlebot3_burger 0.001
from_short andino 0.001

# Robots with legs.
from_mjcf pupper_v3 0.001 pupper_v3_description/description/mujoco_xml/pupper_v3_complete.xml
# The Solo12 file gives 10 radians each way for every joint, which is not a real limit. Here: 90 degrees for the side of the
# hip (the makers give 215 degrees in all) and half a turn each way for the rest (the real ones can turn more than once).
from_urdf solo12 0.001 example-robot-data/robots/solo_description/robots/solo12.urdf --package-dir "$SRC/example-robot-data" \
  --limit $(for leg in FL FR HL HR; do echo "${leg}_HAA=-1.5707963,1.5707963 ${leg}_HFE=-3.1415927,3.1415927 ${leg}_KFE=-3.1415927,3.1415927"; done)
from_urdf berkeley_humanoid_lite 0.001 Berkeley-Humanoid-Lite-Assets/data/robots/berkeley_humanoid/berkeley_humanoid_lite/urdf/berkeley_humanoid_lite.urdf \
  --package-dir "$SRC/Berkeley-Humanoid-Lite-Assets/data/robots/berkeley_humanoid/berkeley_humanoid_lite"
# ToddlerBot turns many joints through a pair of gears. The slider is the gear that moves the part, and the motor's gear
# follows it (the factors are 1 divided by the ones in the model). The neck's push rods come from fit_mimic.py.
# The two waist motors each move both waist joints, which a URDF cannot say, so their small gears stand still.
from_mjcf toddlerbot 0.003 mujoco_menagerie/toddlerbot_2xc/toddlerbot_2xc.xml --fix-joint waist_act_1 waist_act_2 \
  --mimic neck_yaw_drive=neck_yaw_driven:-1.1 neck_pitch_act=neck_pitch neck_pitch_front=neck_pitch:-1 neck_pitch_back=neck_pitch:-1 \
  left_shoulder_yaw_drive=left_shoulder_yaw_driven:-1 right_shoulder_yaw_drive=right_shoulder_yaw_driven:-1 \
  left_elbow_yaw_drive=left_elbow_yaw_driven:-1 right_elbow_yaw_drive=right_elbow_yaw_driven:-1 \
  left_wrist_pitch_drive=left_wrist_pitch_driven:-1 right_wrist_pitch_drive=right_wrist_pitch_driven:-1 \
  left_hip_yaw_drive=left_hip_yaw_driven:-1.1666667 right_hip_yaw_drive=right_hip_yaw_driven:-1.1666667
