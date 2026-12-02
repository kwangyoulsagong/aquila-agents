import { describe, expect, it } from 'vitest';
import type { GraphNode } from '@/shared/api';
import { buildSpecs, columnCards, moveTarget, openTasks, statusFolder, testRuns } from './specs';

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
    expect(buildSpecs([spec, s], [sent(spec.id, s.id)], { now: NOW, live }).specs[0]!.flags).toEqual(['waiting', 'doneOpen']);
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
  const spec = note('specs/done/FE-10.md', { refIds: ['FE-10'], tasks: { done: 2, total: 2 }, bodyKey: 'b2' });
  const s = session('s10');
  const edges = [changed(s.id, spec.id)];
  const commit = { projectId: 'p', sha: 'abc', at: NOW, subject: 'feat: FE-10', ids: ['FE-10'] };

  it('a commit naming the ID is evidence: no "no file changed" flag, and it shows on the spec (same project only)', () => {
    expect(buildSpecs([spec, s], edges, { now: NOW }).specs[0]!.flags).toContain('noDiff');
    const d = buildSpecs([spec, s], edges, { now: NOW, commits: [commit], projectOf: () => 'p' });
    expect(d.specs[0]!.commits).toEqual([commit]);
    expect(d.specs[0]!.flags).not.toContain('noDiff');
    expect(buildSpecs([spec], [], { now: NOW, commits: [commit], projectOf: () => 'q' }).specs[0]!.commits).toEqual([]);
  });

  it('flags a done spec whose body changed since it was first seen in Done', () => {
    const key = 's:FE-10';
    expect(buildSpecs([spec], [], { now: NOW, doneKeys: new Map([[key, 'b2']]) }).specs[0]!.flags).toEqual([]);
    expect(buildSpecs([spec], [], { now: NOW, doneKeys: new Map([[key, 'b1']]) }).specs[0]!.flags).toEqual(['changedAfterDone']);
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
    expect(testRuns(cmds).map((c) => c.command)).toEqual(['cargo test -p core', 'npx vitest run src/a.test.ts', 'npm test']);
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
    expect(buildSpecs([spec, s], [sent(spec.id, s.id)], { now: NOW }).specs[0]!.flags).not.toContain('noDiff');
  });

  it('a spec without an ID keeps its key when it moves between status folders', () => {
    const a = buildSpecs([note('specs/done/login.md')], [], { now: NOW }).specs[0]!;
    const b = buildSpecs([note('specs/in-progress/login.md')], [], { now: NOW }).specs[0]!;
    expect(a.key).toBe(b.key);
  });
});
