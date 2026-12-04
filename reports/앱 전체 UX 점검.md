# 고장처럼 보이는 것부터 고친다: 툴바 라벨, 패널 개수, 탭 넘침, 작은 클릭 영역

앱 전체를 사용자 눈으로 점검한 결과, 가장 큰 문제는 **패널을 열수록 화면이 고장 난 것처럼 보이는 것**이었다. 패널을 열면 툴바 라벨이 접혀 기호만 남고, 오른쪽 패널이 여러 개 쌓여 터미널이 25칸까지 좁아지고, 탭이 "CLAU"처럼 잘린다. 여기에 16px짜리 닫기 버튼, 설정 맨 아래에 묻힌 Figma, 상관없는 패널 머리에 붙은 "이게 뭐야?"가 겹쳤다. 2026년 12월에 가이드 캡처와 `WorkspacePage.tsx`, `SessionTabs.tsx`, `SplitView.tsx`, `KnowledgeGraphPanel.tsx`, `components.css`, `tokens.css`를 보고, VS Code·Linear·Conductor 등의 패턴과 비교했다. 아래 표의 "상태"는 이 점검 뒤에 실제로 반영한 것이다.

## 발견과 반영

| # | 위치 | 문제 | 고친 방법 | 상태 |
|---|---|---|---|---|
| 1 | `.c-toolbar`(container `tabbar`) | 오른쪽 패널을 열면 메인 열이 640px 아래로 줄어 토글이 모두 기호만 남는다. 패널을 바꾸는 바로 그 순간 라벨이 사라진다 | 눌린(열린) 패널 버튼은 좁아도 라벨 유지 | 반영 |
| 2 | `WorkspacePage.tsx` 패널 상태 6개 | 변경·실행·확장·노트·스펙·프리뷰가 동시에 쌓여 터미널이 좁아진다 | 툴바 버튼은 오른쪽 패널을 한 번에 하나만 열고 ⌥클릭은 옆에 같이. 패널 안에서 여는 것(그래프 → 노트, 실행 → 프리뷰)은 기존처럼 옆에. 창이 좁으면 가장 오래된 것을 닫는 `usePanelFit` 유지 | 반영 |
| 3 | `.c-tabbar`, `SessionTabs.tsx` | 마지막 탭이 잘린 채 더 있다는 표시가 없다. 계정 배지가 사이드바·탭·창 머리에 세 번 | 넘친 탭은 오른쪽 끝 "⌄ N" 메뉴, 선택 탭은 그 버튼 밑에 가려지지 않게. 계정 배지는 프로젝트 기본 계정과 다를 때만 | 반영 |
| 4 | 패널 머리 | 확대 버튼이 ⤢ · ⛶ · ⇱로 제각각, 변경·실행은 없음. ⛶는 앱 전체 창 버튼과 같은 기호 | 공통 `PanelHead` 동작 칸, 항상 `[⤢][×]` 순서 | 보류(사용자 결정으로 제외) |
| 5 | 탐색기·스펙 머리 | 버튼 약 11개, "이게 뭐야?"와 "?"가 나란히 | "이게 뭐야?"는 사이드바 하단으로 옮김. 나머지 정리는 보류 | 일부 반영 |
| 6 | 툴바 첫 항목 `AccountSwitch` | 프로젝트 설정인 공용/개인이 보기 토글과 붙어 같은 종류처럼 보인다 | 구분선 또는 프로젝트 메뉴로 | 보류 |
| 7 | `SessionTabs` `+` | 분할·지난 세션은 단축키나 오른쪽 클릭으로만 찾을 수 있다 | `+` 옆 ⌄: 탭 종류, 오른쪽·아래로 분할, 지난 세션 이어 하기, 워크트리 | 반영 |
| 8 | `SpecBoardView.tsx` 상세 | 상세 서랍이 두 번째 칸을 덮어 카드 글자가 잘린다 | 넓으면 보드 옆에 나란히, 좁으면 보드 전체를 덮음(`SIDE_DETAIL_PX`) | 반영 |
| 9 | `FigmaSettings` | 긴 설정 맨 아래, 주 버튼 두 개(섹션의 "저장하고 로그인"과 하단 "저장") | 테두리 있는 "연동" 섹션(`DialogGroup title`), 섹션 안 버튼은 보조 | 반영 |
| 10 | `.c-tab__close` 18px(토큰 규칙 위반), `.c-pane__close`·`__zoom` 16px | 클릭 영역이 작다 | `--size-hit: 24px` 토큰 | 반영 |
| 11 | `UsageGauge`, 빈 "원격" 그룹 | 0만 보여주는 사용량이 약 200px, 빈 그룹에 두 줄 안내 | 한 줄 요약, 빈 그룹 숨기기 | 보류(디자인 개편 9단계) |
| 12 | 스펙·그래프 이름 | 패널 제목이 "스펙"과 "그래프"를 오간다 | 패널 이름은 "스펙", 보드가 첫 보기 | 보류 |

함께 찾은 버그: Figma 칩 바의 버튼과 ×가 눌리지 않았다. xterm의 레이어(링크 캔버스 z 2, IME 도우미 z 5, 스크롤바 z 11)가 오버레이(z 1)와 같은 쌓임 맥락에 있었기 때문이다. `.c-pane__term { isolation: isolate }`로 고쳤고, 찾기 바와 겹치면 칩 바가 그 아래로 내려간다.

## 지킬 것

첫 실행 체크리스트와 ⌘K → "시작 점검" 다시 열기, 빈 프로젝트 화면의 열기 버튼과 단축키 표시, ⌘K 하단 힌트, 프로젝트 줄 아래 "기다리는 것" 한 줄(Conductor·Claude Code 데스크톱의 상태 한눈에 보기와 같은 패턴)은 그대로 둔다.

## 근거로 삼은 패턴

- VS Code: 레이아웃 토글은 제목 표시줄 오른쪽 고정 위치, 보조 사이드바는 한 번에 보기 하나 ([custom layout](https://code.visualstudio.com/docs/configure/custom-layout))
- NN/g: 아이콘에는 글자 라벨을 보이게, 호버에만 나오는 라벨은 비용이 든다 ([icon usability](https://www.nngroup.com/articles/icon-usability/)), Smashing Magazine도 툴팁은 라벨의 대체가 아니라고 본다 ([article](https://www.smashingmagazine.com/2016/10/icons-as-part-of-a-great-user-experience))
- Conductor와 Claude Code 데스크톱: 사이드바가 상태·실행 표시·개수를 맡고 패널은 보조 ([Conductor](https://www.conductor.build/docs/core/parallel-agents), [Claude Code desktop](https://claude.com/blog/claude-code-desktop-redesign))
