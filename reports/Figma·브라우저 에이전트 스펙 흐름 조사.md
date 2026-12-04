# Figma로 스펙을 다루는 흐름은 "링크 → 구현 → 브라우저로 비교"이고, 규칙은 팀마다 다르다

Figma MCP, 브라우저 에이전트(Claude in Chrome, Playwright MCP, Chrome DevTools MCP), 코딩 에이전트를 함께 쓰는 사람들은 대개 **Figma 링크를 주고 → 구현하고 → 실행 중인 앱을 브라우저로 열어 Figma와 비교한다.** Figma 공식 가이드와 Anthropic의 Claude in Chrome 문서 모두 이 마지막 비교 단계를 대표 사용 예로 든다. 반면 **스펙 안에 Figma 링크를 어디에 둘지, 검증 근거를 어떻게 남길지에는 표준이 없다.** Spec Kit, Kiro, OpenSpec도 Figma 규칙을 두지 않는다. 그래서 앱은 특정 팀의 방식(예: 우리가 본 한 레포의 규칙)에 맞추지 말고, **어떤 방식도 가정하지 않는 기능**을 만들어야 한다. 2026년 12월 웹 조사이고, 한 곳(figma-verify 스킬 페이지, 403)은 검색 요약만 봤다. 추론은 "(추론)"으로 적었다.

## 흔한 흐름 다섯 가지

