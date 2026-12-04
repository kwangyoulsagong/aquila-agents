import { Badge } from '@design-system/react';
import type { SessionKind } from '@/shared/api';
import { kindLabel, useT } from '@/shared/i18n';

/** The session's kind by name ("Claude", "Codex", "Shell"): badges are sentence case, not uppercased (T85). */
export default function KindBadge({ kind }: { kind: SessionKind }) {
  const t = useT();
  return <Badge tone={kind}>{kindLabel(t, kind)}</Badge>;
}
