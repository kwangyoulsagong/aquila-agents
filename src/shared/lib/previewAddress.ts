// The address the preview panel shows for a project (or one of its worktrees), remembered per viewer. Shared so the
// spec board's "Compare with app" can hand the same address to Claude (T85).

/** localStorage key of the preview address of a project dir, or of one of its worktrees. */
export const previewUrlKey = (projectId: string, worktree?: string): string =>
  worktree ? `aquila.preview.url.${projectId}@${worktree}` : `aquila.preview.url.${projectId}`;

/** The project dir's remembered preview address, or '' (none yet, or no storage). */
export function rememberedPreviewUrl(projectId: string): string {
  try {
    return localStorage.getItem(previewUrlKey(projectId)) ?? '';
  } catch {
    return '';
  }
}
