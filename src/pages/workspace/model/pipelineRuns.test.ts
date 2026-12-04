import { describe, expect, it } from 'vitest';
import { advance, branchFor, enqueue, repoRelative, toClean, toStart, uniqueBranches, type PipelineRun } from './pipelineRuns';

const item = (key: string) => ({ key, branch: branchFor(key), prompt: key, projectId: 'p' });

describe('parallel pipeline', () => {
  it('names a branch from the spec', () => {
    expect(branchFor('FE-REQ-030 로그인 유지')).toBe('spec/fe-req-030');
    expect(branchFor('001-login')).toBe('spec/001-login');
    expect(branchFor('로그인', 's:a')).toMatch(/^spec\/[0-9a-z]{1,6}$/);
    expect(branchFor('로그인', 's:a')).not.toBe(branchFor('로그인', 's:b'));
  });

  it('starts at most 4 and the next one when a run ends', () => {
    let runs = enqueue([], ['a', 'b', 'c', 'd', 'e', 'f'].map(item));
    expect(toStart(runs).map((r) => r.key)).toEqual(['a', 'b', 'c', 'd']);
    runs = runs.map((r, i): PipelineRun => (i < 4 ? { ...r, state: 'running', tabId: `t${i}` } : r));
    expect(toStart(runs)).toEqual([]);
    const sessions = runs.slice(0, 4).map((r) => ({ id: r.tabId!, status: 'working' as const }));
    runs = [...advance(runs, sessions)];
    expect(runs[0]!.seenWorking).toBe(true);
    runs = [...advance(runs, [{ id: 't0', status: 'done' }, ...sessions.slice(1)])];
    expect(runs[0]!.state).toBe('done');
    expect(toStart(runs).map((r) => r.key)).toEqual(['e']);
  });

  it("an idle tab that never worked isn't done; a closed one is abandoned (failed); errors fail", () => {
    const runs: PipelineRun[] = [
      { ...item('a'), state: 'running', tabId: 't0' },
      { ...item('b'), state: 'running', tabId: 't1' },
      { ...item('c'), state: 'running', tabId: 't2' },
    ];
    const next = advance(runs, [
      { id: 't0', status: 'idle' },
      { id: 't2', status: 'error' },
    ]);
    expect(next.map((r) => r.state)).toEqual(['running', 'failed', 'failed']);
    expect(advance(next, [{ id: 't0', status: 'idle' }])).toBe(next);
  });

  it("doesn't queue a spec twice", () => {
    const runs = enqueue([], [item('a')]);
    expect(enqueue(runs, [item('a'), item('b')]).map((r) => r.key)).toEqual(['a', 'b']);
  });
});

describe('branch names', () => {
  it('never gives two specs on at once the same branch; the same spec keeps its own', () => {
    const items = [
      { key: 's1:001', label: '001' },
      { key: 's2:001', label: '001' },
      { key: 'a', label: '로그인' },
      { key: 'b', label: '로그인' },
    ];
    const b = uniqueBranches(items, []);
    expect(new Set(b).size).toBe(4);
    expect(b[0]).toBe('spec/001');
    const running: PipelineRun[] = [{ key: 's1:001', branch: 'spec/001', prompt: '', projectId: 'p', state: 'running' }];
    expect(uniqueBranches([{ key: 's1:001', label: '001' }], running)).toEqual(['spec/001']);
    expect(uniqueBranches([{ key: 's3:001', label: '001' }], running)[0]).not.toBe('spec/001');
  });
});

describe('paths in a worktree', () => {
  it('turns a spec path into the same path inside the repo', () => {
    expect(repoRelative('~/code/app', '/Users/me/code/app/specs/001/spec.md')).toBe('specs/001/spec.md');
    expect(repoRelative('/srv/app/', '/srv/app/.kiro/specs/x/tasks.md')).toBe('.kiro/specs/x/tasks.md');
    expect(repoRelative('~/code/app', '/Users/me/notes/a.md')).toBeNull();
    expect(repoRelative('~/app', '/Users/me/old/app/a.md')).toBeNull();
  });
});

describe('cleaning up worktrees', () => {
  it("remembers a run's worktree and hands it to cleanup once its finished tab is closed", () => {
    const run: PipelineRun = { ...item('a'), state: 'running', tabId: 't0', seenWorking: true };
    const [withPath] = advance([run], [{ id: 't0', status: 'working', worktree: { path: '/r-wt/spec-a' } }]);
    expect(withPath!.worktreePath).toBe('/r-wt/spec-a');
    const [done] = advance([withPath!], [{ id: 't0', status: 'done' }]);
    expect(done!.state).toBe('done');
    expect(toClean([done!], new Set(['t0']))).toEqual([]);
    expect(toClean([done!], new Set())).toEqual([done]);
    expect(toClean([{ ...done!, cleaned: true }], new Set())).toEqual([]);
  });
});
