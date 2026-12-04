import { describe, expect, it } from 'vitest';
import { codeish, figmaLink, normalizeUrl, parseFrontmatter, parseNote } from './parse';

describe('parseFrontmatter', () => {
  it('reads scalars, inline lists, dash lists and keeps nested maps raw', () => {
    const { data, body } = parseFrontmatter(
      [
        '---',
        'title: "Login spec"',
        'tags: [auth, "ui"]',
        'owners:',
        '  - Kim',
        '  - Lee',
        'meta:',
        '  a: 1',
        'link: "[[Other]]"',
        '---',
        'Body',
      ].join('\n'),
    );
    expect(data).toEqual({
      title: 'Login spec',
      tags: ['auth', 'ui'],
      owners: ['Kim', 'Lee'],
      meta: 'a: 1',
      link: '[[Other]]',
    });
    expect(body).toBe('Body');
  });

  it('leaves text without frontmatter alone', () => {
    expect(parseFrontmatter('# Hi\n---\n')).toEqual({ data: {}, body: '# Hi\n---\n' });
  });
});

describe('parseNote', () => {
  it('finds wiki links with alias and heading, relative md links and URLs', () => {
    const n = parseNote(
      'a.md',
      [
        'See [[Login spec#API|the API]] and [[notes/Daily.md]] and ![[diagram.png]].',
        '[spec](../specs/login%20spec.md#flow) [site](https://Example.com/a/#x). [img](pic.png)',
        'Raw: https://github.com/o/r/issues/1.',
      ].join('\n'),
    );
    expect(n.wikiLinks).toEqual([
      { target: 'Login spec', heading: 'API', alias: 'the API' },
      { target: 'notes/Daily' },
      { target: 'diagram.png' },
    ]);
    expect(n.mdLinks).toEqual(['../specs/login spec.md']);
    expect(n.urls).toEqual(['https://example.com/a', 'https://github.com/o/r/issues/1']);
  });

  it('reads tags outside code, not issue numbers or headings', () => {
    const n = parseNote(
      'a.md',
      [
        '## Heading',
        'Done #release #12 #한글태그 (#ui/button)',
        '`#notatag`',
        '```',
        '#include <x>',
        '```',
      ].join('\n'),
    );
    expect(n.tags).toEqual(['release', '한글태그', 'ui/button']);
    expect(n.headings).toEqual([{ level: 2, text: 'Heading' }]);
  });

  it('takes tags and references from frontmatter', () => {
    const n = parseNote('a.md', '---\ntags: a, b\nowner: Kim\nspec: "[[Login]]"\n---\n#c');
    expect(n.tags).toEqual(['c', 'a', 'b']);
    expect(n.frontmatterRefs).toEqual([
      { key: 'owner', value: 'Kim' },
      { key: 'spec', value: 'Login' },
    ]);
  });

  it('finds ID-like tokens in text and frontmatter, not versions', () => {
    const n = parseNote('a.md', '---\nid: PROJ-104\n---\nFix DB-12에서 본 버그, UTF-8 and SHA-256, ES2022.');
    expect(n.ids.sort()).toEqual(['DB-12', 'PROJ-104']);
  });

  it('T79: keeps compound ID prefixes, frontmatter id and status', () => {
    const n = parseNote(
      'a.md',
      '---\nid: FE-REQ-030\nstatus: draft\n---\nSee SRV-REQ-040 and DB-6891, not UTF-8.\n```\nCODE-1\n```',
    );
    // Read whole: not `REQ-030` / `REQ-040` (which would make FE-REQ-030 and SRV-REQ-030 the same ID).
    expect(n.ids.sort()).toEqual(['DB-6891', 'FE-REQ-030', 'SRV-REQ-040']);
    expect(parseNote('c.md', 'FE-REQ-030 and SRV-REQ-030, A-B-1, x-DB-7').ids.sort()).toEqual([
      'DB-7',
      'FE-REQ-030',
      'SRV-REQ-030',
    ]);
    expect(n.fmId).toBe('FE-REQ-030');
    expect(n.status).toBe('draft');
    expect(parseNote('b.md', 'x').fmId).toBeUndefined();
  });

  it('finds code-ish names in text, inline code and code blocks', () => {
    const n = parseNote(
      'a.md',
      'The `useWorkspace` hook calls parse_note in apply.ts.\n```\nplanRestore()\n```\nindex',
    );
    expect(n.idents.sort()).toEqual(['apply.ts', 'parse_note', 'planRestore', 'useWorkspace']);
  });

  it('titles: frontmatter title, then the first H1, then the file name', () => {
    expect(parseNote('x.md', '---\ntitle: T\n---\n# H').title).toBe('T');
    expect(parseNote('x.md', 'intro\n# H1\n## H2').title).toBe('H1');
    expect(parseNote('2026-11-20 sync.md', 'text').title).toBe('2026-11-20 sync');
  });

  it('keeps a lowercased body without frontmatter', () => {
    expect(parseNote('x.md', '---\na: B\n---\nHello World').text).toBe('hello world');
  });
});

