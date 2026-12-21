import { SKILL_COLORS, type NamedColor, type SkillColor } from './types';

export type MindMapId = string;
export type MindNodeId = string;

/**
 * A mind map: one idea in the middle (Travel) with branches growing out of
 * it (India, Germany), and branches of those (Mumbai, Berlin), as deep as
 * needed. The map is the centre; its nodes are the branches.
 */
export interface MindMap {
  id: MindMapId;
  title: string;
  icon: string;
  color: SkillColor;
  createdAt: number;
}

/** One branch of a map. `parentId` null means it grows from the centre. */
export interface MindNode {
  id: MindNodeId;
  mapId: MindMapId;
  parentId: MindNodeId | null;
  title: string;
  note: string;
  /** Ticked off: visited, explored, done. */
  done: boolean;
  /** Order among its siblings, smallest first. */
  position: number;
  createdAt: number;
}

export const MIND_MAP_TITLE_MAX = 80;
export const MIND_NODE_TITLE_MAX = 80;
export const MIND_NODE_NOTE_MAX = 500;

export const cleanMindTitle = (title: string, max = MIND_MAP_TITLE_MAX): string =>
  title.replace(/\s+/g, ' ').trim().slice(0, max);

export const cleanMindNote = (note: string): string => note.trim().slice(0, MIND_NODE_NOTE_MAX);

export interface MindTreeNode {
  node: MindNode;
  children: MindTreeNode[];
  /** 1 for a branch from the centre, 2 for its branches, and so on. */
  depth: number;
  /** The colour of the main branch it belongs to. */
  color: NamedColor;
  /** Branches below it, at any depth. */
  descendants: number;
  /** How many of those are ticked off. */
  descendantsDone: number;
}

export interface MindTree {
  branches: MindTreeNode[];
  total: number;
  done: number;
  /** The deepest level reached; 0 when the map has no branches yet. */
  depth: number;
}

const bySiblingOrder = (a: MindNode, b: MindNode) =>
  a.position - b.position || a.createdAt - b.createdAt || a.id.localeCompare(b.id);

/**
 * A main branch's colour, picked so that neighbours differ and the map's own
 * colour is not reused next to the centre.
 */
function branchColor(index: number, mapColor: SkillColor): NamedColor {
  const palette = SKILL_COLORS.filter((color) => color !== mapColor);
  return palette[index % palette.length]!;
}

/**
 * Builds a map's tree from its flat list of nodes. Nodes whose parent is
 * missing, or that would make a loop, are left out rather than shown
 * somewhere misleading.
 */
export function buildMindTree(map: MindMap, nodes: readonly MindNode[]): MindTree {
  const own = nodes.filter((node) => node.mapId === map.id);
  const childrenOf = new Map<MindNodeId | null, MindNode[]>();
  for (const node of own) {
    const list = childrenOf.get(node.parentId) ?? [];
    list.push(node);
    childrenOf.set(node.parentId, list);
  }
  const seen = new Set<MindNodeId>();
  let total = 0;
  let done = 0;
  let deepest = 0;

  const grow = (node: MindNode, depth: number, color: NamedColor): MindTreeNode => {
    seen.add(node.id);
    total += 1;
    if (node.done) done += 1;
    deepest = Math.max(deepest, depth);
    const children = (childrenOf.get(node.id) ?? [])
      .filter((child) => !seen.has(child.id))
      .sort(bySiblingOrder)
      .map((child) => grow(child, depth + 1, color));
    return {
      node,
      children,
      depth,
      color,
      descendants: children.reduce((sum, child) => sum + 1 + child.descendants, 0),
      descendantsDone: children.reduce(
        (sum, child) => sum + (child.node.done ? 1 : 0) + child.descendantsDone,
        0,
      ),
    };
  };

  const branches = (childrenOf.get(null) ?? [])
    .sort(bySiblingOrder)
    .map((node, index) => grow(node, 1, branchColor(index, map.color)));
  return { branches, total, done, depth: deepest };
}

/** A node and everything below it, for deleting a whole branch. */
export function branchIds(nodes: readonly MindNode[], id: MindNodeId): MindNodeId[] {
  const ids = [id];
  const found = new Set(ids);
  for (let i = 0; i < ids.length; i += 1) {
    for (const node of nodes) {
      if (node.parentId === ids[i] && !found.has(node.id)) {
        found.add(node.id);
        ids.push(node.id);
      }
    }
  }
  return ids;
}

/** The position that puts a new node after its siblings. */
export function nextPosition(
  nodes: readonly MindNode[],
  mapId: MindMapId,
  parentId: MindNodeId | null,
): number {
  let last = -1;
  for (const node of nodes) {
    if (node.mapId === mapId && node.parentId === parentId) last = Math.max(last, node.position);
  }
  return last + 1;
}

/**
 * Drops nodes that have nothing to hang from: their map is gone, or their
 * parent is (deleted on another device, say).
 */
export function pruneMindNodes(maps: readonly MindMap[], nodes: readonly MindNode[]): MindNode[] {
  const mapIds = new Set(maps.map((map) => map.id));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const kept = new Map<MindNodeId, boolean>();

  const keep = (node: MindNode, path: Set<MindNodeId>): boolean => {
    const known = kept.get(node.id);
    if (known !== undefined) return known;
    let ok = mapIds.has(node.mapId);
    if (ok && node.parentId !== null) {
      const parent = byId.get(node.parentId);
      ok =
        parent !== undefined &&
        parent.mapId === node.mapId &&
        !path.has(parent.id) &&
        keep(parent, new Set(path).add(node.id));
    }
    kept.set(node.id, ok);
    return ok;
  };

  return nodes.filter((node) => keep(node, new Set([node.id])));
}

/** Parents before children, so a push never sends a branch before its parent. */
export function sortParentsFirst(nodes: readonly MindNode[]): MindNode[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const depthOf = new Map<MindNodeId, number>();
  const depth = (node: MindNode, guard = 0): number => {
    const known = depthOf.get(node.id);
    if (known !== undefined) return known;
    const parent = node.parentId === null ? undefined : byId.get(node.parentId);
    const value = parent && guard < nodes.length ? depth(parent, guard + 1) + 1 : 0;
    depthOf.set(node.id, value);
    return value;
  };
  return [...nodes].sort((a, b) => depth(a) - depth(b));
}

export interface MindMapSummary {
  map: MindMap;
  /** Branches straight from the centre. */
  branches: number;
  total: number;
  done: number;
}

/** Every map with its counts, newest first. */
export function summarizeMindMaps(
  maps: readonly MindMap[],
  nodes: readonly MindNode[],
): MindMapSummary[] {
  return [...maps]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((map) => {
      const own = nodes.filter((node) => node.mapId === map.id);
      return {
        map,
        branches: own.filter((node) => node.parentId === null).length,
        total: own.length,
        done: own.filter((node) => node.done).length,
      };
    });
}
