// Spec-driven development tools keep their specs in hidden folders (`.kiro/specs`, `.specify`, `.spec-workflow`…).
// Hidden folders are otherwise skipped by the note index; these are walked, and only their spec parts: `.claude` holds
// agents and commands too, so only `.claude/specs` and `.claude/bugs` are notes. Templates and scripts never are.

/** Hidden folder → the sub-folders that are walked (null: all of it). */
const HIDDEN_ROOTS: Record<string, readonly string[] | null> = {
  '.kiro': null, // Kiro, cc-sdd: specs/<feature>/, steering/
  '.specify': ['memory', 'bugs', 'assessments'], // GitHub Spec Kit (specs/ itself sits at the repo root)
  '.spec-workflow': null, // spec-workflow-mcp: specs/, archive/specs/, steering/
  '.agent-os': null, // Agent OS v1: specs/<date-name>/, product/
  '.claude': ['specs', 'bugs', 'steering'], // claude-code-spec-workflow
  '.cursor': ['plans'], // Cursor plans saved to the workspace
};
/** Inside those: tool files, not anyone's specs. */
const SKIP_INSIDE = new Set(['templates', 'user-templates', 'scripts', 'settings', 'approvals']);

/**
 * A path (relative, `/`-separated) with a hidden part is skipped unless it's in an SDD tool's spec folders.
 * `dir`: the path is a folder about to be walked (`.claude` itself is entered; only its spec folders go further).
 */
export function hiddenSkipped(rel: string, dir = false): boolean {
  const parts = rel.split('/');
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    if (!part.startsWith('.')) continue;
    if (!(part in HIDDEN_ROOTS)) return true;
    const only = HIDDEN_ROOTS[part];
    const next = parts[i + 1];
    if (only && (next === undefined ? !dir : !only.includes(next))) return true;
    // Tool folders right under the root only (`.kiro/settings`): a feature named `settings` deeper in is a spec.
    if (next !== undefined && SKIP_INSIDE.has(next) && (dir || i + 1 < parts.length - 1)) return true;
  }
  return false;
}
