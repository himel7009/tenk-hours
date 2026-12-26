import { describeDaysLeft, type DeadlineWords } from './deadline';
import { isWebUrl } from './library';
import { addDays, daysBetween, toDayKey, type DayKey } from './dates';
import { domainPlan, isPlannedOn, routineOf, type Routine, type Weekday } from './routine';
import type { TrackerKind } from './types';

/**
 * A to-do belongs to a domain, a skill (or habit or project), or neither
 * ("General"), and is planned for a day. One left undone moves itself to the
 * next day its domain or skill is on the routine, so nothing is lost and
 * nothing has to be copied by hand. Moving is worked out, never stored: the
 * to-do keeps the day it was first planned for, which is what the history
 * reads.
 */
export type TodoId = string;

export interface Todo {
  id: TodoId;
  title: string;
  done: boolean;
  createdAt: number;
  /** When it was ticked off. Null while open. */
  doneAt: number | null;
  /** At most one of these is set; neither means General. */
  domainId: string | null;
  skillId: string | null;
  /** The day it was planned for. */
  day: DayKey;
  /**
   * The day it must be done by, if any. Separate from `day`, which moves on
   * by itself; missing or null means no deadline.
   */
  deadline?: DayKey | null;
  /** A video or page to open for it (http or https only). Missing or '' is none. */
  url?: string;
  /**
   * The day it was picked to do first. Only that day counts: tomorrow starts
   * with a free choice and nothing has to be cleared.
   */
  focusDay?: DayKey | null;
}

/** How many open to-dos can be picked to do first; more would be no choice at all. */
export const FOCUS_MAX = 3;

/** Whether a to-do is among the ones to do first today. */
export const isFocus = (todo: Pick<Todo, 'focusDay'>, today: DayKey): boolean =>
  todo.focusDay === today;

/** Whether another to-do can still be picked to do first. */
export const canAddFocus = (
  todos: readonly Pick<Todo, 'focusDay' | 'done'>[],
  today: DayKey,
): boolean => todos.filter((todo) => !todo.done && isFocus(todo, today)).length < FOCUS_MAX;

export const TODO_TITLE_MAX = 200;
export const TODO_URL_MAX = 2000;

/**
 * A link as typed or pasted, ready to store: '' for none, null when it is not
 * a web link. "youtube.com/watch?v=..." gets https:// in front.
 */
export function cleanTodoUrl(value: string): string | null {
  const text = value.trim();
  if (text === '') return '';
  const url = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  return isWebUrl(url) && url.length <= TODO_URL_MAX && /^https?:\/\/[^/\s]+\.[^/\s]+/i.test(url)
    ? url
    : null;
}

/** The site a link points to, for its label: "youtube.com". */
export function linkSite(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Link';
  }
}

/** Trims and shortens a title, or null if nothing is left. */
export function cleanTodoTitle(value: string): string | null {
  const title = value.replace(/\s+/g, ' ').trim().slice(0, TODO_TITLE_MAX);
  return title === '' ? null : title;
}

/** What the planner needs to know about domains and trackers. */
export interface TodoContext {
  domains: readonly {
    id: string;
    name: string;
    icon: string;
    color: string;
    routineDays: readonly Weekday[];
  }[];
  skills: readonly {
    id: string;
    name: string;
    icon: string;
    color: string;
    kind: TrackerKind;
    domainId: string | null;
    routineDays: readonly Weekday[];
  }[];
}

export interface TodoTarget {
  /** "domain:<id>", "skill:<id>" or "general". */
  key: string;
  name: string;
  icon: string;
  color: string | null;
  routine: Routine;
  /** What it is, for grouping the picker. */
  kind: 'general' | 'domain' | TrackerKind;
}

export const GENERAL: TodoTarget = {
  key: 'general',
  name: 'General',
  icon: '📝',
  color: null,
  routine: [],
  kind: 'general',
};

/** The domain or skill a to-do belongs to. One whose target was deleted becomes General. */
export function targetOf(
  todo: Pick<Todo, 'domainId' | 'skillId'>,
  context: TodoContext,
): TodoTarget {
  if (todo.domainId) {
    const domain = context.domains.find((d) => d.id === todo.domainId);
    if (domain) {
      return {
        key: `domain:${domain.id}`,
        name: domain.name,
        icon: domain.icon,
        color: domain.color,
        routine: domainPlan(context.skills.filter((skill) => skill.domainId === domain.id)),
        kind: 'domain',
      };
    }
  }
  if (todo.skillId) {
    const skill = context.skills.find((s) => s.id === todo.skillId);
    if (skill) {
      return {
        key: `skill:${skill.id}`,
        name: skill.name,
        icon: skill.icon,
        color: skill.color,
        routine: routineOf(skill),
        kind: skill.kind,
      };
    }
  }
  return GENERAL;
}

