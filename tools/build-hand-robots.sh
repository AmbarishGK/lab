#!/bin/sh
# Rebuild the hands that come from their makers' own GitHub repositories: URDF + compressed GLB meshes.
# Needs: python3 with numpy, and `npm install` in this folder.
# Usage: sh build-hand-robots.sh /path/to/folder [robot names...]
# The folder holds one checkout per repository, named as on GitHub:
#   ability-hand-api (psyonicinc), revo2_description (BrainCoTech), wuji-hand-description (wuji-technology),
#   linkerhand-urdf (linker-bot), tesollo_model (tesollodelto), apex-hand-urdf (RysenRobotics)
# With names, only those robots are rebuilt.
# The commit used for the site is listed in each robot's SOURCE.md.
# Unitree hands (Dex3-1, Dex5-1, Inspire) are built by build-unitree-robots.sh.
set -eu
SRC=${1:?path to a folder with the hand repositories}
shift
ONLY=" $* "
HERE=$(cd "$(dirname "$0")" && pwd)
ROBOTS="$HERE/../assets/robots"

# Each hand is turned with a fixed mount link (--mount-rpy) so the fingers point up and the
# palm faces the default camera.
# name  repo  URDF in the repo  extra converter options
build() {
  name=$1; repo=$2; urdf=$3; shift 3
  case "$ONLY" in "  "|*" $name "*) ;; *) return 0 ;; esac
  out="$ROBOTS/$name"
  rm -rf "$out/meshes" "$out/$name.urdf"
  mkdir -p "$out"
  python3 "$HERE/urdf_to_web.py" "$SRC/$repo/$urdf" "$out" "$name" --source "$repo/$urdf" "$@"
  log=$(node "$HERE/compress-glb.mjs" "$out/meshes" 0 0.0005)
  echo "$log" | tail -n 1
}

build psyonic_hand   ability-hand-api      URDF/ability_hand_right_large.urdf --mount-rpy 0 0 3.1415927
build brainco_revo2  revo2_description     urdf/revo2_right_hand.urdf \
  --package-dir "$SRC/revo2_description" --mount-rpy 0 0 -1.5707963
build wuji_hand      wuji-hand-description urdf/right.urdf --mount-rpy 0 0 -1.5707963
build linkerhand_l20 linkerhand-urdf       L20/right/linkerhand_l20_right.urdf --mount-rpy 0 0 -1.5707963
build tesollo_dg5f   tesollo_model         dg5f/dg5f_right.urdf \
  --package-dir "$SRC/tesollo_model/dg5f/meshes" --mount-rpy 0 0 -1.5707963
build apex_hand      apex-hand-urdf        apex_hand_right/apex_hand_right.urdf --mount-rpy 0 0 -1.5707963
