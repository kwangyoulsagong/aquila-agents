import { describe, expect, it } from 'vitest';
import type { GraphNode } from '@/shared/api';
import {
  buildSpecs,
  columnCards,
  moveTarget,
  openQuestions,
  openTasks,
  sddUnit,
  statusFolder,
  testRuns,
} from './specs';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 100 * DAY;

const note = (rel: string, extra: Partial<GraphNode> = {}): GraphNode => ({
  id: `note:s:${rel}`,
  kind: 'note',
  label: rel.replace(/^.*\//, '').replace(/\.md$/, ''),
  sourceId: 's',
  path: `/repo/${rel}`,
  mtime: NOW - DAY,
  ...extra,
});
const session = (id: string, mtime = NOW - DAY): GraphNode => ({
  id: `session:claude:${id}`,
  kind: 'session',
  label: id,
  mtime,
});
const file = (label: string): GraphNode => ({ id: `file:${label}`, kind: 'file', label });
const changed = (s: string, t: string) => ({ source: s, target: t, reasons: [{ via: 'changed' }] });
const sent = (n: string, s: string) => ({ source: n, target: s, reasons: [{ via: 'session' }] });

describe('statusFolder', () => {
  it('finds the deepest status folder and keeps what is below it', () => {
    expect(statusFolder('specs/in-progress/FE-1.md')).toEqual({
      column: 'doing',
      parent: 'specs',
      name: 'in-progress',
      rest: '',
    });
    expect(statusFolder('a/to-do/2026/x.md')).toEqual({
      column: 'todo',
      parent: 'a',
      name: 'to-do',
      rest: '2026',
    });
    expect(statusFolder('notes/x.md')).toBeNull();
  });
});

describe('buildSpecs', () => {
  it('folders and id+status make specs; same-ID notes bundle into the card; plain notes stay out', () => {
    const spec = note('specs/in-progress/FE-REQ-030 Login.md', { refIds: ['FE-REQ-030'] });
    const report = note('reports/FE-REQ-030-report.md', { refIds: ['FE-REQ-030'] });
    const byStatus = note('specs/login/FE-REQ-031.md', { fmId: 'FE-REQ-031', status: 'todo' });
    const meeting = note('meetings/sync.md', { status: 'done' });
    const readme = note('specs/done/README.md');
    const d = buildSpecs([spec, report, byStatus, meeting, readme], [], { now: NOW });
    expect(d.specs.map((s) => [s.specId, s.column, s.via])).toEqual(
      expect.arrayContaining([
        ['FE-REQ-030', 'doing', 'folder'],
        ['FE-REQ-031', 'todo', 'status'],
      ]),
    );
    expect(d.specs).toHaveLength(2);
    const login = d.specs.find((s) => s.specId === 'FE-REQ-030')!;
    expect(login.docs.map((n) => n.id)).toEqual([report.id]);
    expect(login.hasReport).toBe(true);
  });

  it('a Figma link in the spec, else in one of its documents, goes on the card', () => {
    const own = note('specs/todo/FE-1.md', {
      refIds: ['FE-1'],
      figma: 'https://www.figma.com/design/A1b2C3/x',
    });
    const viaDoc = note('specs/todo/FE-2.md', { refIds: ['FE-2'] });
    const doc = note('reports/FE-2-design.md', {
      refIds: ['FE-2'],
      figma: 'https://www.figma.com/board/Q1w2E3/y',
    });
    const none = note('specs/todo/FE-3.md', { refIds: ['FE-3'] });
    const d = buildSpecs([own, viaDoc, doc, none], [], { now: NOW });
    const by = (id: string) => d.specs.find((s) => s.specId === id)?.figma;
    expect([by('FE-1'), by('FE-2'), by('FE-3')]).toEqual([own.figma, doc.figma, undefined]);
  });

  it('links sessions (edited vs mentioned) and the files the editors changed', () => {
    const spec = note('specs/in-progress/FE-1.md', { refIds: ['FE-1'], tasks: { done: 1, total: 3 } });
    const a = session('a', NOW - 2 * DAY);
    const b = session('b', NOW - 3 * DAY);
    const d = buildSpecs(
      [spec, a, b, file('src/x.ts'), file('src/y.ts')],
      [
        changed(a.id, spec.id),
        changed(a.id, 'file:src/x.ts'),
        sent(spec.id, b.id),
        changed(b.id, 'file:src/y.ts'),
      ],
      { now: NOW },
    );
    const s = d.specs[0]!;
    expect(s.sessions.map((x) => [x.label, x.edited, x.files])).toEqual([
      ['a', true, 1],
      ['b', false, 1],
    ]);
    expect(s.files).toEqual(['src/x.ts']);
    expect(s.tasks).toEqual({ done: 1, total: 3 });
    expect(s.flags).toEqual([]);
  });

  it('flags contradictions, most urgent first in attention', () => {
    const doneOpen = note('specs/done/FE-2.md', { refIds: ['FE-2'], tasks: { done: 1, total: 3 } });
    const passed = note('specs/in-progress/FE-3.md', { refIds: ['FE-3'] });
    const passedReport = note('reports/FE-3 report.md', { refIds: ['FE-3'] });
    const ticked = note('specs/to-do/FE-4.md', { refIds: ['FE-4'], tasks: { done: 2, total: 2 } });
    const stale = note('specs/in-progress/FE-5.md', { refIds: ['FE-5'], mtime: NOW - 30 * DAY });
    const mismatch = note('specs/done/FE-6.md', { refIds: ['FE-6'], status: 'in progress' });
    const s3 = session('s3');
    const s3file = file('src/a.ts');
    const d = buildSpecs(
      [doneOpen, passed, passedReport, ticked, stale, mismatch, s3, s3file],
      [changed(s3.id, passed.id), changed(s3.id, s3file.id)],
      { now: NOW },
    );
    const flags = Object.fromEntries(d.specs.map((s) => [s.specId, s.flags]));
    expect(flags).toEqual({
      'FE-2': ['doneOpen'],
      'FE-3': ['workPassed'],
      'FE-4': ['checkedNotDone'],
      'FE-5': ['stale'],
      'FE-6': ['mismatch'],
    });
    expect(d.attention.map((s) => s.specId)).toEqual(['FE-2', 'FE-3', 'FE-4', 'FE-6', 'FE-5']);
  });

  it('a live working session holds the "finished" flags back; all ticked with no changed file is flagged', () => {
    const spec = note('specs/in-progress/FE-7.md', { refIds: ['FE-7'], tasks: { done: 2, total: 2 } });
    const s = session('s7');
    const edges = [changed(s.id, spec.id)];
    expect(buildSpecs([spec, s], edges, { now: NOW }).specs[0]!.flags).toEqual(['noDiff', 'workPassed']);
    const live = new Map([[s.id, { tabId: 't', status: 'working' as const }]]);
    expect(buildSpecs([spec, s], edges, { now: NOW, live }).specs[0]!.flags).toEqual([]);
  });

  it('a session waiting for an answer on a spec comes first', () => {
    const spec = note('specs/done/FE-9.md', { refIds: ['FE-9'], tasks: { done: 1, total: 2 } });
    const s = session('s9');
    const live = new Map([[s.id, { tabId: 't', status: 'waiting' as const }]]);
    expect(buildSpecs([spec, s], [sent(spec.id, s.id)], { now: NOW, live }).specs[0]!.flags).toEqual([
      'waiting',
      'doneOpen',
    ]);
  });

  it('two specs with one ID are both flagged', () => {
    const a = note('specs/to-do/FE-8.md', { refIds: ['FE-8'] });
    const b = note('specs/done/FE-8.md', { refIds: ['FE-8'] });
    expect(buildSpecs([a, b], [], { now: NOW }).specs.map((s) => s.flags)).toEqual([['idDup'], ['idDup']]);
  });
});

describe('moveTarget / columnCards', () => {
  it('moves into the status folder named the way the source names it, keeping sub-folders', () => {
    const a = note('specs/in-progress/FE-1.md', { refIds: ['FE-1'] });
    const b = note('specs/Done/FE-2.md', { refIds: ['FE-2'] });
    const d = buildSpecs([a, b], [], { now: NOW });
    const spec = d.specs.find((s) => s.specId === 'FE-1')!;
    expect(moveTarget(spec, 'done', d)).toBe('specs/Done');
    expect(moveTarget(spec, 'todo', d)).toBe('specs/to-do');
    expect(moveTarget(spec, 'doing', d)).toBeNull();
  });

  it('Done shows the last week (and flagged ones) unless all', () => {
    const recent = note('specs/done/FE-1.md', { refIds: ['FE-1'] });
    const old = note('specs/done/FE-2.md', { refIds: ['FE-2'], mtime: NOW - 40 * DAY });
    const d = buildSpecs([recent, old], [], { now: NOW });
    expect(columnCards(d, 'done', { now: NOW }).cards.map((s) => s.specId)).toEqual(['FE-1']);
    expect(columnCards(d, 'done', { now: NOW }).total).toBe(2);
    expect(columnCards(d, 'done', { now: NOW, all: true }).cards).toHaveLength(2);
  });
});

describe('openTasks', () => {
  it('lists open checkboxes outside code', () => {
    expect(openTasks('- [ ] a\n- [x] b\n```\n- [ ] c\n```\n1. [ ] d')).toEqual(['a', 'd']);
  });
});

describe('evidence', () => {
  const spec = note('specs/done/FE-10.md', {
    refIds: ['FE-10'],
    tasks: { done: 2, total: 2 },
    bodyKey: 'b2',
  });
  const s = session('s10');
  const edges = [changed(s.id, spec.id)];
  const commit = { projectId: 'p', sha: 'abc', at: NOW, subject: 'feat: FE-10', ids: ['FE-10'] };

  it('a commit naming the ID is evidence: no "no file changed" flag, and it shows on the spec (same project only)', () => {
    expect(buildSpecs([spec, s], edges, { now: NOW }).specs[0]!.flags).toContain('noDiff');
    const d = buildSpecs([spec, s], edges, { now: NOW, commits: [commit], projectOf: () => 'p' });
    expect(d.specs[0]!.commits).toEqual([commit]);
    expect(d.specs[0]!.flags).not.toContain('noDiff');
    expect(
      buildSpecs([spec], [], { now: NOW, commits: [commit], projectOf: () => 'q' }).specs[0]!.commits,
    ).toEqual([]);
  });

  it('flags a done spec whose body changed since it was first seen in Done', () => {
    const key = 's:FE-10';
    expect(buildSpecs([spec], [], { now: NOW, doneKeys: new Map([[key, 'b2']]) }).specs[0]!.flags).toEqual(
      [],
    );
    expect(buildSpecs([spec], [], { now: NOW, doneKeys: new Map([[key, 'b1']]) }).specs[0]!.flags).toEqual([
      'changedAfterDone',
    ]);
    expect(buildSpecs([spec], [], { now: NOW }).specs[0]!.key).toBe(key);
  });

  it('picks test runs among commands, newest first', () => {
    const cmds = [
      { command: 'ls', state: 'ok' },
      { command: 'npm test', state: 'error' },
      { command: 'git status', state: 'ok' },
      { command: 'npx vitest run src/a.test.ts', state: 'ok' },
      { command: 'cargo test -p core', state: 'ok' },
    ];
    expect(testRuns(cmds).map((c) => c.command)).toEqual([
      'cargo test -p core',
      'npx vitest run src/a.test.ts',
      'npm test',
    ]);
  });
});

describe('review fixes', () => {
  it('a report kept beside its spec in the status folder is its document, not a second spec', () => {
    const spec = note('specs/done/FE-20.md', { refIds: ['FE-20'], fmId: 'FE-20' });
    const report = note('specs/done/FE-20 report.md', { refIds: ['FE-20'] });
    const d = buildSpecs([spec, report], [], { now: NOW });
    expect(d.specs.map((s) => s.id)).toEqual([spec.id]);
    expect(d.specs[0]!.docs.map((n) => n.id)).toEqual([report.id]);
    expect(d.specs[0]!.hasReport).toBe(true);
    expect(d.specs[0]!.flags).toEqual([]);
    // Without a frontmatter id the report is still told apart by its name.
    const plain = note('specs/done/FE-21 Login.md', { refIds: ['FE-21'] });
    const retro = note('specs/done/FE-21 retro.md', { refIds: ['FE-21'] });
    expect(buildSpecs([plain, retro], [], { now: NOW }).specs.map((s) => s.id)).toEqual([plain.id]);
  });

  it('an everyday folder name is a status only beside another status folder', () => {
    const meeting = note('meetings/review/2026-11-20.md');
    expect(buildSpecs([meeting], [], { now: NOW }).specs).toEqual([]);
    const inReview = note('specs/review/FE-22.md', { refIds: ['FE-22'] });
    const done = note('specs/done/FE-23.md', { refIds: ['FE-23'] });
    expect(buildSpecs([inReview, done], [], { now: NOW }).specs.map((s) => [s.specId, s.column])).toEqual(
      expect.arrayContaining([
        ['FE-22', 'doing'],
        ['FE-23', 'done'],
      ]),
    );
  });

  it('"no file changed" needs a session that edited it, not one that only mentioned it', () => {
    const spec = note('specs/in-progress/FE-24.md', { refIds: ['FE-24'], tasks: { done: 2, total: 2 } });
    const s = session('s24');
    expect(buildSpecs([spec, s], [sent(spec.id, s.id)], { now: NOW }).specs[0]!.flags).not.toContain(
      'noDiff',
    );
  });

  it('a spec without an ID keeps its key when it moves between status folders', () => {
    const a = buildSpecs([note('specs/done/login.md')], [], { now: NOW }).specs[0]!;
    const b = buildSpecs([note('specs/in-progress/login.md')], [], { now: NOW }).specs[0]!;
    expect(a.key).toBe(b.key);
  });
});

describe('SDD tools (any layout, no setup)', () => {
  const board = (nodes: GraphNode[]) => buildSpecs(nodes, [], { now: NOW }).specs;
  const tasks = (done: number, total: number) => ({ tasks: { done, total } });

  it('knows each tool by its path', () => {
    expect(sddUnit('specs/001-login/spec.md')).toMatchObject({ tool: 'spec-kit', key: 'specs/001-login' });
    expect(sddUnit('specs/20260102-101500-login/plan.md')?.tool).toBe('spec-kit');
    expect(sddUnit('specs/login.spec.md')).toBeNull();
    expect(sddUnit('.kiro/specs/user-auth/requirements.md')).toMatchObject({
      tool: 'kiro',
      name: 'user-auth',
    });
    expect(sddUnit('openspec/changes/add-2fa/specs/auth/spec.md')).toMatchObject({
      tool: 'openspec',
      key: 'openspec/changes/add-2fa',
    });
    expect(sddUnit('openspec/changes/archive/2026-01-02-add-2fa/tasks.md')).toMatchObject({
      tool: 'openspec',
      name: '2026-01-02-add-2fa',
      archived: true,
    });
    expect(sddUnit('openspec/specs/auth/spec.md')).toBeNull();
    expect(sddUnit('.spec-workflow/archive/specs/x/tasks.md')).toMatchObject({
      tool: 'spec-workflow',
      archived: true,
    });
    expect(sddUnit('.claude/specs/x/design.md')?.tool).toBe('claude-spec');
    expect(sddUnit('.agent-os/specs/2026-01-02-x/spec-lite.md')?.tool).toBe('agent-os');
    expect(sddUnit('agent-os/specs/2026-01-02-1030-x/plan.md')?.tool).toBe('agent-os');
    expect(sddUnit('docs/stories/1.2.story.md')).toMatchObject({ tool: 'bmad', name: '1.2' });
    expect(sddUnit('_bmad-output/auth/story-login-plan.md')).toMatchObject({
      tool: 'bmad',
      key: '_bmad-output/auth/story-login',
    });
    expect(sddUnit('.cursor/plans/refactor.plan.md')?.tool).toBe('cursor');
  });

  it('makes one card per unit, its files as documents, the column from its checkboxes', () => {
    const specs = board([
      note('specs/001-login/spec.md', { label: 'Feature Specification: Login', bodyStatus: 'Draft' }),
      note('specs/001-login/plan.md'),
      note('specs/001-login/checklists/requirements.md', tasks(3, 3)),
      note('specs/001-login/tasks.md', tasks(2, 5)),
      note('.kiro/specs/user-auth/requirements.md'),
      note('.kiro/specs/user-auth/tasks.md', tasks(0, 4)),
      note('openspec/changes/add-2fa/proposal.md'),
      note('openspec/changes/add-2fa/specs/auth/spec.md'),
      note('openspec/changes/add-2fa/tasks.md', tasks(4, 4)),
      note('openspec/changes/archive/2026-01-02-old/proposal.md'),
    ]);
    const by = (tool: string) => specs.filter((s) => s.tool === tool);
    expect(specs).toHaveLength(4);
    const kit = by('spec-kit')[0]!;
    // A "Draft" header stays after the work: ticked tasks win.
    expect(kit).toMatchObject({
      title: '001-login',
      column: 'doing',
      via: 'unit',
      tasks: { done: 5, total: 8 },
    });
    expect(kit.rel).toBe('specs/001-login/spec.md');
    expect(kit.docs).toHaveLength(3);
    expect(by('kiro')[0]).toMatchObject({ title: 'user-auth', column: 'todo' });
    expect(by('openspec').map((s) => [s.rel, s.column])).toEqual(
      expect.arrayContaining([
        ['openspec/changes/add-2fa/proposal.md', 'done'],
        ['openspec/changes/archive/2026-01-02-old/proposal.md', 'done'],
      ]),
    );
  });

  it("reads any folder with tasks.md beside a spec, and BMAD's status", () => {
    const specs = board([
      note('work/feature-x/requirements.md'),
      note('work/feature-x/tasks.md', tasks(1, 3)),
      note('notes/tasks.md', tasks(1, 3)),
      note('docs/stories/1.2.story.md', { label: 'Story 1.2: Sign up', bodyStatus: 'InProgress' }),
      note('_bmad-output/auth/story-login.md', { label: 'Login' }),
      note('_bmad-output/auth/story-login-plan.md', { status: 'done' }),
    ]);
    expect(specs.map((s) => [s.tool, s.title, s.column]).sort()).toEqual([
      ['bmad', 'Login', 'done'],
      ['bmad', 'Story 1.2: Sign up', 'doing'],
      ['generic', 'feature-x', 'doing'],
    ]);
  });
});

describe('next task and open questions', () => {
  it("takes the tasks file's next box and flags questions first after a waiting session", () => {
    const [spec] = buildSpecs(
      [
        note('specs/001-login/spec.md', { questions: 2, nextTask: 'Decide the copy' }),
        note('specs/001-login/tasks.md', { tasks: { done: 1, total: 3 }, nextTask: 'T002 Login form' }),
      ],
      [],
      { now: NOW },
    ).specs;
    expect(spec).toMatchObject({ nextTask: 'T002 Login form', questions: 2, flags: ['questions'] });
  });

  it('lists the questions as written', () => {
    expect(
      openQuestions(
        '- MUST log in via [NEEDS CLARIFICATION: SSO or password?]\n```\n[NEEDS CLARIFICATION: x]\n```\n',
      ),
    ).toEqual(['SSO or password?']);
  });
});

describe('SDD review fixes', () => {
  const board = (nodes: GraphNode[]) => buildSpecs(nodes, [], { now: NOW }).specs;
  it('a numbered feature under a tool folder is that tool, and its archive is done', () => {
    expect(sddUnit('.kiro/specs/001-auth/tasks.md')?.tool).toBe('kiro');
    expect(sddUnit('.spec-workflow/archive/specs/001-x/tasks.md')).toMatchObject({
      tool: 'spec-workflow',
      archived: true,
    });
  });
  it('a body status never flags a status-folder spec or makes an id note a card', () => {
    const specs = board([
      note('specs/done/FE-1.md', { fmId: 'FE-1', bodyStatus: 'Draft' }),
      note('decisions/ADR-001.md', { fmId: 'ADR-001', bodyStatus: 'Proposed' }),
    ]);
    expect(specs.map((s) => [s.rel, s.column, s.flags])).toEqual([['specs/done/FE-1.md', 'done', []]]);
  });
  it('leaves folders of id specs, status folders and the root to their own cards', () => {
    const specs = board([
      note('docs/tasks.md', { tasks: { done: 0, total: 2 } }),
      note('docs/design.md'),
      note('docs/REQ-001.md', { fmId: 'REQ-001', status: 'todo' }),
      note('docs/REQ-002.md', { fmId: 'REQ-002', status: 'done' }),
      note('tasks.md'),
      note('plan.md'),
    ]);
    expect(specs.map((s) => s.specId).sort()).toEqual(['REQ-001', 'REQ-002']);
  });
  it('lists [-] and optional [ ]* boxes as left to do', () => {
    expect(openTasks('- [-] 1.1 Doing\n- [ ]* 1.2 Optional\n- [x] 2. Done\n')).toEqual([
      '1.1 Doing',
      '1.2 Optional',
    ]);
  });
});
