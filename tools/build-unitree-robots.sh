#!/bin/sh
# Rebuild the Unitree robots that come from unitreerobotics/unitree_ros: URDF + compressed GLB meshes.
# Needs: python3 with `pip install mujoco numpy`, and `npm install` in this folder.
# Usage: sh build-unitree-robots.sh /path/to/unitree_ros [robot names...]
# With names, only those robots are rebuilt.
# The commit used for the site is listed in each robot's SOURCE.md.
set -eu
SRC=${1:?path to a unitree_ros checkout}
shift
ONLY=" $* "
HERE=$(cd "$(dirname "$0")" && pwd)
ROBOTS="$HERE/../assets/robots"

want() { case "$ONLY" in "  "|*" $1 "*) return 0 ;; *) return 1 ;; esac; }
start() { rm -rf "$ROBOTS/$1/meshes" "$ROBOTS/$1/$1.urdf"; mkdir -p "$ROBOTS/$1"; }
squeeze() { log=$(node "$HERE/compress-glb.mjs" "$ROBOTS/$1/meshes" 0 "$2"); echo "$log" | tail -n 1; }

# A2 comes with an MJCF file. The legs are put in the same order as the Go2 page.
if want a2; then
  start a2
  python3 "$HERE/mjcf_to_urdf.py" "$SRC/robots/a2_description/a2.xml" "$ROBOTS/a2" a2 \
    --source "unitree_ros/robots/a2_description/a2.xml" \
    --joint-order FL_hip_joint FL_thigh_joint FL_calf_joint FR_hip_joint FR_thigh_joint FR_calf_joint \
                  RL_hip_joint RL_thigh_joint RL_calf_joint RR_hip_joint RR_thigh_joint RR_calf_joint
  squeeze a2 0.001
fi
# H2 and H2 Plus come as URDF. Their .dae meshes keep the colors of each part.
if want h2; then
  start h2
  python3 "$HERE/urdf_to_web.py" "$SRC/robots/h2_description/H2.urdf" "$ROBOTS/h2" h2 \
    --source "unitree_ros/robots/h2_description/H2.urdf"
  squeeze h2 0.001
fi
if want h2_plus; then
  start h2_plus
  python3 "$HERE/urdf_to_web.py" "$SRC/robots/h2_plus/H2_Plus.urdf" "$ROBOTS/h2_plus" h2_plus \
    --source "unitree_ros/robots/h2_plus/H2_Plus.urdf"
  squeeze h2_plus 0.001
fi
# Hands: Dex3-1, Dex5-1 and the Inspire RH56DFQ hand (from the G1 folder), right hands.
# Each gets a fixed mount turn so the fingers point up and the palm faces the camera.
hand() {
  name=$1; urdf=$2; shift 2
  want "$name" || return 0
  start "$name"
  python3 "$HERE/urdf_to_web.py" "$SRC/$urdf" "$ROBOTS/$name" "$name" --source "unitree_ros/$urdf" "$@"
  squeeze "$name" 0.0005
}
hand unitree_dex3 robots/dexterous_hand_description/dex3_1/dex3_1_r.urdf --mount-rpy 0 -1.5707963 -1.5707963
hand unitree_dex5 robots/dexterous_hand_description/dex5_1/Dex5-URDF-R/Dex5-URDF-R.urdf --mount-rpy 1.5707963 0 0
# The Inspire URDF names its meshes as meshes/..., which sit in the g1_description folder.
hand inspire_hand robots/g1_description/inspire_hand/DFQ_right_hand.urdf \
  --mesh-base "$SRC/robots/g1_description" --mount-rpy 0 -1.5707963 3.1415927
