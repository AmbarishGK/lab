#!/bin/sh
# Rebuild Open Duck Mini v2: URDF + compressed GLB meshes.
# Needs: python3 with `pip install mujoco`, and `npm install` in this folder.
# Usage: sh build-open-duck-mini.sh /path/to/Open_Duck_Mini
# The commit used for the site is listed in assets/robots/open_duck_mini/SOURCE.md.
set -eu
SRC=${1:?path to an Open_Duck_Mini checkout}
HERE=$(cd "$(dirname "$0")" && pwd)
out="$HERE/../assets/robots/open_duck_mini"
model=mini_bdx/robots/open_duck_mini_v2/robot.xml
rm -rf "$out/meshes" "$out/open_duck_mini.urdf"
mkdir -p "$out"
# Legs first (left, then right), then the neck and head, so the sliders are numbered that way.
python3 "$HERE/mjcf_to_urdf.py" "$SRC/$model" "$out" open_duck_mini --source "Open_Duck_Mini/$model" \
  --joint-order left_hip_yaw left_hip_roll left_hip_pitch left_knee left_ankle \
                right_hip_yaw right_hip_roll right_hip_pitch right_knee right_ankle
log=$(node "$HERE/compress-glb.mjs" "$out/meshes" 0 0.002)
echo "$log" | tail -n 1
