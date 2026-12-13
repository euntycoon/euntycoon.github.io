# 안드로이드 앱 포장 (Capacitor) — 107단계부터

PWABuilder(TWA)를 대신하는 새 앱 포장. 진짜 AdMob 보상형 광고를 붙이려고 바꿨다.

## 어떻게 되어 있나
- **게임은 앱 안에 넣는다** (12/10 사용자 결정 · 웹 주소에서 불러오지 않음 · 오프라인 가능)
  - 빌드할 때 `prepare-web.sh`가 복사함 → 출시판 = 루트 `index.html`(배포본) · 시험판(DEV) = `dev/index.html`(작업본) · 글꼴 `fonts/`
  - 그래서 **게임을 고쳐도 앱에 들어가려면 다시 빌드 + Play Console 업로드**가 필요함 (`/dev/` 웹 확인은 지금처럼)
- 패키지 이름 `io.github.euntycoon.salon` — PWABuilder 때와 같음 → **같은 서명 키로 서명하면 기존 앱의 업데이트**로 올라감
- 시험판(DEV): 패키지 `io.github.euntycoon.salon.dev` · 이름 '미용실 타이쿤 DEV' → 설치한 진짜 앱과 따로 깔림 · 서명은 저장소의 `android/app/debug.keystore`(비밀 아님)
- 광고: 게임 쪽 `window.AdBridge`(dev/index.html · `ADMOB_CFG`)가 `@capacitor-community/admob` 플러그인을 부름
  - `TEST_MODE = true`인 동안은 **구글 테스트 광고** · 출시판에서 `TEST_MODE = false`면 진짜 광고
  - AdMob 앱 ID는 `android/app/build.gradle`의 `manifestPlaceholders` (시험판 = 구글 테스트 ID · 출시판 = 진짜 ID)
- 아이콘: 새 아이콘 `samples/icon-cand-c1.png`로 만듦 (둥글게 잘리는 폰에서는 테두리 코르크·별 끝이 잘릴 수 있음 → 폰에서 확인)
- 시작 화면: 크림색 바탕 + 아이콘

## 빌드 (GitHub이 자동으로)
- `.github/workflows/android-app.yml` — `android-app/`·`dev/index.html`을 바꿔 푸시하면 자동 실행
- 결과물: GitHub 저장소 › Actions › `android-app` › 맨 위 실행 › 아래 **Artifacts**
  - `salon-DEV-apk` — 시험판 APK (zip 안에 apk · 폰에 바로 설치)
  - `salon-release-aab` — 출시판 AAB (서명 키 비밀이 있을 때만 · Play Console 업로드용)
- 출시판 만들 때: Actions › `android-app` › **Run workflow** → 버전 코드(Play Console에 올린 것 +1)·버전 이름 넣기
  - 🚀 121단계: 출시판 AAB는 **Run workflow로 돌릴 때만** 만들어짐 (자동 실행은 시험판만) · `prepare-web.sh`가 출시판 복사본의 `RELEASE`를 true + 버전 이름으로 바꿈 → 테스트 기능·광고 흉내 꺼짐 · 진짜 광고 · 표지 'v버전'
  - 그래서 **루트 `index.html`을 121단계 이후로 배포한 뒤** 만들어야 함 (스위치가 없으면 출시판 빌드가 실패 · 사고 방지)

## 서명 키 (GitHub 비밀 설정 · 저장소에 파일로 올리지 않기)
저장소 › Settings › Secrets and variables › Actions › New repository secret
| 이름 | 값 |
|---|---|
| `SIGN_KEYSTORE_B64` | PWABuilder 서명 키 파일(`signing.keystore`)을 글자(base64)로 바꾼 것 |
| `SIGN_STORE_PASSWORD` | `signing-key-info.txt`의 key store password |
| `SIGN_KEY_ALIAS` | 같은 파일의 key alias |
| `SIGN_KEY_PASSWORD` | 같은 파일의 key password |

윈도우 10에서 글자로 바꾸기 (설치할 것 없음 · 명령 프롬프트):
```
certutil -encodehex -f signing.keystore key.txt 0x40000001
```
→ `key.txt` 내용 전체를 `SIGN_KEYSTORE_B64`에 붙여 넣고, `key.txt`는 지운다.

## 손으로 다시 만들 때 (Claude Code)
- Capacitor 9는 Node 24 필요 → `npx -y node@24 node_modules/.bin/cap sync android`
- `./prepare-web.sh` 먼저
