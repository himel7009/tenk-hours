import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { LinkIcon } from '../../components/LinkIcon';
import {
  canAddFocus,
  describeDeadline,
  FOCUS_MAX,
  isFocus,
  linkSite,
  targetKindName,
  type PlannedTodo,
  type TodoTarget,
} from '../../domain/todos';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { useToday } from '../progress/useNow';
import { shortDay } from './todoPlace';
import styles from './TodoList.module.css';

/** A section that starts closed, such as what is done. */
export function Fold({
  label,
  count,
  open,
  onToggle,
  children,
}: {
  label: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={styles.fold}>
      <button type="button" className={styles.foldToggle} aria-expanded={open} onClick={onToggle}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
        {label} <span className="tabular">{count}</span>
      </button>
      {open && children}
    </div>
  );
}

export function TodoItem({
  item,
  onEdit,
  showWhen = false,
  showPlace = false,
  placeTag = false,
  canFocus = !showWhen,
}: {
  item: PlannedTodo;
  onEdit: () => void;
  showWhen?: boolean;
  showPlace?: boolean;
  /** Names its skill, habit or project above the title, linked to its page. */
  placeTag?: boolean;
  /** Offers the Do first star. One waiting for a later day cannot be first today. */
  canFocus?: boolean;
}) {
  const toggleTodo = useTrackerStore((state) => state.toggleTodo);
  const deleteTodo = useTrackerStore((state) => state.deleteTodo);
  const { todo, target, due, addedDay, age, workingDaysLeft } = item;
  const deadline = describeDeadline(item);
  const today = useToday();
  const setTodoFocus = useTrackerStore((state) => state.setTodoFocus);
  const roomFirst = useTrackerStore((state) => canAddFocus(state.todos, today));
  const toast = useToastStore((state) => state.show);
  const first = isFocus(todo, today);
  const toggleFirst = () => {
    if (first) setTodoFocus(todo.id, null);
    else if (roomFirst) setTodoFocus(todo.id, today);
    else
      toast(`You already have ${FOCUS_MAX} to do first. Finish one, or press its star to swap it.`);
  };
  const place = `${target.icon} ${target.name}${
    targetKindName(target) ? ` (${targetKindName(target).toLowerCase()})` : ''
  }`;
  // Only when it was written down: no counting of days or moves, which
  // reads as pressure.
  const life = todo.done
    ? age === 1
      ? 'Done the day it was added'
      : `Done, added ${shortDay(addedDay)}`
    : addedDay === today
      ? 'Added today'
      : `Added ${shortDay(addedDay)}`;

  return (
    <li className={styles.item} data-done={todo.done} data-color={target.color ?? undefined}>
      <label className={styles.check}>
        <input type="checkbox" checked={todo.done} onChange={() => toggleTodo(todo.id)} />
        <span className="visually-hidden">
          {todo.done ? 'Mark as not done' : 'Mark as done'}: {todo.title}
        </span>
      </label>
      <div className={styles.body}>
        {placeTag && <PlaceTag target={target} />}
        <button
          type="button"
          className={styles.text}
          onClick={onEdit}
          aria-label={`Edit ${todo.title}`}
          title="Edit it or move it to another skill"
        >
          <span>{todo.title}</span>
          {deadline && (
            <span className={styles.deadline} data-tone={deadline.tone}>
              {/* Calendar days first, then how many of them are its routine days
                  (today included), so "13 days left" and "8 on your routine"
                  are never mistaken for each other. */}
              {deadline.text}
              {workingDaysLeft !== null &&
                (item.daysLeft ?? 0) > 1 &&
                ` (${workingDaysLeft} on your routine)`}
              {!todo.done &&
                todo.deadline &&
                // "Due tomorrow" and "Overdue" already say it is a due date.
                `, ${/due/i.test(deadline.text) ? '' : 'due '}${shortDay(todo.deadline)}`}
            </span>
          )}
          <span className={styles.meta}>
            {showWhen && `${shortDay(due)}, ${place}. `}
            {showPlace && `${place}. `}
            <span className={styles.age}>{life}</span>
          </span>
        </button>
      </div>
      {todo.url && (
        <a
          className={styles.link}
          href={todo.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open the link for ${todo.title}, ${linkSite(todo.url)}, in a new tab`}
          title={todo.url}
        >
          <LinkIcon /> {linkSite(todo.url)}
        </a>
      )}
      {!todo.done && canFocus && (
        <button
          type="button"
          className={styles.star}
          aria-pressed={first}
          onClick={toggleFirst}
          aria-label={`Do first: ${todo.title}`}
          title={first ? 'No longer first' : 'Do first today'}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" />
          </svg>
        </button>
      )}
      <button
        type="button"
        className={styles.remove}
        onClick={() => deleteTodo(todo.id)}
        aria-label={`Delete ${todo.title}`}
        title="Delete"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </li>
  );
}

/** The skill, habit or project a to-do belongs to; opens its page. */
export function PlaceTag({ target }: { target: TodoTarget }) {
  const label = (
    <>
      <span aria-hidden="true">{target.icon}</span> {target.name}
      {targetKindName(target) && <span className={styles.kind}>{targetKindName(target)}</span>}
    </>
  );
  return target.key.startsWith('skill:') ? (
    <Link className={styles.placeTag} to={`/skills/${target.key.slice('skill:'.length)}`}>
      {label}
    </Link>
  ) : (
    <span className={styles.placeTag}>{label}</span>
  );
}
