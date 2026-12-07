import { DEADLINE_SOON_DAYS } from './deadline';
import { linkSite, type PlannedTodo, type TodoTarget } from './todos';

/**
 * Finding a to-do in a long day: a search over titles, places and links, a
 * filter to one place, and an alternative grouping by deadline. Nothing
 * here is stored; it only narrows and regroups what the board already holds.
 */

/** How today's list is grouped: by its place (the default) or by deadline. */
export type TodoView = 'place' | 'deadline';

/** Lowercase, accents dropped, spaces collapsed, for forgiving matching. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * True when every word of the query appears in the to-do's title, its
 * place's name or its link's site. An empty query matches everything.
 */
export function matchesTodo(item: PlannedTodo, query: string): boolean {
  const words = fold(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fold(
    [item.todo.title, item.target.name, item.todo.url ? linkSite(item.todo.url) : ''].join(' '),
  );
  return words.every((word) => haystack.includes(word));
}

export interface TodoFilter {
  query: string;
  /** A place's key, or null for every place. */
  placeKey: string | null;
}

/** The items that pass the search and the place filter, order kept. */
export function filterTodos(items: readonly PlannedTodo[], filter: TodoFilter): PlannedTodo[] {
  return items.filter(
    (item) =>
      (filter.placeKey === null || item.target.key === filter.placeKey) &&
      matchesTodo(item, filter.query),
  );
}

export interface PlaceCount {
  target: TodoTarget;
  count: number;
}

/** Each place on the list with how many to-dos it has there, in list order. */
export function countByPlace(items: readonly PlannedTodo[]): PlaceCount[] {
  const counts = new Map<string, PlaceCount>();
  for (const item of items) {
    const entry = counts.get(item.target.key) ?? { target: item.target, count: 0 };
    entry.count += 1;
    counts.set(item.target.key, entry);
  }
  return [...counts.values()];
}

export type DeadlineBucket = 'overdue' | 'today' | 'soon' | 'later' | 'none';

export interface DeadlineSection {
  bucket: DeadlineBucket;
  label: string;
  items: PlannedTodo[];
}

const BUCKETS: { bucket: DeadlineBucket; label: string }[] = [
  { bucket: 'overdue', label: 'Past its deadline' },
  { bucket: 'today', label: 'Due today' },
  { bucket: 'soon', label: 'Due in the next few days' },
  { bucket: 'later', label: 'Due later' },
  { bucket: 'none', label: 'No deadline' },
];

export function deadlineBucket(item: Pick<PlannedTodo, 'daysLeft'>): DeadlineBucket {
  const { daysLeft } = item;
  if (daysLeft === null) return 'none';
  if (daysLeft < 0) return 'overdue';
  if (daysLeft === 0) return 'today';
  if (daysLeft <= DEADLINE_SOON_DAYS) return 'soon';
  return 'later';
}

/**
 * The items by how close their deadline is, most pressing first. Empty
 * sections are left out; items keep their order within a section.
 */
export function groupByDeadline(items: readonly PlannedTodo[]): DeadlineSection[] {
  return BUCKETS.map(({ bucket, label }) => ({
    bucket,
    label,
    items: items.filter((item) => deadlineBucket(item) === bucket),
  })).filter((section) => section.items.length > 0);
}
