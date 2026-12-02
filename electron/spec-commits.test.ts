import { describe, expect, it } from 'vitest';
import { parseCommits } from './spec-commits';

describe('parseCommits', () => {
  it('keeps commits whose subject names an ID, whole and once each', () => {
    const out = [
      'a'.repeat(40) + '\x1f1700000000\x1ffeat(auth): FE-REQ-030 remember me (fe-req-030 follow-up)',
      'b'.repeat(40) + '\x1f1700000100\x1fchore: bump deps',
      'c'.repeat(40) + '\x1f1700000200\x1ffix: DB-6891 and FE-REQ-031',
    ].join('\n');
    expect(parseCommits(out, 'p')).toEqual([
      {
        projectId: 'p',
        sha: 'aaaaaaaaaaaa',
        at: 1700000000000,
        subject: 'feat(auth): FE-REQ-030 remember me (fe-req-030 follow-up)',
        ids: ['FE-REQ-030'],
      },
      {
        projectId: 'p',
        sha: 'cccccccccccc',
        at: 1700000200000,
        subject: 'fix: DB-6891 and FE-REQ-031',
        ids: ['DB-6891', 'FE-REQ-031'],
      },
    ]);
  });
});
