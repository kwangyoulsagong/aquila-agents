// Icons in the architecture diagrams "Refine with AI" draws (flowcharts with icon nodes, or `architecture-beta`). The model writes Iconify `logos` names from
// memory, and a wrong one draws as a "?" box; so each icon is checked against the real set and, when it isn't there,
// swapped for the closest real name (`aws-opensearch` → `opensearch`) or a plain built-in shape (server, database…).
import fs from 'node:fs';

/** Shapes mermaid draws without any icon pack. */
const BUILT_IN = new Set(['cloud', 'database', 'disk', 'internet', 'server']);

/** The closest name the set has, or null. */
export function closestIcon(name: string, known: (n: string) => boolean): string | null {
  const bare = name.replace(/^(aws|amazon|google|gcp|azure|microsoft)-/, '');
  // The square mark (`kafka-icon`) before the wide wordmark (`kafka`), which draws squashed in an icon box.
  const tries = [`${name}-icon`, name, `${bare}-icon`, bare, `aws-${bare}`, `google-cloud-${bare}`, `${bare}js`];
  return tries.find(known) ?? null;
}

/** A built-in shape that reads like the thing, for a name the set doesn't have. */
export function shapeFor(name: string, label: string): string {
  const s = `${name} ${label}`.toLowerCase();
  if (/db|sql|database|dynamo|neptune|mongo|table|vector|store\b|search|cache|redis/.test(s)) return 'database';
  if (/bucket|storage|s3|disk|file|blob|volume/.test(s)) return 'disk';
  if (/user|client|browser|internet|web\b|mobile|cdn/.test(s)) return 'internet';
  if (/cloud|\baws\b|gcp|azure|vpc|region/.test(s)) return 'cloud';
  return 'server';
}

const ICON_LINE = /^(\s*(?:service|group)\s+[\w-]+\s*)\(([^)]*)\)(\s*\[([^\]]*)\])?/;

const FLOW_ICON = /(@\{[^}]*\bicon:\s*")([^"]*)("[^}]*\})/g;

/** A flowchart icon node's icon, fixed; with no real icon the node becomes a plain rounded box. */
function fixFlowIcons(body: string, known: (n: string) => boolean): string {
  return body.replace(FLOW_ICON, (whole, head: string, icon: string, tail: string) => {
    const name = icon.trim().replace(/^logos:/, '');
    const real = /^[a-z0-9-]+$/.test(name) ? closestIcon(name, known) : null;
    if (real) return `${head}logos:${real}${tail}`;
    const label = /\blabel:\s*"([^"]*)"/.exec(whole)?.[1] ?? name;
    return `@{ shape: rounded, label: "${label}" }`;
  });
}

/** Fixes the icons of every ```mermaid architecture block in `text`; everything else is left as it was. */
export function fixDiagramIcons(text: string, known: (n: string) => boolean): string {
  return text.replace(/```mermaid\n([\s\S]*?)```/g, (block, body: string) => {
    if (/^\s*(flowchart|graph)\b/m.test(body) && body.includes('icon:'))
      return `\`\`\`mermaid\n${fixFlowIcons(body, known)}\`\`\``;
    if (!/^\s*architecture-beta\b/m.test(body)) return block;
    const fixed = body
      .split('\n')
      .map((line) => {
        const m = ICON_LINE.exec(line);
        if (!m) return line;
        const icon = m[2]!.trim();
        if (BUILT_IN.has(icon)) return line;
        const name = icon.replace(/^logos:/, '');
        const real = /^[a-z0-9-]+$/.test(name) ? closestIcon(name, known) : null;
        const next = real ? `logos:${real}` : shapeFor(name, m[4] ?? '');
        return next === icon ? line : `${m[1]}(${next})${line.slice(m[1]!.length + m[2]!.length + 2)}`;
      })
      .join('\n');
    return `\`\`\`mermaid\n${fixed}\`\`\``;
  });
}

let logos: Set<string> | null = null;
/** Whether the Iconify `logos` set has this icon and it draws (names and aliases; read once, on the first diagram). */
export function logosHas(name: string): boolean {
  if (!logos) {
    try {
      const j = JSON.parse(fs.readFileSync(require.resolve('@iconify-json/logos/icons.json'), 'utf8')) as {
        icons: Record<string, { body: string }>;
        aliases?: Record<string, { parent: string }>;
      };
      // A logo drawn with <mask> comes out blank (mermaid's sanitizer drops masks): as good as missing.
      const ok = (n: string) => !!j.icons[n] && !j.icons[n].body.includes('<mask');
      logos = new Set([
        ...Object.keys(j.icons).filter(ok),
        ...Object.entries(j.aliases ?? {})
          .filter(([, a]) => ok(a.parent))
          .map(([n]) => n),
      ]);
    } catch {
      logos = new Set();
    }
  }
  return logos.has(name);
}
