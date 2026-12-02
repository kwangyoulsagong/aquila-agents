import type { GraphEdge, GraphNode, GraphSnapshot } from '../api/types';

/**
 * The graph is two parts: the note index (big: thousands of nodes, tens of thousands of edges) and the app's part
 * (sessions, files, applies: small). A turn's end moves only the app's part, so the two travel apart and are joined
 * here — in the main process for a whole snapshot, in the renderer when only the small part was refetched.
 * App nodes already in the index are left out; app edges keep only ends that exist.
 */
export function mergeGraphParts(
  index: GraphSnapshot,
  app: { nodes: readonly GraphNode[]; edges: readonly GraphEdge[] },
  version: number,
): GraphSnapshot {
  if (!app.nodes.length && !app.edges.length) return { ...index, version };
  const ids = new Set(index.nodes.map((n) => n.id));
  const nodes = [...index.nodes, ...app.nodes.filter((n) => !ids.has(n.id))];
  for (const n of app.nodes) ids.add(n.id);
  const edges = [...index.edges, ...app.edges.filter((e) => ids.has(e.source) && ids.has(e.target))];
  return { ...index, nodes, edges, version };
}
