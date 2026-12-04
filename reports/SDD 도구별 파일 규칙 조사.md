# SDD 도구는 저마다 폴더 규칙이 다르다, 그래서 스펙 보드는 도구의 배치를 그대로 읽는다

스펙 주도 개발(SDD) 도구는 스펙을 파일로 남기지만 **폴더 구조, 작업 체크 문법, 상태 표기가 도구마다 다르다.** 우리 형식(상태 폴더 `specs/to-do · in-progress · done`, frontmatter `id:` + `status:`)만 읽으면 다른 도구를 쓰는 팀의 스펙은 보드에 나오지 않는다. 그래서 스펙 보드는 아래 도구들의 배치를 설정 없이 읽고, 어떤 도구도 아닌 팀을 위해 "`tasks.md` 옆에 spec · requirements · proposal · plan · design이 있는 폴더"도 스펙 하나로 본다(`src/widgets/knowledge-graph/model/specs.ts`의 `sddUnit`, 숨김 폴더는 `electron/graph/sdd.ts`). 2026년 12월에 공식 저장소와 문서로 확인했고, 확인하지 못한 것은 "(미확인)"으로 적었다.

## 도구별 규칙

| 도구 | 작업 단위 | 파일 | 작업 체크 | 상태 · 보관 |
|---|---|---|---|---|
| GitHub Spec Kit | `specs/NNN-slug/`(3자리 이상) 또는 `specs/YYYYMMDD-HHMMSS-slug/`. `.specify/`에 constitution, 템플릿, `feature.json` | spec.md, plan.md, tasks.md, research.md, data-model.md, quickstart.md, contracts/, checklists/ | `- [ ] T001 [P] [US1] …`, `## Phase N` 아래. 완료는 `[X]`(대문자) | `**Status**: Draft` 머리말. 작업이 끝나도 그대로 남는다. 보관 폴더 없음 |
| Kiro · cc-sdd | `.kiro/specs/<feature>/`, steering은 `.kiro/steering/` | requirements.md(버그면 bugfix.md), design.md, tasks.md. cc-sdd는 brief.md, spec.json(미확인) | `- [ ] 1. 제목`, 하위 `- [ ] 1.1`, `_Requirements: 1.1_`, 선택 작업 `- [ ]*` | 체크박스뿐. cc-sdd는 `--kiro-dir`로 폴더 이름을 바꿀 수 있다 |
| OpenSpec | `openspec/changes/<change>/`, 살아 있는 스펙은 `openspec/specs/<capability>/spec.md` | proposal.md, design.md, tasks.md, `specs/<cap>/spec.md`(델타) | `## 1. 그룹` 아래 `- [ ] 1.1` | 완료 시 `openspec/changes/archive/YYYY-MM-DD-<change>/`로 옮긴다 |
| spec-workflow-mcp | `.spec-workflow/specs/<feature>/` | requirements.md, design.md, tasks.md, approvals/, templates/ | `- [ ] 1. 제목` + `_Requirements:_`, `_Leverage:_`, `_Prompt:_`, 진행 중 `[-]`(미확인) | `.spec-workflow/archive/specs/` |
| claude-code-spec-workflow(구버전) | `.claude/specs/<feature>/`, `.claude/bugs/<bug>/` | requirements.md, design.md, tasks.md | 위와 같음 | — |
| Agent OS | v1 `.agent-os/specs/YYYY-MM-DD-name/`, v3 `agent-os/specs/YYYY-MM-DD-HHMM-slug/` | v1 spec.md, spec-lite.md, tasks.md, sub-specs/ · v3 plan.md, shape.md, standards.md | `- [ ] 1. 큰 작업`, `  - [ ] 1.1` | — |
| BMAD Method | v4 `docs/stories/{epic}.{story}.story.md` · v6 `_bmad-output/implementation-artifacts/` · v7 `_bmad-output/<initiative>/…/story-<slug>.md` + `-plan.md` | prd.md, architecture.md, 스토리 파일 | 스토리 안 체크리스트 | v4 `## Status` 섹션, v7 plan frontmatter `status:`(planned … done) |
| Tessl | 아무 곳의 `*.spec.md`, frontmatter `targets:` | 스펙 파일 하나 | 없음 | 없음(작업 추적용이 아님) |
| Cursor | 기본은 `~/.cursor/plans/`, 저장하면 `.cursor/plans/*.plan.md` | frontmatter `todos:` + 본문 | frontmatter todos(미확인) | — |
| Traycer | `~/.traycer/…`(레포 밖) | — | — | 레포에서 읽을 것이 없다 |
| ADR · RFC | `doc(s)/adr/NNNN-*.md`, `docs/decisions/`, `rfcs/` | 결정 하나에 파일 하나 | 없음 | `## Status` 또는 frontmatter `status:`(Proposed / Accepted / Superseded) |

