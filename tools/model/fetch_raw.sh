#!/bin/bash
# 3D 모델 원본(Z-Anatomy, CC BY-SA 4.0)을 tools/model/raw/ 에 받는다. 그다음:
#   blender -b --python tools/model/build_body.py -- tools/model/raw <작업 폴더>
#   node tools/model/pack.mjs <작업 폴더> public/models
set -e
mkdir -p "$(dirname "$0")/raw"
cd "$(dirname "$0")/raw"
BASE="https://github.com/LluisV/Z-Anatomy-Sample/raw/main/Assets/Models/1.0%20Models"
for f in MuscularSystem100 SkeletalSystem100; do
  [ -f "$f.fbx" ] || curl -L -o "$f.fbx" "$BASE/$f.fbx"
done
ls -la
