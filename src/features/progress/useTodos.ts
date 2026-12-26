import { useMemo } from 'react';
import {
  buildTodoBoard,
  buildTodoHistory,
  buildPlaceTodos,
  todoTargets,
  type PlaceTodos,
  type TodoBoard,
  type TodoContext,
  type TodoHistoryDay,
  type TodoTarget,
} from '../../domain/todos';
import { useTrackerStore } from '../../store/trackerStore';
import { useToday } from './useNow';

/** Domains and trackers, as the to-do planner sees them. */
export function useTodoContext(): TodoContext {
  const domains = useTrackerStore((state) => state.domains);
  const skills = useTrackerStore((state) => state.skills);
  return useMemo(() => ({ domains, skills }), [domains, skills]);
}

/** Today's to-dos by domain and skill, what comes later, and what was done today. */
export function useTodoBoard(): TodoBoard {
  const todos = useTrackerStore((state) => state.todos);
  const context = useTodoContext();
  const today = useToday();
  return useMemo(() => buildTodoBoard(todos, context, today), [todos, context, today]);
}

/** Every to-do of one place, by the day the routine brings it. */
export function usePlaceTodos(targetKey: string): PlaceTodos {
  const todos = useTrackerStore((state) => state.todos);
  const context = useTodoContext();
  const today = useToday();
  return useMemo(
    () => buildPlaceTodos(todos, context, today, targetKey),
    [todos, context, today, targetKey],
  );
}

export function useTodoHistory(targetKey: string | undefined, days = 30): TodoHistoryDay[] {
  const todos = useTrackerStore((state) => state.todos);
  const context = useTodoContext();
  const today = useToday();
  return useMemo(
    () => buildTodoHistory(todos, context, today, { targetKey, days }),
    [todos, context, today, targetKey, days],
  );
}

export function useTodoTargets(keep?: TodoTarget): TodoTarget[] {
  const context = useTodoContext();
  return useMemo(() => todoTargets(context, keep), [context, keep]);
}