출처: [Spec Kit create-new-feature.sh](https://raw.githubusercontent.com/github/spec-kit/main/scripts/bash/create-new-feature.sh) · [Spec Kit tasks 템플릿](https://raw.githubusercontent.com/github/spec-kit/main/templates/tasks-template.md) · [Kiro specs](https://kiro.dev/docs/specs/) · [cc-sdd](https://github.com/gotalab/cc-sdd) · [OpenSpec](https://github.com/Fission-AI/OpenSpec) · [OpenSpec concepts](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md) · [spec-workflow-mcp](https://github.com/Pimzino/spec-workflow-mcp) · [claude-code-spec-workflow](https://github.com/Pimzino/claude-code-spec-workflow) · [Agent OS 파일 구조](https://buildermethods.com/agent-os/file-structure) · [BMAD ticket tree](https://docs.bmad-method.org/reference/ticket-tree/) · [BMAD v4 core-config](https://raw.githubusercontent.com/bmad-code-org/BMAD-METHOD/v4.44.3/bmad-core/core-config.yaml) · [Tessl spec format](https://tessl.io/registry/tessl-labs/spec-driven-development/files/docs/spec-format.md) · [Traycer artifacts](https://docs.traycer.ai/panels/artifacts) · [Cursor plans 포럼](https://forum.cursor.com/t/plan-files-location/156476) · [MADR](https://adr.github.io/madr/)

## 보드가 이 규칙을 읽는 방식

- **카드 하나 = 작업 단위 하나.** 폴더(또는 BMAD 스토리·Cursor 플랜 파일 하나) 안의 파일은 모두 그 카드의 문서다. 카드에 도구 이름이 붙는다.
- **칸 결정 순서:** 보관 폴더 → 완료, 상태 폴더 안 → 그 칸, 진행·완료를 말하는 status(frontmatter, `**Status**:`, `## Status`) → 그 칸, 아니면 체크박스(없음 → 할 일, 일부 → 진행 중, 전부 → 완료). Spec Kit의 `Status: Draft`는 작업 뒤에도 남기 때문에 초안 계열 status보다 체크를 먼저 본다.
- **본문 status는 SDD 단위에서만 읽는다.** 템플릿 줄이 남아 있는 상태 폴더 스펙에 "폴더·status 불일치" 경고가 새로 뜨지 않게 하기 위해서다.
- **판정 순서를 지킨다.** `.kiro/specs/001-auth`처럼 도구 폴더 안의 번호 폴더가 Spec Kit으로 잘못 읽히지 않도록 Spec Kit 규칙을 마지막에 본다. Agent OS의 날짜 폴더도 Spec Kit 번호 규칙보다 먼저 본다.
- **숨김 폴더는 스펙 부분만 색인한다.** `.kiro`, `.specify`(memory, bugs, assessments), `.spec-workflow`, `.agent-os`, `.claude`(specs, bugs, steering), `.cursor`(plans). `.claude/commands`, 템플릿, 스크립트, 도구 설정 폴더는 뺀다. 기능 이름이 `settings`여도 도구 폴더 바로 아래가 아니면 스펙으로 읽는다.
- **도구 없이 쓰는 폴더 규칙에는 예외가 있다.** 소스 루트, 상태 폴더, 이미 `id:` + `status:` 스펙이 있는 폴더는 이 규칙에서 빼서 기존 카드를 삼키지 않게 한다.

## 함께 고려할 점

- 같은 `.kiro/specs`를 Kiro와 cc-sdd가 함께 쓰고, cc-sdd는 폴더 이름을 바꿀 수 있다. 바뀐 이름은 "도구 없이" 규칙(tasks.md + 스펙 파일)이 받는다.
- Spec Kit의 `specs/`와 Tessl의 `specs/*.spec.md`는 같은 폴더 이름을 쓴다. 번호 폴더냐 파일 접미사냐로 구분한다. Tessl은 작업 추적용이 아니라 카드로 만들지 않는다.
- Traycer와 기본 위치의 Cursor 플랜은 홈 폴더에 있어서 레포 기준으로는 읽을 수 없다.