/** How far ahead to look for a planned day, past any run of skipped ones. */
const LOOK_AHEAD_DAYS = 60;

/** The first day on or after `from` that the routine plans for. */
export function nextPlannedDay(routine: Routine, from: DayKey): DayKey {
  for (let step = 0; step < LOOK_AHEAD_DAYS; step += 1) {
    const day = addDays(from, step);
    if (isPlannedOn(routine, day)) return day;
  }
  return from;
}

/** The day a new to-do for this target lands on: today if it is planned, else its next working day. */
export function defaultTodoDay(target: TodoTarget, today: DayKey): DayKey {
  return nextPlannedDay(target.routine, today);
}

export interface PlannedTodo {
  todo: Todo;
  target: TodoTarget;
  /** The day it shows on now: its own day, or, if that passed undone, the next working day. */
  due: DayKey;
  /** Working days it was planned for and not done, so it moved on. */
  moved: number;
  /** The day it was done, in local time. */
  doneDay: DayKey | null;
  /** The day it was written down, in local time. */
  addedDay: DayKey;
  /**
   * Which day of its life it is on: 1 on the day it was added, counting
   * every calendar day since. A done one stops at the day it was done.
   */
  age: number;
  /**
   * Days from today (from the day it was done, once done) to its deadline:
   * 0 on the day, negative once passed. Null without a deadline.
   */
  daysLeft: number | null;
  /**
   * Days its place's routine plans from today (from the start, if it is
   * planned later) up to and including the deadline: how many sittings are
   * left. Null without a deadline, once done, or when every day is planned.
   */
  workingDaysLeft: number | null;
}

/** Days the target was planned for from `from` up to, not including, `to`. */
function plannedDaysBetween(routine: Routine, from: DayKey, to: DayKey): DayKey[] {
  const days: DayKey[] = [];
  for (let day = from; day < to; day = addDays(day, 1)) {
    if (isPlannedOn(routine, day)) days.push(day);
  }
  return days;
}

export function planTodo(todo: Todo, context: TodoContext, today: DayKey): PlannedTodo {
  const target = targetOf(todo, context);
  const doneDay = todo.done && todo.doneAt !== null ? toDayKey(new Date(todo.doneAt)) : null;
  const due = todo.done
    ? (doneDay ?? todo.day)
    : // Waiting for a routine day (written down on a day off): that day is worked
      // out afresh, so a changed routine moves it. General keeps its day.
      todo.day === today || (todo.day > today && target === GENERAL)
      ? todo.day
      : nextPlannedDay(target.routine, today);
  // Every working day between the plan and the day it shows on (or was done) was missed.
  const until = todo.done ? (doneDay ?? todo.day) : due;
  const moved = until > todo.day ? plannedDaysBetween(target.routine, todo.day, until).length : 0;
  const addedDay = toDayKey(new Date(todo.createdAt));
  const age = Math.max(1, daysBetween(addedDay, doneDay ?? today) + 1);
  const deadline = todo.deadline ?? null;
  const daysLeft = deadline === null ? null : daysBetween(doneDay ?? today, deadline);
  const everyDay =
    target === GENERAL ||
    [0, 1, 2, 3, 4, 5, 6].every((d) => isPlannedOn(target.routine, addDays(today, d)));
  const start = due > today ? due : today;
  const workingDaysLeft =
    deadline === null || todo.done || everyDay || deadline < start
      ? null
      : plannedDaysBetween(target.routine, start, addDays(deadline, 1)).length;
  return { todo, target, due, moved, doneDay, addedDay, age, daysLeft, workingDaysLeft };
}

export interface TodoBoard {
  /** Every to-do in `today`, in the same order. */
  todayItems: PlannedTodo[];
  /**
   * Today's list grouped by place. Within a place: least time to its
   * deadline first, none last, ties in the order added. Places are ordered
   * by their first (most pressing) to-do, the same way.
   */
  today: { target: TodoTarget; items: PlannedTodo[] }[];
  /** Open and due later, soonest first. */
  upcoming: PlannedTodo[];
  /** Done today. */
  doneToday: PlannedTodo[];
  openToday: number;
}

/**
 * The projects, skills and habits the routine plans for `today` that have
 * nothing on today's list: no open to-do showing today and none done today.
 * Kind order as in the picker, then the order given.
 */
