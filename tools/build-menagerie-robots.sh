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
