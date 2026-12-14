# Tampermonkey Userscripts

만화 뷰어와 소설 뷰어를 함께 관리하는 npm workspaces 저장소입니다. 각 뷰어는 Tampermonkey에 개별 설치하며, 버전과 업데이트 주소도 독립적으로 관리합니다.

## 뷰어 설치와 사용

Tampermonkey가 설치된 브라우저에서 원하는 뷰어의 설치 링크를 여세요.

| 뷰어 | 사용법 | 설치 |
| --- | --- | --- |
| 만화 뷰어 | 만화 회차에서 **뷰어보기** 또는 `i`로 엽니다. 창 너비가 600 CSS px 미만이면 한 쪽씩, 그 이상이면 두 쪽씩 표시합니다. | [만화 뷰어 설치](https://raw.githubusercontent.com/wkair/tampermonkey-scripts/main/packages/comic-viewer/dist/comic-viewer.user.js) |
| 소설 뷰어 | 뉴토끼 소설 회차에서 **소설 뷰어** 또는 `i`로 엽니다. 한 쪽씩 보기와 스크롤 보기를 지원하며 독서 위치를 저장합니다. | [소설 뷰어 설치](https://raw.githubusercontent.com/wkair/tampermonkey-scripts/main/packages/novel-viewer/dist/novel-viewer.user.js) |

두 뷰어 모두 가운데 탭으로 메뉴를 열고 `Esc`로 뷰어를 닫을 수 있습니다. 만화 뷰어의 읽기 방향, 화면 맞춤, 확대 및 페이지 묶음 설정은 [만화 뷰어 사용 설명](packages/comic-viewer/README.md)을 참고하세요.

소설 뷰어에서는 `j`와 `k`로 다음·이전 쪽, `l`과 `h`로 다음·이전 회차로 이동합니다. `m`으로 메뉴를 열고 **설정 → 탭 방향**에서 다음 쪽으로 넘길 방향을 고를 수 있습니다. 글자 크기·말풍선·회차 책갈피는 사이트의 기능을 사용합니다.

## 패키지 구성

| 경로 | 내용 |
| --- | --- |
| [packages/comic-viewer](packages/comic-viewer/) | 만화 뷰어 소스, 회차 HTML 테스트 자료, 빌드 결과 검증 및 [작업 인계 문서](packages/comic-viewer/HANDOFF.md) |
| [packages/novel-viewer](packages/novel-viewer/) | 소설 뷰어 소스, 스타일, 메뉴 아이콘 및 로컬 미리보기용 페이지 |
| [packages/shared](packages/shared/) | 공통 유틸리티 패키지 |

## 로컬 개발

Node.js 20.19 이상(20.x) 또는 22.12 이상이 필요합니다. 저장소 루트에서 `npm ci`로 의존성을 설치한 뒤, 작업할 뷰어의 개발 서버를 실행하세요.

| 뷰어 | 개발 서버 명령 | 개발용 스크립트 설치 페이지 |
| --- | --- | --- |
| 만화 | `npm run dev:comic-viewer` | [로컬 서버 5173](http://127.0.0.1:5173/) |
| 소설 | `npm run dev:novel-viewer` | [로컬 서버 5174](http://127.0.0.1:5174/) |

개발용 스크립트는 뷰어별로 한 번 설치합니다. 작업 중인 뷰어의 배포용 스크립트를 잠시 끄고 개발 서버를 켜 두세요. 해당 패키지의 `src/`를 수정하고 실제 회차 페이지를 새로고침하면 변경 사항이 반영됩니다.

## 빌드와 검증

다음 명령은 모두 저장소 루트에서 실행합니다.

| 대상 | 빌드 | 테스트 |
| --- | --- | --- |
| 만화 뷰어 | `npm run build:comic-viewer` | `npm run test:comic-viewer` |
| 소설 뷰어 | `npm run build:novel-viewer` | `npm test --workspace=packages/novel-viewer` |
| 전체 | `npm run build:all` | `npm test` |

만화 뷰어의 설치 파일까지 검사하려면 `npm run test:build --workspace=packages/comic-viewer`를 실행하세요. 다시 빌드한 뒤 메타데이터와 뷰어 열기·페이지 이동·종료 동작을 검증합니다.

## 배포

각 뷰어의 `userscript.json`에서 버전, 실행할 주소 패턴(`match`), 설치·업데이트 주소를 관리합니다. 만화 뷰어는 화면에도 버전을 표시하므로 `src/main.js`의 `VERSION`도 함께 올리세요.

변경한 뷰어를 빌드하고 소스·메타데이터와 해당 패키지의 `dist/*.user.js`를 함께 커밋해 `main`에 반영합니다. Tampermonkey는 각 뷰어의 설치 링크에서 새 버전을 확인합니다.