export function unplannedToday(
  targets: readonly TodoTarget[],
  board: Pick<TodoBoard, 'today' | 'doneToday'>,
  today: DayKey,
): TodoTarget[] {
  const covered = new Set([
    ...board.today.map((group) => group.target.key),
    ...board.doneToday.map((item) => item.target.key),
  ]);
  return GROUPS.filter(({ kind }) => kind !== 'domain').flatMap(({ kind }) =>
    targets.filter(
      (target) =>
        target.kind === kind && !covered.has(target.key) && isPlannedOn(target.routine, today),
    ),
  );
}

/**
 * Places that may not take a new to-do: a skill, habit, project or domain
 * with an open to-do whose deadline has passed. Each maps to that to-do
 * (the most overdue one); it unblocks once it is done or deleted. General
 * is never blocked. Pass every open to-do (today's and the ones waiting for
 * their next routine day), since an overdue one may be off today's routine.
 */
export function overdueBlocks(items: readonly PlannedTodo[]): Map<string, PlannedTodo> {
  const blocks = new Map<string, PlannedTodo>();
  for (const item of items) {
    if (item.todo.done || item.target === GENERAL || item.daysLeft === null || item.daysLeft >= 0) {
      continue;
    }
    const current = blocks.get(item.target.key);
    if (!current || (current.daysLeft ?? 0) > item.daysLeft) blocks.set(item.target.key, item);
  }
  return blocks;
}

/** Least time to the deadline first, none last, ties in the order added. */
const byPressing = (a: PlannedTodo, b: PlannedTodo): number => {
  const left = a.daysLeft ?? Infinity;
  const right = b.daysLeft ?? Infinity;
  return left === right ? a.todo.createdAt - b.todo.createdAt : left < right ? -1 : 1;
};

export function buildTodoBoard(
  todos: readonly Todo[],
  context: TodoContext,
  today: DayKey,
): TodoBoard {
  const planned = todos.map((todo) => planTodo(todo, context, today));
  // Today's list: only what its place's routine brings to today (`due`, which
  // is already the next routine day for anything carried over). A deadline
  // never pulls a to-do onto a day off its routine; the user wants today to
  // match the routine exactly. Nearest deadline first; equal ones (and those
  // without) stay in the order they were added.
  const dueNow = planned.filter((p) => !p.todo.done && p.due <= today).sort(byPressing);
  const groups = new Map<string, { target: TodoTarget; items: PlannedTodo[] }>();
  for (const item of dueNow) {
    const group = groups.get(item.target.key) ?? { target: item.target, items: [] };
    group.items.push(item);
    groups.set(item.target.key, group);
  }
  // A place's to-dos stay together. Places come in the order of their most
  // pressing to-do (dueNow is sorted, and a Map keeps first-seen order), and
  // each keeps its own to-dos in that same order.
  const todayGroups = [...groups.values()];
  return {
    todayItems: todayGroups.flatMap((group) => group.items),
    today: todayGroups,
    upcoming: planned
      .filter((p) => !p.todo.done && !dueNow.includes(p))
      .sort((a, b) => a.due.localeCompare(b.due) || a.todo.createdAt - b.todo.createdAt),
    doneToday: planned
      .filter((p) => p.doneDay === today)
      .sort((a, b) => (b.todo.doneAt ?? 0) - (a.todo.doneAt ?? 0)),
    openToday: dueNow.length,
  };
}

export interface PlaceTodos {
  target: TodoTarget;
  /** Open ones by the day the routine brings them, soonest first. */
  open: { day: DayKey; items: PlannedTodo[] }[];
  openCount: number;
  /** Done ones, latest first. */
  done: PlannedTodo[];
}

/**
 * Every to-do of one skill, habit or project, for its own page: the same
 * to-dos as today's list, plus those waiting for a later routine day.
 */
export function buildPlaceTodos(
  todos: readonly Todo[],
  context: TodoContext,
  today: DayKey,
  targetKey: string,
): PlaceTodos {
  const planned = todos
    .map((todo) => planTodo(todo, context, today))
    .filter((p) => p.target.key === targetKey);
  const open = planned.filter((p) => !p.todo.done).sort(byPressing);
  const days = [...new Set(open.map((p) => p.due))].sort();
  return {
    target: todoTargets(context).find((target) => target.key === targetKey) ?? GENERAL,
    open: days.map((day) => ({ day, items: open.filter((p) => p.due === day) })),
    openCount: open.length,
    done: planned
      .filter((p) => p.todo.done)
      .sort((a, b) => (b.todo.doneAt ?? 0) - (a.todo.doneAt ?? 0)),
  };
}

