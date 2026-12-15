# 사람 손 시뮬레이션 도구 (81단계~)

1. 작업본을 임시 복사하고 맨 끝 `requestAnimationFrame(loop);` 줄을
   `window.__ev = s => eval(s); if (!window.__noLoop) requestAnimationFrame(loop);` 로 바꿔 `tools/sim/g.html`로 저장 (작업본·배포본엔 넣지 않기 · `g*.html`은 커밋하지 않기)
2. `node run.js <이름> 900 '{}' g.html` → `out_<이름>.jsonl` (하루 0.5~0.8초)
   - 느린 손: `'{"P":{"notice":[0.6,2.4],"drag":1.5,"tap":0.7}}'`
3. `python3 ana.py out_<이름>.jsonl` → 50일 구간 요약 · 레벨·확장·스토리·헤어쇼
4. `python3 ana_mo.py out_<이름>.jsonl` → 월말 정산마다 매출·급여·월세·돈 쓴 곳(재고·유료 광고·연수·헤어쇼…) (127단계)
5. `node shots.js <저장 폴더> 20,150,400` → 그 날짜 정비 화면 탭별 길이·버튼 수 + 전체 캡처 (127단계)
6. `node hsmc.js` → 헤어쇼 점수 공식만 따로 계산 (판정 수치 비교)

- `bot.js`: 영업 중 손(알아채기·? 탭·끌기 시간, 한 번에 한 동작) + 정비 결정(채용·시설·확장·재고·교육·SNS·대출·헤어쇼)
- 127단계: 광고 제한이 현실 하루 기준이라 게임 `adReset`(6)일마다 하루가 지난 것으로 봄
- 전부 자동이라 사람의 조작 부담(스크롤·잘못 끌기·피로)은 반영되지 않는다.
- 139단계: 매니저를 뽑은 뒤 알아서 움직이는 단골(`regSelf()`)은 끌지 않음 · 예전처럼 끌려면 옵션 `'{"dragReg":true}'` · 기능을 끄고 비교하려면 `'{"pre":"REG_AUTO.on=false"}'`
- 141단계 시뮬(`docs/sim-141.md`) 옵션: `'{"P":{"noTreat":true}}'` 음료·간식 안 씀(피로회복제만) · `"adDia":1,"adDiaReal":1` 💎 광고 현실 하루 1번 · `"adDay":1,"adDia":5,"hsAgain":true,"adBuild":20` 광고 할당량 전부(매출 1.5배·💎·헤어쇼·공사 단축) · `"snsAd":false` 유료 광고 안 함
- `"boost":{"mul":1.25,"cost":3,"days":7}` 💎 시술 속도 증가제 — 142단계부터 게임의 ⚡ 집중 영양제(`boostBuy()`)를 💎가 있으면 늘 삼 (그 전 작업본에서는 봇이 흉내)
- 여러 판을 동시에: 작업 목록을 한 줄에 `이름 옵션JSON`으로 써서 4개씩 돌림 (xargs는 JSON 따옴표를 지워서 안 됨)
