# 왜 Obsidian / Notion (및 대안 도구)을 고르고, 버리는가 — 2024–2026

출처 유형 표기: [blog] 개인 블로그, [forum] 커뮤니티 포럼, [press] 기술 언론, [vendor] 벤더 자료, [agg] 애그리게이터/SEO 요약. 대부분 개인 일화이며 체계적 설문은 찾지 못함(아래 Gaps 참고). 조사일 2026-11-27.

## 1. 사람들은 왜 Obsidian을 쓰고, 무엇에 불만인가

### Takeaway
선택 이유는 "로컬 Markdown 파일 = 내 데이터, 앱이 망해도 남음", 속도/집중, CSS·플러그인 커스터마이즈, 구독료 없음. 불만은 편집기의 "finicky"함(읽기/편집 모드 전환), 공유/협업 부재, 이미지·미디어 처리, 동기화 유료, 그리고 플러그인을 찾아 헤매는 "fiddling" 피로.

### Cited Findings
- 엔지니어 Hamy(2025-09): 원한 건 "just docs, folders, and some lightweight views"; Obsidian은 "just a wrapper on Markdown files"라서 앱이 버려져도 노트 접근 가능; CSS/JS 플러그인/IDE 테마 이식이 "useful, freeing, and not too intimidating" — [blog, Hamy 2025-09](https://hamy.xyz/blog/2025-09_notion-to-obsidian-for-notes)
- Dave Rupert(2025-05)가 쓰는 Obsidian 기능: Dataview(진행 중 프로젝트 할 일 모으기), Projects 플러그인(블로그 칸반), Longform(소설 원고 컴파일), Write Good, Minimal 테마 등 — [blog, Dave Rupert 2025-05](https://daverupert.com/2025/05/notion-to-obsidian/)
- 같은 글의 불만: 가장 큰 불만은 "the finickiness of the editor", 읽기/편집 모드 전환이 "erratic and jumpy"; 사이드 패널 플러그인 UI가 제각각이라 "a zoo"; Projects 칸반은 Notion 테이블/칸반 쿼리·필터 수준에 못 미침 — [blog, Dave Rupert 2025-05](https://daverupert.com/2025/05/notion-to-obsidian/)
- Hamy가 6주 만에 Notion으로 복귀(2025-11) 이유: "Obsidian has no built-in collaboration features"(특정인과 노트 공유 불가); 이미지/파일 임베드가 불편; 플러그인 사냥 — "Ugh here's another thing that doesn't quite work like I want it to"; 4대 기기 간 접기 상태·일부 설정 미동기화; 리스트 안 코드 블록 들여쓰기 "atrocious"; 링크 복사/생성에 플러그인 필요; 브라우저 탭 vs 네이티브 앱 창 전환 비용 — [blog, Hamy 2025-11](https://hamy.xyz/blog/2025-11_moving-back-to-notion)
- MacPowerUsers 스레드 "I think I've grown tired of Obsidian"(2024-08, 2024 출처): AppleGuy "no longer 'sparks joy' for me", 탐색 개선하려다 Dataview 같은 플러그인 설정에 끌려감, "you're working inside a text file at all times"; Hickz "After wasting a bunch of time with all the shiny tools" — 일보다 튜닝에 시간; alvinc 이미지 표시가 "the experience is painful" — [forum, MPU 2024-08](https://talk.macpowerusers.com/t/i-think-ive-grown-tired-of-obsidian/38162)
- 다른 이탈 사유 요약(블로그 집계): 무료 크로스기기 동기화 부재(유료 Sync 또는 우회 필요, 특히 Android), blank-canvas로 인한 학습곡선, Markdown 기반 템플릿이 초보자에게 불친절 — [agg/blog 검색 요약, dev.to airabbit](https://dev.to/airabbit/goodbye-obsidian-4c56) (요약 수준 확인, 원문 미검증)
- Obsidian 코어 에디터는 2025-02-20부터 상업적 사용도 무료, Sync/Publish만 유료 — [agg, besthub.dev](https://www.besthub.dev/articles/why-i-chose-obsidian-for-long-term-note-taking-local-first-bidirectional-links-and-the-new-v1-13-0-8e8286075f80) (2차 출처; 공식 블로그로 재확인 권장)
- Bases: Obsidian 1.9 코어 플러그인, 데스크톱 early access 2025-05-21; 2025-08 정식 출시 보도 — [press, AlternativeTo 2025-08](https://alternativeto.net/news/2025/8/obsidian-launches-new-bases-plugin-for-database-workflows-and-property-format-changes)
- Bases vs Dataview 반응 엇갈림: "can replace all their needs for dataview" vs 오래된 Dataview 사용자 "Obsidian Bases do not replace Dataview… complementary"; Bases는 노트(파일) 단위만, 리스트 항목 단위 불가, inline `key::value`는 frontmatter로 옮겨야 하고 DataviewJS 미지원 — [forum, Dataview vs. Bases](https://forum.obsidian.md/t/dataview-vs-bases/113073)
- Obsidian 원래 Show HN(2020, 오래된 출처)에서 메이커가 밝힌 가치: "Local-first, Markdown plain text based", 링크 일급 시민, 확장성 — [agg mirror of HN](https://anilkeshwani.github.io/garden/Clippings/Show-HN-Obsidian-–-A-knowledge-base-that-works-on-local-Markdown-files-(obsidian.md))

### Inferences
- Obsidian의 핵심 매력은 기능보다 "소유권 + 파일 투명성"이고, 핵심 불만은 대부분 "기본값으로 안 되는 것"(공유, 미디어, 테이블/DB, 동기화)을 플러그인으로 메우는 비용에 몰려 있음. Bases는 "Notion식 DB 뷰" 격차를 코어에서 메우려는 시도로 읽힘.
- 편집 UX(Live Preview vs Reading 모드 전환, 리스트 안 코드 들여쓰기, 이미지)는 블록 에디터(Notion/Craft) 대비 반복적으로 지적되는 약점.

### Gaps
- Obsidian 공식 커뮤니티 설문(사용 기능 비율) 공개 데이터 미발견.
- Canvas의 실제 사용 빈도에 대한 근거 미발견.
- r/ObsidianMD 스레드 직접 인용은 검색에서 잡히지 않음.

## 2. 사람들은 왜 Notion을 쓰고, 무엇에 불만인가

### Takeaway
Notion은 "바로 쓸 수 있는 좋은 기본값"(편집기, 미디어, 공유/웹 퍼블리시, 동기화, DB/칸반)으로 선택됨. 불만은 느림(열기/검색), 범위 확장(AI 등)과 가격 인상, 클라우드 종속과 데이터 리스크, 오프라인(2025-08에야 도입, 제한적), Markdown 내보내기 시 DB/링크 손실.

### Cited Findings
- Notion 장점(복귀자 시선): "Notion comes ready to go for most things out-of-the-box"; 미디어는 "With Notion, I just don't have to think about it"; 이메일 공유/공개 페이지, 스크린샷 붙여넣기·PDF/비디오 업로드, `*`·`[]`·`>` 마크다운 단축, 토글, 리스트 안 코드블록, 브라우저 탭 사용 — [blog, Hamy 2025-11](https://hamy.xyz/blog/2025-11_moving-back-to-notion)
- Notion 불만(이탈자 시선): Notion은 "does a ton of other ones, perhaps too many"; "Notes opened slowly"; "Search was hit or miss"; 폴더 대신 DB로 정리하다 "often lost docs"; Notion이 "wipe all the data"하거나 "go out of business"할 위험 — [blog, Hamy 2025-09](https://hamy.xyz/blog/2025-09_notion-to-obsidian-for-notes)
- Dave Rupert의 이탈 트리거: 가격 "$8/mo to $12/mo"(50% 인상), AI 기능이 "almost the antithesis of what I want in Notion" — 생각 도구를 원하지 남이 생각해주는 도구는 원치 않음; "a 'we're growing in two different directions' sort of divorce". 단 Notion 블록 에디터·DB·웹 같은 느낌은 그리워함 — [blog, Dave Rupert 2025-05](https://daverupert.com/2025/05/notion-to-obsidian/)
- 오프라인 모드: 2025-08-20 발표, "one of the most requested features"; 페이지를 다운로드해 오프라인 열람/편집, 재연결 시 동기화; 임베드·폼·버튼 블록은 오프라인 불가; Plus/Business/Enterprise만 최근/즐겨찾기 자동 다운로드; 지연 이유는 클라우드 우선 아키텍처와 다중 편집 충돌 해결(Ivan Zhao X 스레드) — [press, TechCrunch 2025-08-20](https://techcrunch.com/2025/08/20/finally-notion-now-works-without-an-internet-connection/)
- 오프라인이 "자동이 아니다", "seamless feature라기보다 workaround" 평가 — [press, Android Authority 2025](https://www.androidauthority.com/notion-offline-mode-vs-obsidian-3590238); [press, 9to5Mac 2025-08-20](https://9to5mac.com/2025/08/20/notion-offline-mode/) (검색 스니펫 기반). DB는 첫 뷰의 첫 50행만 오프라인 저장된다는 주장 — [agg, venture-lab.org](https://venture-lab.org/?p=10009108) (저품질 출처, 미검증)
- Markdown 내보내기 손실: DB는 CSV로 평탄화되어 뷰/필터/relation/rollup 소실; 내부 링크가 notion.so UUID URL로 남아 깨짐(한 사용자 214개 중 31개만 수동 복구); 파일명에 32자 UUID 접미사 — [blog, unmarkdown](https://unmarkdown.com/blog/notion-export-broken); [blog, dev.to jtorchia](https://dev.to/jtorchia/plain-text-won-i-migrated-my-notes-from-notion-to-markdown-and-lost-more-than-i-expected-46bl); [forum, Obsidian 포럼 DB 데이터 누락](https://forum.obsidian.md/t/missing-notion-database-data-when-exporting-to-markdown-csv-or-html/37931)
- Obsidian 공식 가이드: 링크를 맞추려면 Notion 전체를 한 번에 가져오라고 권장 — [vendor, Obsidian Help](https://obsidian.md/help/Import+notes/Import+from+Notion)

### Inferences
- Notion→Obsidian 이주의 가장 큰 실무 장벽은 "DB와 내부 링크"이며, 이는 Notion의 가치(DB/관계)가 정확히 Markdown으로 표현 안 되는 부분이라는 뜻.
- Notion 이탈 트리거는 기능 부족보다 "느림 + 가격/AI 방향성 + 데이터 소유 불안"의 조합.

### Gaps
- r/Notion의 속도 불만 직접 인용은 검색에서 잡히지 않음.
- 오프라인 모드 무료 플랜 범위는 공식 문서로 확인 못함.

## 3. 전환 스토리 (Notion↔Obsidian, 그리고 Logseq/Tana/Heptabase/Capacities/Anytype/Craft 등)

### Takeaway
전환은 대개 "트리거 이벤트"(가격 인상, AI 방향, 느림, 데이터 분실 공포 / 반대로 협업·공유 필요, 튜닝 피로)로 시작됨. Obsidian→Notion 복귀는 협업·미디어·기본값 때문, Obsidian→Capacities/Tana/Craft는 "구조화된 객체·빠른 입력·예쁜 기본값" 때문. Logseq는 DB 버전 장기 지연으로 신뢰 하락.

### Cited Findings
- Notion→Obsidian: 가격·AI 트리거 [Dave Rupert 2025-05](https://daverupert.com/2025/05/notion-to-obsidian/); 느림·검색·데이터 리스크 [Hamy 2025-09](https://hamy.xyz/blog/2025-09_notion-to-obsidian-for-notes)
- Obsidian→Notion(같은 사람, 6주 후): "I tried switching to Obsidian as my daily driver… for 6 weeks but I've now decided to move back to Notion" — 협업/미디어/튜닝 — [blog, Hamy 2025-11](https://hamy.xyz/blog/2025-11_moving-back-to-notion)
- Obsidian→Notion(통합 워크스페이스): Obsidian은 링크엔 강했지만 "lacked the robust database and collaboration features" — [blog, dev.to airabbit](https://dev.to/airabbit/transitioning-from-obsidian-to-notion-my-journey-to-a-unified-workspace-11mg) (검색 요약 기반)
- Obsidian→Tana: "dead opens"를 3주간 34회 기록, 액션 아이템 기록에 Obsidian 약 47초 vs Tana 11초(개인 비공식 측정) — [blog, dev.to riversea](https://dev.to/riversea/i-tracked-34-dead-opens-in-obsidian-over-3-weeks-thats-why-i-switched-to-tana-49nn)
- Tana 트레이드오프: 네이티브 모바일 부족·셋업 곡선 가파름 vs 아웃라이닝·자동화 강함; Capacities는 네이티브 모바일 있음, 그러나 Reddit 사용자: 열 수 있는 pane 수 제한 vs Obsidian은 무제한 — [agg, buyersprint 2026](https://buyersprint.com/?p=5056); [forum, r/capacitiesapp 2024-09](https://redlib.shreven.org/r/capacitiesapp/comments/1fn1rwm/im_exploring_switching_to_capaciies_from_obsidian)
- "visual thinkers go Heptabase, structured-data workers go Capacities" (일반화, 연구 아님) — [agg, buyersprint 2026](https://buyersprint.com/?p=5056)
- Capacities 자사 비교 페이지도 Obsidian을 "powerful, local-first… beloved for its plugin ecosystem and plain Markdown files"로 인정 — [vendor, Capacities](https://capacities.io/compare/capacities-vs-obsidian)
- MPU 스레드(2024-08)의 이동처: AppleGuy→Craft(보기 좋고 쉬움, Markdown/읽기 모드 전환 없음), timlockridge→Capacities(회의·클리핑, iOS 앱·오프라인; 복잡한 연구는 Obsidian 유지), alvinc→Apple Notes, NiKoBeaR→UpNote(플러그인 사냥 탈출), SpivR→DEVONthink — [forum, MPU 2024-08](https://talk.macpowerusers.com/t/i-think-ive-grown-tired-of-obsidian/38162)
- Logseq: DB 버전 안정화 일정 미정, 팀이 신규 사용자에게 DB 버전 채택을 권하지 않음; 2026-05 업데이트에서 두 버전으로 분리, 원래 Markdown 버전은 유지보수 모드(신기능 없음), DB 버전은 베타 — [forum, Logseq DB 일정](https://discuss.logseq.com/t/logseq-db-version-release-schedule/29668); [forum, Logseq 2026-05-16](https://discuss.logseq.com/t/whats-new-with-logseq-db-may-16th-2026/35020); [agg, usecarly](https://www.usecarly.com/blog/logseq-alternatives/). 사용자: DB 버전이 1–2년 내 안정 안 되면 Obsidian 고려, "too unreliable" — [forum, The endless wait for Logseq DB](https://discuss.logseq.com/t/the-endless-wait-for-logseq-db/33283)
- Anytype: 로컬 퍼스트·E2E 암호화·오픈소스로 프라이버시 사용자에게 추천; AFFiNE: 문서+화이트보드+DB 통합 — [agg, usecarly 2026](https://www.usecarly.com/blog/logseq-alternatives/)
- HN 2026 Show HN "OpenKnowledge": "Notion-like experience for writing and sharing markdown files across our team" — 팀 공유 가능한 Markdown 수요 신호 — [HN mirror](https://hn.svelte.dev/item/48675435) (포인트 수는 출처 간 상충: 288 vs 250)

### Inferences
- "Notion의 기본값 + Obsidian의 파일 소유권"을 동시에 원하는 수요가 반복적으로 드러남(OpenKnowledge, Files.md 등 Show HN 다수).
- 같은 사람이 양방향으로 오가는 사례(Hamy)는 결정 요인이 "개인 사고용 vs 공유/미디어용"이라는 용도 차이임을 보여줌.

### Gaps
- Heptabase, Reflect, Bear, Anytype, AFFiNE로의 개별 전환기 1차 출처는 충분히 확보하지 못함.
- 전환 규모(이탈률) 정량 데이터 없음.

## 4. 그래프 뷰의 실제: 쓰는가? 백링크 vs 그래프

### Takeaway
포럼 다수 의견: 글로벌 그래프는 "보기 좋은 장식"이며 볼트가 커지면 쓸모없어짐; 실제 가치는 로컬 그래프와 백링크 패널, 그리고 고아 노트 찾기 같은 좁은 용도. 옹호자는 필터/색상 그룹을 쓰면 유용하다고 주장.

### Cited Findings
- 포럼 스레드 "What's the point of the graph view?"(2023-11~2024-07, 다소 오래됨): "nothing than a bunch of dots"(ObsidianOverlord9000); "never found it helpful so i have it switched off"(CarolineMathieson); "I'm absolutely non-visual and have also disabled the graph view"(AlanG); "never seen the point of graph view other than 'hey look at this!'"(writtenfool); 글로벌 그래프는 로드마다 노드 위치 변경·겹침으로 신뢰 불가(zhMGjFoyz) — [forum](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- 같은 스레드 로컬 그래프 옹호: "much more intuitive to use"(Edmund), "really helpful when I need it to be"(bobdoto), "the most important pillar of my vault"(jhidalgochacon); 글로벌 그래프 용도: 진행 상황 조망("I use it to see where I am"), 태그 없는 노트가 바깥 고리로 보임 — [forum](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- 백링크 실사용: writtenfool은 각 페이지 하단 "backlinks section (Linked mentions)"에 의존 — [forum](https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316)
- 반론 글 "You All Say the Graph Is Useless, Let Me Show You How to Use It": 검색 문법으로 태그/폴더 제외 필터링하면 패턴이 보인다 — [forum](https://forum.obsidian.md/t/you-all-say-the-graph-is-useless-let-me-show-you-how-to-use-it/116738)
- Eleanor Konik: "It's Not Just a Pretty Gimmick" — 그래프가 의외로 유용, 일부는 탐색에 사용(본인은 아님) — [blog](https://www.eleanorkonik.com/its-not-just-a-pretty-gimmick-in-defense-of-obsidians-graph-view)
- 대형 볼트(약 13만 노트)에서 그래프 뷰 작동 안 함 — [forum](https://forum.obsidian.md/t/obsidian-graph-view-doesnt-work-for-a-large-vault/106287)
- 보완 플러그인: ExcaliBrain, Extended Graph, 색상 그룹, 필터 저장 — [forum 검색 요약](https://forum.obsidian.md/t/you-all-say-the-graph-is-useless-let-me-show-you-how-to-use-it/116738)

### Inferences
- 그래프는 "획득(마케팅/첫인상)" 기능, 백링크·로컬 그래프는 "유지(일상)" 기능. 제품 설계 시 글로벌 그래프는 필터·안정적 레이아웃·대형 그래프 성능 없이는 일상 가치가 낮음.

### Gaps
- 그래프/백링크 사용 비율에 대한 정량 데이터 없음.

## 5. 일상 핵심 기능(daily drivers)

### Takeaway
정량 설문은 없지만, 일화에서 반복되는 것은 Obsidian: 퀵 스위처(Cmd-O)·명령 팔레트·데일리 노트·백링크·Dataview/Bases 쿼리 뷰·템플릿; Notion: 마크다운 단축/슬래시 명령, 토글, 미디어 붙여넣기, DB(칸반/테이블), 공유 링크. 빠른 캡처는 Apple Notes로 분리하는 패턴이 흔함.

### Cited Findings
- 장기 사용자: 주로 명령 팔레트와 Cmd-O(퀵 스위처)로 문서 전환, Daily Notes 코어 플러그인 의존 — [forum, My essential Obsidian plugins](https://forum.obsidian.md/t/my-essential-and-useful-obsidian-plugins/64190/1) (2023, 오래된 출처)
- Dave Rupert: Dataview로 할 일 집계, 칸반, 원고 컴파일 — [blog 2025-05](https://daverupert.com/2025/05/notion-to-obsidian/)
- Notion 일상: `*`/`[]`/`>` 단축, 스크린샷 붙여넣기, 토글, 공유 — [blog, Hamy 2025-11](https://hamy.xyz/blog/2025-11_moving-back-to-notion)
- Apple Notes는 빠르고 휘발성인 메모·가족 공유 노트, 중요한 것은 Obsidian으로 옮긴다는 HN 댓글; Apple Notes는 "vendor locked", 독점 DB·제한적 내보내기 우려 — [HN mirror, Ask HN: What is your default notes app?](https://hn.nuxt.dev/item/42729977); [gist](https://gist.github.com/stepancheg/33fba2a9d040e54f34b7bb386e87c11a)
- 커뮤니티 플러그인 다운로드 순위(사용 지표는 아님) — [vendor, community.obsidian.md most-used](https://community.obsidian.md/plugins/most-used)

### Inferences
- "탐색(퀵 스위처) + 맥락(백링크) + 시간축(데일리 노트) + 구조 뷰(DB/쿼리)"가 일상 루프의 4요소로 보임. 슬래시 명령·블록 드래그는 Notion 계열 사용자 기대치.

### Gaps
- 기능별 사용률 설문 미발견. 검색 요약에 "Backlinks 코어 플러그인이 기본 비활성"이라는 주장이 있었으나 본인 지식상 기본 활성으로 알고 있어 상충 — 미검증, 인용하지 않음.

## 6. 개발자/엔지니어 사용자: 스펙·ADR·문서를 git에

### Takeaway
엔지니어링 문서(ADR, 스펙)는 "코드 옆 repo의 Markdown"(docs-as-code)이 지배적 권장. 개인 노트는 Markdown 파일·Vim/IDE 테마·CSS 커스터마이즈 때문에 Obsidian 선호가 많지만, 팀 공유가 필요하면 Notion/Confluence 쪽으로 감.

### Cited Findings
- Martin Fowler: "keep decision records in the source repository… A common choice… is doc/adr" — [blog, martinfowler.com](https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html)
- 결정이 대체되면 git 히스토리가 무엇이 언제 바뀌었는지 보여줌(위키 편집 이력 대비); 커밋 트레일러에 `Refs docs/decisions/005-...md`로 git blame에서 근거 추적 — [blog, dev.to](https://dev.to/jonoherrington/how-to-write-architecture-decision-records-that-actually-get-used-4i2)
- Log4brains: repo 안 Markdown ADR을 정적 사이트로 퍼블리시, "next to the source code… to keep them in sync" — [GitHub README](https://github.com/thomvaill/log4brains/); MADR 템플릿 — [GitHub adr/madr](https://github.com/adr/madr)
- 위키 옵션의 단점: "external dependency, harder to version control with code" — [blog, ADR 001 inkwell-cli](https://chekos.github.io/inkwell-cli/building-in-public/adr/001-developer-knowledge-system/)
- Xebia: 팀 문서·결정을 git+Markdown에 저장하라 — [blog, Xebia](https://xebia.com/blog/use-git-and-markdown-to-store-your-teams-documentation-and-decisions/)
- 엔지니어의 Notion→Obsidian: Markdown 파일, IDE 테마 이식, Vim 편집감("Spoiler: It's Vim") — [blog, Hamy 2025-09](https://hamy.xyz/blog/2025-09_notion-to-obsidian-for-notes); [blog, levelup.gitconnected](https://levelup.gitconnected.com/the-one-reason-i-moved-from-notion-to-obsidian-as-an-engineer-68c4d78f412c) (유료 벽, 제목/스니펫만)
- HN 사용자: 홈 VPN+NAS로 Obsidian 동기화 — [HN mirror](https://hn.nuxt.dev/item/42729977)

### Inferences
- 개발자에게 Obsidian의 매력은 "볼트 = git으로 관리 가능한 폴더"라는 점과 연결됨. 반면 비개발자 편집 용이성은 위키/Notion의 장점(이 장점을 다룬 출처는 검색에서 거의 없음).

### Gaps
- "Obsidian 볼트를 코드 repo 안에 두고 ADR 작성" 같은 구체 워크플로 1차 사례는 충분히 수집 못함.
- Notion/Confluence를 엔지니어링 문서에 선호하는 측의 근거 출처 부족.
