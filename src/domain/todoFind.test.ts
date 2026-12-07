import { describe, expect, it } from 'vitest';
import {
  countByPlace,
  deadlineBucket,
  filterTodos,
  groupByDeadline,
  matchesTodo,
} from './todoFind';
import { GENERAL, type PlannedTodo, type TodoTarget } from './todos';

const chess: TodoTarget = {
  key: 'skill:chess',
  name: 'Chess',
  icon: '♟️',
  color: 'moss',
  routine: [],
  kind: 'habit',
};

let n = 0;
const item = (
  title: string,
  target: TodoTarget,
  daysLeft: number | null = null,
  url = '',
): PlannedTodo => ({
  todo: {
    id: `t${(n += 1)}`,
    title,
    done: false,
    createdAt: n,
    doneAt: null,
    domainId: null,
    skillId: target === GENERAL ? null : 'chess',
    day: '2026-12-07',
    deadline: null,
    url,
  },
  target,
  due: '2026-12-07',
  moved: 0,
  doneDay: null,
  addedDay: '2026-12-07',
  age: 1,
  daysLeft,
  workingDaysLeft: null,
});

describe('matchesTodo', () => {
  const openings = item('Study the Sicilian opening', chess, null, 'https://youtu.be/abc');

  it('matches everything on an empty query', () => {
    expect(matchesTodo(openings, '   ')).toBe(true);
  });

  it('needs every word, in any order and case', () => {
    expect(matchesTodo(openings, 'opening SICILIAN')).toBe(true);
    expect(matchesTodo(openings, 'sicilian endgame')).toBe(false);
  });

  it('also looks at the place name and the link site', () => {
    expect(matchesTodo(openings, 'chess')).toBe(true);
    expect(matchesTodo(openings, 'youtu')).toBe(true);
  });

  it('ignores accents', () => {
    expect(matchesTodo(item('Read Café notes', GENERAL), 'cafe')).toBe(true);
  });
});

describe('filterTodos and countByPlace', () => {
  const items = [
    item('Watch it', GENERAL),
    item('Practice tactics', chess),
    item('Tactics', GENERAL),
  ];

  it('keeps one place, order intact', () => {
    expect(filterTodos(items, { query: '', placeKey: 'general' }).map((i) => i.todo.title)).toEqual(
      ['Watch it', 'Tactics'],
    );
  });

  it('combines the search with the place', () => {
    expect(
      filterTodos(items, { query: 'tactics', placeKey: chess.key }).map((i) => i.todo.title),
    ).toEqual(['Practice tactics']);
  });

  it('counts each place in first-seen order', () => {
    expect(countByPlace(items).map((p) => [p.target.name, p.count])).toEqual([
      ['General', 2],
      ['Chess', 1],
    ]);
  });
});

describe('groupByDeadline', () => {
  it('puts each to-do in its bucket', () => {
    expect(deadlineBucket({ daysLeft: -3 })).toBe('overdue');
    expect(deadlineBucket({ daysLeft: 0 })).toBe('today');
    expect(deadlineBucket({ daysLeft: 2 })).toBe('soon');
    expect(deadlineBucket({ daysLeft: 3 })).toBe('later');
    expect(deadlineBucket({ daysLeft: null })).toBe('none');
  });

  it('orders sections by urgency and drops empty ones', () => {
    const sections = groupByDeadline([
      item('a', GENERAL, null),
      item('b', chess, -1),
      item('c', GENERAL, 40),
      item('d', chess, -6),
    ]);
    expect(sections.map((s) => [s.bucket, s.items.map((i) => i.todo.title)])).toEqual([
      ['overdue', ['b', 'd']],
      ['later', ['c']],
      ['none', ['a']],
    ]);
  });
});