describe('tasks', () => {
  it('counts checkboxes outside code, any list marker, and leaves notes with none without', () => {
    const n = parseNote(
      'a.md',
      ['- [x] one', '* [ ] two', '  1. [X] three', '```', '- [ ] in code', '```', '- not a task'].join('\n'),
    );
    expect(n.tasks).toEqual({ done: 2, total: 3 });
    expect(parseNote('b.md', '# Plain\n\n- item').tasks).toBeUndefined();
  });
});

describe('bodyKey', () => {
  it('ignores frontmatter, tick marks and trailing spaces; changes with the text', () => {
    const a = parseNote('a.md', '---\nstatus: doing\n---\n# A\n\n- [ ] one\n').bodyKey;
    expect(parseNote('a.md', '---\nstatus: done\n---\n# A  \n\n- [x] one\n').bodyKey).toBe(a);
    expect(parseNote('a.md', '---\nstatus: done\n---\n# A\n\n- [ ] one, now with two\n').bodyKey).not.toBe(a);
  });
});

describe('codeish', () => {
  it('accepts camel/Pascal humps, snake_case and code files; not plain words', () => {
    for (const s of ['useWorkspace', 'SessionTabs', 'HTMLElement', 'parse_note', 'apply.ts', 'tokens.css'])
      expect(codeish(s), s).toBe(true);
    for (const s of ['index', 'Login', 'README', 'abc', 'DB_', 'a.ts']) expect(codeish(s), s).toBe(false);
  });
});

describe('normalizeUrl', () => {
  it('drops hash, trailing slash and prose punctuation; refuses other schemes', () => {
    expect(normalizeUrl('https://A.com/x/#h.')).toBe('https://a.com/x');
    expect(normalizeUrl('ftp://a.com')).toBe(null);
  });
});

describe('parseNote: SDD status and checkboxes', () => {
  it('keeps a status written in the body apart from the frontmatter one', () => {
    const kit = parseNote(
      'spec.md',
      '# Feature Specification: Login\n\n**Feature Branch**: `001-login`\n**Status**: Draft\n',
    );
    expect(kit).toMatchObject({ bodyStatus: 'Draft' });
    expect(kit.status).toBeUndefined();
    expect(parseNote('1.2.story.md', '# Story 1.2\n\n## Status\n\nInProgress\n\n## Story\n').bodyStatus).toBe(
      'InProgress',
    );
    expect(parseNote('adr.md', '# ADR\n\n## Status\n\n- Accepted\n').bodyStatus).toBe('Accepted');
    expect(parseNote('a.md', '# A\n\n**Status**: in_progress\n').bodyStatus).toBe('in_progress');
    expect(parseNote('a.md', '---\nstatus: done\n---\n**Status**: Draft\n')).toMatchObject({
      status: 'done',
      bodyStatus: 'Draft',
    });
    expect(
      parseNote('a.md', '# A\n\nThe status: of the server is fine, mostly, and so on.\n').bodyStatus,
    ).toBeUndefined();
  });

  it('counts [-] and optional `[ ]*` tasks as open, [X] as done', () => {
    const n = parseNote(
      'tasks.md',
      '- [X] T001 [P] Setup\n- [-] 1.1 Doing\n- [ ]* 1.2 Optional\n- [x] 2. Done\n',
    );
    expect(n.tasks).toEqual({ done: 2, total: 4 });
  });
});

describe('parseNote: next task and open questions', () => {
  it('keeps the first open box and counts [NEEDS CLARIFICATION] outside code', () => {
    const n = parseNote(
      'spec.md',
      '- [x] T001 Setup\n- [ ] T002 [P] Login form in src/login.tsx\n- [ ] T003 Tests\n\n' +
        '- **FR-002**: System MUST log in via [NEEDS CLARIFICATION: SSO or password?]\n' +
        '```\n[NEEDS CLARIFICATION: in code]\n```\n',
    );
    expect(n.nextTask).toBe('T002 [P] Login form in src/login.tsx');
    expect(n.questions).toBe(1);
    expect(parseNote('a.md', '- [x] done\n').nextTask).toBeUndefined();
  });
});

describe('figmaLink', () => {
  it('finds a Figma file link of any kind, in prose or frontmatter, and skips Figma pages without a file', () => {
    const n = parseNote(
      'x.md',
      [
        '---',
        'design: https://www.figma.com/spec/AbC123xyz/Checkout',
        '---',
        'See https://figma.com/pricing and [the board](https://www.figma.com/board/Zz9Yy8Xx7/Flow?node-id=1-2).',
      ].join('\n'),
    );
    expect(figmaLink(n.urls)).toBe('https://www.figma.com/board/Zz9Yy8Xx7/Flow?node-id=1-2');
    expect(
      figmaLink(['https://example.com/a', 'https://www.figma.com/design/AbC123xyz/App?node-id=10-4']),
    ).toBe('https://www.figma.com/design/AbC123xyz/App?node-id=10-4');
    expect(figmaLink(['https://figma.com/pricing', 'https://www.figma.com/community'])).toBeUndefined();
  });
});
