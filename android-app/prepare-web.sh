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
# 🚀 121단계: 출시판 스위치 — 출시판(www)만 RELEASE = true + 버전 이름 (테스트 기능·광고 흉내 꺼짐 · 표지에 v버전)
#   시험판(DEV)은 작업본 그대로라 테스트 기능이 켜져 있음
OFF="const RELEASE = false, APP_VER = '';"
if grep -qF "$OFF" www/index.html; then
  VN="${VNAME:-1.0}"; VN="${VN//[^0-9A-Za-z._-]/}"
  sed -i "s/const RELEASE = false, APP_VER = '';/const RELEASE = true, APP_VER = '${VN}';/" www/index.html
  echo "출시판 스위치 켬 (v${VN})"
else
  echo "⚠️ 배포본 index.html에 출시판 스위치가 없음 (121단계 이전 배포본) — 출시판은 테스트 기능이 켜진 채"
fi
echo "게임 파일 복사 완료"
