#!/bin/bash
# 3D 컷 미리보기(개발용). 먼저 개발 서버를 띄운다: npx vite --port 5199 --strictPort
#   tools/model/preview.sh sheet <out.png> <종목id[,id2,...]> [프로필이름]   컷 전체를 한 장에(종목마다 한 줄)
#   tools/model/preview.sh step  <out.png> <종목id> <컷번호(0부터)> [시점] [프로필이름]   컷 하나를 크게
#   tools/model/preview.sh info  <종목id> [기준점,기준점…]                 컷마다 기준점 좌표(m)
#   tools/model/preview.sh ui    <out.png> <종목id>                       실제 화면 구성요소
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
PORT="${PORT:-5199}"
BASE="http://localhost:$PORT/dev3d.html"
run() { # <profile> <args...>
  local prof="${TMPDIR:-/tmp}/b3d-chrome-$1"; shift
  "$CHROME" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --hide-scrollbars --user-data-dir="$prof" "$@" 2>/dev/null
}
case "$1" in
  sheet)
    n=$(echo "$3" | tr ',' '\n' | wc -l)
    run "${4:-main}" --window-size=1620,$((n * 172 + 12)) --virtual-time-budget=$((12000 + n * 9000)) --screenshot="$2" "$BASE?all=1&ids=$3&w=150&h=165" >/dev/null ;;
  step)
    run "${6:-main}" --window-size=760,820 --virtual-time-budget=12000 --screenshot="$2" "$BASE?ex=$3&step=$4${5:+&view=$5}" >/dev/null ;;
  info)
    run "${4:-main}" --virtual-time-budget=12000 --dump-dom "$BASE?ex=$2&info=1${3:+&pts=$3}" | sed -n '/<pre id="info">/,/<\/pre>/p' | sed 's/<[^>]*>//g' ;;
  ui)
    run "${4:-main}" --window-size=454,1500 --virtual-time-budget=16000 --screenshot="$2" "$BASE?ui=1&ex=$3" >/dev/null ;;
  *) sed -n 2,7p "$0" ;;
esac
