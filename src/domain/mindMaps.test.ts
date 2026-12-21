import { describe, expect, it } from 'vitest';
import {
  branchIds,
  buildMindTree,
  cleanMindTitle,
  nextPosition,
  pruneMindNodes,
  sortParentsFirst,
  summarizeMindMaps,
  type MindMap,
  type MindMapSummary,
  type MindNode,
  type MindTreeNode,
} from './mindMaps';

const travel: MindMap = { id: 'm1', title: 'Travel', icon: '✈️', color: 'cobalt', createdAt: 1 };

let clock = 0;
const node = (id: string, parentId: string | null, extra: Partial<MindNode> = {}): MindNode => ({
  id,
  mapId: 'm1',
  parentId,
  title: id,
  note: '',
  done: false,
  position: 0,
  createdAt: (clock += 1),
  ...extra,
});

const nodes = [
  node('india', null, { position: 0 }),
  node('germany', null, { position: 1 }),
  node('mumbai', 'india', { position: 0, done: true }),
  node('himachal', 'india', { position: 1 }),
  node('berlin', 'germany', { position: 1 }),
  node('frankfurt', 'germany', { position: 0 }),
  node('museum island', 'berlin', { done: true }),
];

describe('buildMindTree', () => {
  it('nests branches under their parents in sibling order', () => {
    const tree = buildMindTree(travel, nodes);
    expect(tree.branches.map((b) => b.node.id)).toEqual(['india', 'germany']);
    expect(tree.branches[1]!.children.map((b) => b.node.id)).toEqual(['frankfurt', 'berlin']);
    expect(tree.branches[1]!.children[1]!.children[0]!.depth).toBe(3);
    expect(tree.depth).toBe(3);
  });

  it('counts branches and ticked ones, overall and below each', () => {
    const tree = buildMindTree(travel, nodes);
    expect(tree.total).toBe(7);
    expect(tree.done).toBe(2);
    expect(tree.branches[0]!.descendants).toBe(2);
    expect(tree.branches[0]!.descendantsDone).toBe(1);
    expect(tree.branches[1]!.descendants).toBe(3);
  });

  it('gives each main branch its own colour, inherited below, never the centre one', () => {
    const tree = buildMindTree(travel, nodes);
    const [india, germany] = tree.branches as [MindTreeNode, MindTreeNode];
    expect(india.color).not.toBe(germany.color);
    expect(india.color).not.toBe('cobalt');
    expect(germany.children[1]!.children[0]!.color).toBe(germany.color);
  });

  it('leaves out nodes of other maps and loops', () => {
    const loop = [node('a', 'b'), node('b', 'a'), { ...node('x', null), mapId: 'other' }];
    const tree = buildMindTree(travel, loop);
    expect(tree.total).toBe(0);
  });
});

describe('branchIds', () => {
  it('finds a node and everything below it', () => {
    expect(branchIds(nodes, 'germany').sort()).toEqual(
      ['berlin', 'frankfurt', 'germany', 'museum island'].sort(),
    );
    expect(branchIds(nodes, 'mumbai')).toEqual(['mumbai']);
  });
});

describe('nextPosition', () => {
  it('goes after the last sibling', () => {
    expect(nextPosition(nodes, 'm1', null)).toBe(2);
    expect(nextPosition(nodes, 'm1', 'berlin')).toBe(1);
    expect(nextPosition(nodes, 'm1', 'mumbai')).toBe(0);
  });
});

describe('pruneMindNodes', () => {
  it('drops nodes whose map or parent is gone, and loops', () => {
    const kept = pruneMindNodes(
      [travel],
      [
        ...nodes.filter((n) => n.id !== 'germany'),
        { ...node('lost', null), mapId: 'gone' },
        node('a', 'b'),
        node('b', 'a'),
      ],
    );
    expect(kept.map((n) => n.id).sort()).toEqual(['himachal', 'india', 'mumbai']);
  });
});

describe('sortParentsFirst', () => {
  it('puts every parent before its children', () => {
    const sorted = sortParentsFirst([...nodes].reverse());
    const at = (id: string) => sorted.findIndex((n) => n.id === id);
    expect(at('germany')).toBeLessThan(at('berlin'));
    expect(at('berlin')).toBeLessThan(at('museum island'));
  });
});

describe('summarizeMindMaps', () => {
  it('counts each map and lists the newest first', () => {
    const study: MindMap = { ...travel, id: 'm2', title: 'Study', createdAt: 5 };
    const [first, second] = summarizeMindMaps([travel, study], nodes) as [
      MindMapSummary,
      MindMapSummary,
    ];
    expect(first.map.id).toBe('m2');
    expect(first.total).toBe(0);
    expect(second).toMatchObject({ branches: 2, total: 7, done: 2 });
  });
});

describe('cleanMindTitle', () => {
  it('trims and squashes spaces', () => {
    expect(cleanMindTitle('  Himachal   Pradesh ')).toBe('Himachal Pradesh');
  });
});
