#!/bin/sh
# Rebuild the mobile robots (AMRs): URDF + compressed GLB meshes.
# Needs: python3 with `pip install mujoco numpy`, and `npm install` in this folder.
# Usage: sh build-amr-robots.sh /path/to/folder [robot names...]
# The folder holds one checkout per repository, named as on GitHub:
#   turtlebot4 (turtlebot), create3_sim (iRobotEducation), rosbot_ros and husarion_components_description (husarion),
#   neo_simulation2 (neobotix), robotnik_description and robotnik_sensors (RobotnikAutomation)
# With names, only those robots are rebuilt.
# The commits used for the site are listed in each robot's SOURCE.md.
# The makers write these robot files as xacro. tools/amr/ has a short plain copy of each, with the changes listed at the top.
set -eu
SRC=${1:?path to a folder with the repositories}
shift
ONLY=" $* "
HERE=$(cd "$(dirname "$0")" && pwd)
ROBOTS="$HERE/../assets/robots"

# Two loose scraps in the RB-WATCHER's meshes that touch nothing.
SCRAPS="base_link=-0.3008,0,0.2216,0.017 top_structure_link=-0.1668,-0.0012,0.2469,0.017"

for name in turtlebot4 rosbot_xl mpo_700 rb_watcher; do
  case "$ONLY" in "  "|*" $name "*) ;; *) continue ;; esac
  out="$ROBOTS/$name"
  rm -rf "$out/meshes" "$out/$name.urdf"
  mkdir -p "$out"
  python3 "$HERE/urdf_to_web.py" "$HERE/amr/$name.urdf" "$out" "$name" --mesh-base "$SRC" --source "tools/amr/$name.urdf" \
    $([ "$name" = rb_watcher ] && echo --drop-piece $SCRAPS)
  log=$(node "$HERE/compress-glb.mjs" "$out/meshes" 0 0.001)
  echo "$log" | tail -n 1
done