**A. Figma 링크 → 구현 → Figma와 대조(가장 흔함).** 프레임이나 레이어 URL을 주면 에이전트가 node-id를 뽑아 `get_design_context`, `get_screenshot`, `get_variable_defs`를 부른다. Figma 공식 가이드는 마지막 단계를 "완료로 표시하기 전에 1:1 모양과 동작을 Figma와 대조"로 둔다 ([Figma MCP server guide](https://github.com/figma/mcp-server-guide), [tools and prompts](https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts)).

**B. 구현 → 브라우저로 앱 열기 → Figma 스크린샷과 비교 → 반복(널리 퍼지는 중).** Anthropic 문서는 "Figma 시안으로 UI를 만들고 브라우저에서 열어 맞는지 확인"을 Claude in Chrome의 대표 기능으로 든다 ([Claude in Chrome](https://code.claude.com/docs/en/chrome)). 블로그에서는 Playwright MCP 반복 루프가 가장 많이 보인다 ([Argos](https://argos-ci.com/blog/playwright-mcp-visual-testing), [Figma MCP + Claude Code + Playwright 경험기](https://javascript.plainenglish.io/experience-story-figma-mcp-claude-code-playwright-68b20bb0f8ce), [round-trip screenshot testing](https://medium.com/@rotbart/giving-claude-code-eyes-round-trip-screenshot-testing-ce52f7dcc563)). 차이가 10% 안팎이 될 때까지 반복한 일본어 글도 있다 ([zenn](https://zenn.dev/rgbkids/articles/e93e6e9ade48f2)).

**C. 픽셀 대신 숫자로 재기(소수지만 꼼꼼한 글들이 권함).** `getBoundingClientRect`, `getComputedStyle`로 간격·크기를 읽어 Figma 값과 대조하고, 픽셀 비교는 보조로 둔다 ([dev.to](https://dev.to/vola-trebla/your-ai-agent-can-read-the-dom-it-cant-see-the-screen-1ic3), [chrometools compareFigmaToElement](https://glama.ai/mcp/servers/docentovich/chrometools-mcp/tools/compareFigmaToElement), [Chrome DevTools MCP](https://developer.chrome.com/blog/chrome-devtools-mcp), [design-fidelity-verify](https://cursor.directory/plugins/figma-design-skills)).

**D. Figma → 스펙(요구사항·인수 조건) 먼저 쓰기(새로 생기는 중, 대부분 직접 구성).** 이를 위한 공식 MCP 도구는 없다. 화면 하나씩 프롬프트로 쓰거나 커뮤니티 서버를 쓴다. 디자인 시스템 맥락이 없으면 결과가 뻔해진다는 경고가 있다. Figma Make에는 "AI feature spec generator"가 있다 ([1% better](https://1percentaibetter.substack.com/p/day-9-of-30-turn-a-figma-screen-into), [Headway](https://headway.io/blog/bridging-design-to-development-using-mcps-to-automate-design-handoffs), [Figma spec generator](https://www.figma.com/solutions/ai-feature-spec-generator/), [Product Compass](https://www.productcompass.pm/p/mcp-case-study-jira-figma)).

**E. 스펙이 Figma 안에 있고 에이전트가 읽고 고친다(최신).** Figma Specs(2026년 10월 15일 공개 베타)는 캔버스 위의 마크다운에 프레임을 넣는다. Codex 같은 에이전트가 MCP로 읽고, 원격 서버와 편집 권한이 있으면 다시 쓴다 ([Figma Specs 소개](https://www.figma.com/blog/introducing-figma-specs/), [Figma Specs](https://www.figma.com/specs/), [도움말](https://help.figma.com/hc/en-us/articles/32132100833559)).

SDD 도구에는 Figma 규칙이 없다. Spec Kit 토론에서 "Figma 링크를 어디에 두냐"는 질문에 "기본으로는 Figma를 모르고, 지시하면 쓴다"는 답이 달렸다. 커뮤니티 확장 spec-kit-figma가 있다 ([Spec Kit #1575](https://github.com/github/spec-kit/discussions/1575)). Microsoft의 Spec Kit 글은 Figma MCP로 시안 변형을 만든다 ([Microsoft](https://developer.microsoft.com/blog/spec-driven-development-spec-kit/)). Kiro는 Figma MCP를 읽을 수 있지만 캔버스에 쓰지는 못한다 ([dev.to](https://dev.to/preshnwoko/how-to-connect-figma-mcp-to-kiro-ide-2fhl)). OpenSpec은 공식 언급을 찾지 못했다.

## 디자인 ↔ 스펙 ↔ 근거를 잇는 방식은 제각각이다

- **링크 위치:** 프롬프트나 티켓에 그냥 붙이기(가장 흔함), 스펙 본문(Spec Kit 사용자는 `/specify` 입력에), 상태·변형별 프레임 링크, Figma 안의 스펙, Jira·Linear 티켓. 표준 frontmatter 키(`figma:`)는 찾지 못했다. 쓰는 팀은 스스로 정한 것이다.
- **가리키는 대상:** 파일 전체, 페이지, node-id 깊은 링크(`?node-id=1-2`, 도구에 줄 때는 `1:2`로 바꾼다), 브랜치 URL(branchKey). Code Connect는 화면이 아니라 컴포넌트를 잇는다.
- **근거:** 짝지은 스크린샷(codeforamerica의 figma-verify 스킬은 `.claude-figma-verify/`에 화면별 Match / Minor / Major 표를 남긴다, [skill](https://skillsmp.com/creators/codeforamerica/sebt-self-service-portal/claude-skills-figma-verify)), 측정값 JSON, Claude in Chrome의 GIF 녹화, CI 시각 기준선(Argos), Figma의 "개발 준비" 표시.

## 사람들이 겪는 문제

- **응답이 너무 크다:** `get_design_context`가 출력 한도를 넘는다. Figma 자신의 예시가 35만 토큰 대 Claude Code 기본 2만 5천이고, Kilo는 65만 대 8만을 봤다. 해법은 `MAX_MCP_OUTPUT_TOKENS`, `get_metadata` 먼저, 작은 선택이다 ([Figma 클라이언트 이슈](https://developers.figma.com/docs/figma-mcp-server/mcp-clients-issues), [Kilo #2378](https://github.com/Kilo-Org/kilocode/issues/2378)).
- **호출 한도와 요금제:** Starter·View·Collab 좌석은 월 20회 안팎이고 넘으면 429가 난다. Pro에서도 분당 한도를 겪었다는 보고가 있다. `get_screenshot` 반복이 흔한 원인이다 ([한도](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/), [포럼](https://forum.figma.com/report-a-problem-6/figma-mcp-rate-limit-exceeded-please-try-again-tomorrow-51927)).
- **정확도:** 화면마다 들쭉날쭉하고 반응형에 약하다. 기준을 주지 않으면 모델이 미세한 차이를 놓친다. 픽셀 비교는 안티에일리어싱·글꼴 때문에 시끄럽다 ([dev.to](https://dev.to/oikon/can-ai-tools-implement-designs-perfectly-h36), [Eleken](https://eleken.co/blog-posts/figma-to-claude-code), [포럼](https://forum.figma.com/report-a-problem-6/figma-mcp-can-t-get-good-results-have-tried-many-things-41861)).
- **로그인이 필요한 앱:** 두 갈래다. 평소 쓰는 Chrome(로그인 공유, 로그인·CAPTCHA에서 멈춤, Playwright `--extension`도 같은 방식, 쿠키 노출 경고)과 격리된 브라우저(Playwright `--storage-state` + `--isolated`, `--user-data-dir`, 프로필은 한 번에 브라우저 하나만) ([Playwright 확장](https://playwright.dev/mcp/configuration/browser-extension), [storage](https://playwright.dev/mcp/tools/storage)).
- **오래된 프레임(추론):** 링크가 파일·페이지·옛 변형을 가리키거나 node-id가 바뀌면 엉뚱한 대상과 비교하고도 통과한다. 브랜치 URL은 branchKey가 필요하다.
- **환경:** Claude in Chrome은 Anthropic 직접 요금제가 필요하고 ZDR에서 꺼지며 긴 세션에서 연결이 끊긴다. 데스크톱 Figma MCP는 앱이 열려 있고 선택이 있어야 한다.

## 앱에 넣을 기능: 어떤 방식도 가정하지 않는 것부터

| 순위 | 기능 | 돕는 흐름 | 가정하지 않는 것 |
|---|---|---|---|
| 1 | 스펙 어디에 있든 figma.com 링크를 찾아 fileKey · node-id · 브랜치를 칩으로 | A, B, D | 키 이름, 링크가 하나라는 것, 모든 링크가 프레임이라는 것(파일·페이지·FigJam·Specs일 수 있음) |
| 2 | 카드에서 "앱과 비교" 세션 열기. 수정 가능한 프롬프트(Figma node + 앱 주소 + 화면 폭), 브라우저 도구는 사용자가 고름 | B, C | 개발 서버 주소, 브라우저 도구, 로그인 방법, Claude만 쓴다는 것 |
| 3 | 스펙 폴더나 사용자가 정한 폴더의 스크린샷 · GIF · JSON · 보고서를 근거로 함께 보여주기(Figma와 앱 이미지 나란히, 시각과 커밋) | B, C | 폴더, 파일 형식, 통과/실패 형식 |
| 4 | 디자인 확인 상태(체크 항목, 보고서, 직접 토글)와 "근거가 마지막 커밋보다 오래됨 / Figma가 그 뒤에 바뀜" 알림 | B, E | 사용자가 고르지 않은 상태를 만들어내는 것(추론한 상태는 참고용) |
| 5 | 세션별 Figma 호출 수, `get_screenshot` 반복 경고, "메타데이터 먼저" 프롬프트 조각, `MAX_MCP_OUTPUT_TOKENS` 힌트 | A | 요금제 |
| 6 | 디자인에서 요구사항 초안 쓰기(사용자의 스펙 템플릿에 맞춰) | D | 정해진 섹션 구성 |
| 7 | `figma.com/spec/...` 링크를 디자인이 아니라 스펙 원본으로 인식하고, 다시 쓰기 지시와 함께 열기 | E | 스펙이 레포 안에 있다는 것 |

이미 앱에 있는 것과의 관계: Figma 링크를 터미널에 붙이면 뜨는 칩(앱과 비교, 코멘트 → TODO, 구현, 에셋)과 프리뷰의 디자이너 보기가 A·B의 일부를 맡고 있다. 1·2번은 이것을 스펙 보드 카드로 넓히는 일이다.
