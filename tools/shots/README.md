# Play 스토어 스크린샷 도구 (12/15)

작업본(`dev/index.html`)을 **출시판처럼**(`RELEASE = true` · 테스트 버튼 없음 · 광고는 흉내) 메모리 속 복사본으로 열고, 시뮬레이션 봇(`tools/sim/bot.js`)으로 진행하면서 캡처한다. 작업본·배포본 파일은 건드리지 않는다.
캡처 크기: 360×640 × 3배 = **1080×1920 (9:16)** · `TALL_` 붙은 것은 360×720 = 1080×2160.

```
cd tools/shots
node s2.js '{"bot":{"P":{"adDay":1,"adDia":2}}}'   # 새 게임 → 마지막 확장(약 500일 · 7분) · 단계마다 영업 중 · 분기마다 회식·정산 캡처 · 끝 저장본 save_final.json
node s3.js                                         # save_final.json에서 헤어쇼 · 마지막 매장 · 한우 회식 · 정비 4탭
node s4.js                                         # 같은 저장본에서 완벽 포즈 헤어쇼 · 마지막 매장(9:16 + 세로 긴) · 보통 달 정산
MODE=first node s4.js                              # 첫 매장 (15·22일)
```
- 결과는 `tools/shots/out/` (커밋 안 함). 고른 것은 `docs/play-screenshots/`.
- 영어·일본어판: 앞에 `LANG2=en` 또는 `LANG2=ja` · 결과 폴더는 `OUTDIR=…` (예: `LANG2=en OUTDIR=$PWD/out_en node s4.js`) · 표지만: `node cover.js`
- 고른 것: `docs/play-screenshots/ko` · `en` · `ja` (+ 각 `tall/`)
- 매장 캡처 직전 손님 인내심을 70 이상으로 올려 화난 얼굴이 덜 보이게 함 (`s4.js`).
- 그래픽 이미지(1024×500): 표지 코르크 게시판을 가로로 다시 배치 · 오른쪽 사진은 `02-final-salon` 일부 → `LANG2=ko CROP=잘라낸.png W=1024 H=500 DPR=1 node feat.js` (잘라낸 곳: 02 사진의 x 0~560 · y 560~1080) · 투명 없이 RGB로 저장
