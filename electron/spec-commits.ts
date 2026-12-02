// Spec board evidence: commits whose message names a requirement ID (`feat: FE-REQ-030 remember me`), read from each
// local project's `git log`. Explicit and cheap — the convention Jira / Linear link commits by. Nothing is written.
import { execFile } from 'node:child_process';
import type { SpecCommit } from '../src/shared/api/types';

/** Ticket-like tokens, read whole (`FE-REQ-030`, `DB-6891`): the same shape the note index reads. */
const ID_RE = /\b[A-Z][A-Z0-9]+(?:-[A-Z][A-Z0-9]*)*-\d+\b/g;
/** How far back and how many commits are read per project. */
const SINCE_DAYS = 180;
const MAX_COMMITS = 3000;
/** A project's commits are read again only this long after the last read. */
const TTL_MS = 30_000;
const SEP = '\x1f';

/** `git log --pretty=%H␟%ct␟%s` lines → commits that name an ID (subjects only, never diffs). */
export function parseCommits(out: string, projectId: string): SpecCommit[] {
  const list: SpecCommit[] = [];
  for (const line of out.split('\n')) {
    const [sha, ct, subject] = line.split(SEP);
    if (!sha || !ct || subject === undefined) continue;
    const ids = [...new Set(subject.toUpperCase().match(ID_RE) ?? [])];
    if (!ids.length) continue;
    list.push({
      projectId,
      sha: sha.slice(0, 12),
      at: Number(ct) * 1000,
      subject: subject.slice(0, 200),
      ids,
    });
  }
  return list;
}

const cache = new Map<string, { at: number; commits: SpecCommit[] }>();

function gitLog(root: string): Promise<string> {
  return new Promise((resolve) => {
    execFile(
      'git',
      [
        '-c',
        'core.quotepath=off',
        'log',
        `--since=${SINCE_DAYS}.days`,
        `-n`,
        String(MAX_COMMITS),
        `--pretty=format:%H${SEP}%ct${SEP}%s`,
      ],
      { cwd: root, timeout: 5000, maxBuffer: 8 * 1024 * 1024 },
      (err, stdout) => resolve(err ? '' : stdout),
    );
  });
}

/** Commits naming an ID in these projects (`id`, absolute root), newest first; a project that isn't a repo gives none. */
export async function specCommits(
  projects: readonly { id: string; root: string }[],
  now = Date.now(),
): Promise<SpecCommit[]> {
  const out = await Promise.all(
    projects.map(async (p) => {
      const key = `${p.id}\0${p.root}`;
      const hit = cache.get(key);
      if (hit && now - hit.at < TTL_MS) return hit.commits;
      const commits = parseCommits(await gitLog(p.root), p.id);
      cache.set(key, { at: now, commits });
      return commits;
    }),
  );
  return out.flat().sort((a, b) => b.at - a.at);
}
