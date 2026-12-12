#!/usr/bin/env bash
# 게임 파일을 앱 안에 넣기 (12/10 사용자 결정 · 웹 주소에서 불러오지 않음 · 오프라인 가능)
#  - 출시판: 저장소 루트 index.html (= 배포본)
#  - 시험판(DEV): dev/index.html (= 작업본) — debug 빌드에서만 출시판 index.html 을 덮어씀
#  - 글꼴: fonts/ (게임이 /fonts/… 로 읽음)
set -euo pipefail
cd "$(dirname "$0")"
ROOT=..
rm -rf www android/app/src/debug/assets
mkdir -p www android/app/src/debug/assets/public
cp "$ROOT/index.html" www/index.html
cp -r "$ROOT/fonts" www/fonts
cp "$ROOT/dev/index.html" android/app/src/debug/assets/public/index.html
echo "게임 파일 복사 완료"
