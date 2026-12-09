# 사람 손 시뮬레이션 도구 (81단계~)

1. 작업본을 임시 복사하고 맨 끝 `requestAnimationFrame(loop);` 줄을
   `window.__ev = s => eval(s); if (!window.__noLoop) requestAnimationFrame(loop);` 로 바꿔 `tools/sim/g.html`로 저장 (작업본·배포본엔 넣지 않기 · `g*.html`은 커밋하지 않기)
2. `node run.js <이름> 900 '{}' g.html` → `out_<이름>.jsonl` (하루 0.5~0.8초)
   - 느린 손: `'{"P":{"notice":[0.6,2.4],"drag":1.5,"tap":0.7}}'`
3. `python3 ana.py out_<이름>.jsonl` → 50일 구간 요약 · 레벨·확장·스토리·헤어쇼
4. `node hsmc.js` → 헤어쇼 점수 공식만 따로 계산 (판정 수치 비교)

- `bot.js`: 영업 중 손(알아채기·? 탭·끌기 시간, 한 번에 한 동작) + 정비 결정(채용·시설·확장·재고·교육·SNS·대출·헤어쇼)
- 전부 자동이라 사람의 조작 부담(스크롤·잘못 끌기·피로)은 반영되지 않는다.

## 메이크업·네일 추적 (87단계~ · 결과 `docs/sim-87.md`)
- `node run.js A 900 '{"mk":1}' g.html` → `mknail.js`를 함께 넣어 메이크업·네일 손님 기록(`k:"mk"`) · 하루 예약(`k:"md"`) · 이상 동작(`kind` 있는 줄) · `snaps_A/` 방 캡처
- `python3 ana_mk.py out_A.jsonl` → 메뉴별 대기·끌기·퇴장 · 25일 구간 예약/취소 · 이상 동작 목록
- 저장 뜨기: 옵션에 `"dump":[300,360,470]` → `save_<이름>_<일차>.json` · 불러와 이어 돌리기: `"load":"save_B_470.json"`
- 방 시간 순서 캡처: `bash viz.sh save_B_470.json V 1 2` (2초마다 메이크업실·네일실 → `snaps_V/`)
