import { describe, expect, it } from 'vitest';
import { hiddenSkipped } from './sdd';

describe('hiddenSkipped', () => {
  it("walks SDD tools' spec folders only", () => {
    expect(hiddenSkipped('.kiro', true)).toBe(false);
    expect(hiddenSkipped('.kiro/specs/auth/tasks.md')).toBe(false);
    expect(hiddenSkipped('app/.kiro/specs/auth/tasks.md')).toBe(false);
    expect(hiddenSkipped('.kiro/settings', true)).toBe(true);
    expect(hiddenSkipped('.kiro/settings/templates/tasks.md')).toBe(true);
    // A feature named like a tool folder, deeper in, is a spec.
    expect(hiddenSkipped('.kiro/specs/settings/requirements.md')).toBe(false);
    expect(hiddenSkipped('.kiro/specs/scripts', true)).toBe(false);
    expect(hiddenSkipped('.specify/memory/constitution.md')).toBe(false);
    expect(hiddenSkipped('.specify/templates', true)).toBe(true);
    expect(hiddenSkipped('.claude', true)).toBe(false);
    expect(hiddenSkipped('.claude/specs/x/design.md')).toBe(false);
    expect(hiddenSkipped('.claude/commands', true)).toBe(true);
    expect(hiddenSkipped('.claude/agents/x.md')).toBe(true);
    expect(hiddenSkipped('.cursor/plans/a.plan.md')).toBe(false);
    expect(hiddenSkipped('.cursor/rules/a.md')).toBe(true);
    expect(hiddenSkipped('.git', true)).toBe(true);
    expect(hiddenSkipped('.obsidian/x.md')).toBe(true);
    expect(hiddenSkipped('docs/templates/x.md')).toBe(false);
  });
});