export interface TodoHistoryDay {
  day: DayKey;
  done: PlannedTodo[];
  /** Planned for this working day and left undone, so they moved on. */
  movedOn: PlannedTodo[];
}

/**
 * What happened to the to-dos day by day, newest first: what was done, and
 * what was planned but carried to the next working day. `targetKey` keeps
 * one domain or skill.
 */
export function buildTodoHistory(
  todos: readonly Todo[],
  context: TodoContext,
  today: DayKey,
  options: { days?: number; targetKey?: string } = {},
): TodoHistoryDay[] {
  const span = options.days ?? 30;
  const planned = todos
    .map((todo) => planTodo(todo, context, today))
    .filter((p) => !options.targetKey || p.target.key === options.targetKey);
  const history: TodoHistoryDay[] = [];
  for (let back = 0; back < span; back += 1) {
    const day = addDays(today, -back);
    const done = planned.filter((p) => p.doneDay === day);
    // Missed on a past working day of its target, between its plan and its finish.
    const movedOn =
      day >= today
        ? []
        : planned.filter((p) => {
            const end = p.doneDay ?? p.due;
            return p.todo.day <= day && day < end && isPlannedOn(p.target.routine, day);
          });
    if (done.length > 0 || movedOn.length > 0) history.push({ day, done, movedOn });
  }
  return history;
}

/**
 * The places offered for a new to-do: General and every skill, habit and
 * project. Domains are left out on purpose: a to-do is for one skill, and
 * the skill still follows its domain's days. `keep` adds back the place an
 * existing to-do already has, such as a domain, so editing never moves it.
 */
export function todoTargets(context: TodoContext, keep?: TodoTarget): TodoTarget[] {
  const targets = [
    GENERAL,
    ...context.skills.map((skill) => targetOf({ domainId: null, skillId: skill.id }, context)),
  ];
  return keep && !targets.some((target) => target.key === keep.key) ? [...targets, keep] : targets;
}

export interface TodoTargetGroup {
  label: string;
  targets: TodoTarget[];
  /** The group of everything the routine does not plan for that day. */
  offRoutine?: boolean;
}

const GROUPS: { kind: TodoTarget['kind']; label: string }[] = [
  { kind: 'project', label: 'Projects' },
  { kind: 'skill', label: 'Skills' },
  { kind: 'habit', label: 'Habits' },
  // Only a to-do made before domains left the list can still point at one.
  { kind: 'domain', label: 'Groups' },
];

/**
 * The picker's groups, General left out. First the projects, skills and
 * habits the routine plans for `day` (skills in a domain included), then
 * every other one under "Not on this day's routine", so anything can still
 * be picked: a to-do keeps the day it is given whatever the routine says.
 * Domains are offered only as `keepKey` (the place a to-do already has).
 * Empty groups are dropped.
 */
export function groupTodoTargets(
  targets: readonly TodoTarget[],
  day: DayKey,
  keepKey?: string,
): TodoTargetGroup[] {
  const offered = targets.filter(
    (target) => target.kind !== 'general' && (target.kind !== 'domain' || target.key === keepKey),
  );
  const onDay = (target: TodoTarget) => isPlannedOn(target.routine, day);
  const planned = GROUPS.map(({ kind, label }) => ({
    label,
    targets: offered.filter((target) => target.kind === kind && onDay(target)),
  }));
  const rest = GROUPS.flatMap(({ kind }) =>
    offered.filter((target) => target.kind === kind && !onDay(target)),
  );
  return [
    ...planned,
    { label: "Not on this day's routine", targets: rest, offRoutine: true },
  ].filter((group) => group.targets.length > 0);
}

/** Whether a to-do can be planned under `target` on `day`. General always can. */
export function isTargetOpenOn(target: TodoTarget, day: DayKey): boolean {
  return target === GENERAL || isPlannedOn(target.routine, day);
}

const KIND_NAMES: Record<TodoTarget['kind'], string> = {
  general: '',
  domain: 'Group',
  skill: 'Skill',
  habit: 'Habit',
  project: 'Project',
};

/** "Skill", "Habit", "Project" or "Group"; empty for General. */
export function targetKindName(target: TodoTarget): string {
  return KIND_NAMES[target.kind];
}

/**
 * The deadline in words, or null without one (see `describeDaysLeft`).
 */
export function describeDeadline(
  item: Pick<PlannedTodo, 'daysLeft'> & { todo: Pick<Todo, 'done'> },
): DeadlineWords | null {
  return describeDaysLeft(item.daysLeft, item.todo.done);
}
