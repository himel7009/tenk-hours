import { useId, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { Button } from '../../components/Button';
import { LinkIcon } from '../../components/LinkIcon';
import { daysBetween, type DayKey } from '../../domain/dates';
import {
  cleanTodoUrl,
  GENERAL,
  TODO_TITLE_MAX,
  type PlannedTodo,
  type TodoTarget,
} from '../../domain/todos';
import { useTrackerStore } from '../../store/trackerStore';
import { useToday } from '../progress/useNow';
import { DeadlinePicker } from './DeadlinePicker';
import { placeOf, shortDay } from './todoPlace';
import styles from './TodoList.module.css';

/** "7 days after", "the same day": the deadline counted from the planned day. */
function daysFromNow(deadline: DayKey, from: DayKey): string {
  const days = daysBetween(from, deadline);
  if (days <= 0) return 'the same day';
  return `${days} day${days === 1 ? '' : 's'} after`;
}

/** Writes down a to-do for one place, with an optional deadline and link. */
export function TodoAddForm({
  target,
  day,
  blocker,
  onOpenBlocker,
  picker,
  inputRef,
}: {
  target: TodoTarget;
  /** The day it is for: today, or the place's next routine day. */
  day: DayKey;
  /** An overdue to-do of this place, which takes no new one until it is cleared. */
  blocker?: PlannedTodo;
  onOpenBlocker: (item: PlannedTodo) => void;
  /** Chooses the place. Left out where the page already says which it is. */
  picker?: ReactNode;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const id = useId();
  const today = useToday();
  const addTodo = useTrackerStore((state) => state.addTodo);
  const [draft, setDraft] = useState('');
  const [deadline, setDeadline] = useState<DayKey | null>(null);
  // Null while the link box is closed.
  const [link, setLink] = useState<string | null>(null);
  const [linkError, setLinkError] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // A deadline before the planned day moves up to it.
    const due = deadline !== null && deadline < day ? day : deadline;
    const url = cleanTodoUrl(link ?? '');
    if (url === null) {
      setLinkError(true);
      return;
    }
    if (blocker) return;
    if (addTodo(draft, { ...placeOf(target), day }, { deadline: due, url })) {
      setDraft('');
      setDeadline(null);
      setLink(null);
      setLinkError(false);
    }
  };

  return (
    <form className={styles.add} onSubmit={submit} noValidate>
      <label htmlFor={`${id}-new`} className="visually-hidden">
        New to-do
      </label>
      <input
        id={`${id}-new`}
        ref={inputRef}
        className={styles.input}
        value={draft}
        maxLength={TODO_TITLE_MAX}
        placeholder="Solve 5 loop problems"
        autoComplete="off"
        onChange={(event) => setDraft(event.target.value)}
      />
      {link !== null && (
        <div className={styles.linkRow}>
          <label htmlFor={`${id}-link`} className="visually-hidden">
            Link
          </label>
          <input
            id={`${id}-link`}
            type="url"
            inputMode="url"
            className={styles.input}
            value={link}
            placeholder="Paste a link to a video or page"
            autoComplete="off"
            aria-invalid={linkError || undefined}
            aria-describedby={linkError ? `${id}-error` : undefined}
            onChange={(event) => {
              setLink(event.target.value);
              setLinkError(false);
            }}
          />
          <Button
            size="sm"
            variant="quiet"
            aria-label="Remove the link"
            onClick={() => {
              setLink(null);
              setLinkError(false);
            }}
          >
            ✕
          </Button>
        </div>
      )}
      {linkError && (
        <p id={`${id}-error`} className={styles.linkError} role="alert">
          That is not a web link. Paste one that starts with https://, or remove it.
        </p>
      )}
      <div className={styles.addRow}>
        {picker}
        <DeadlinePicker value={deadline} onChange={setDeadline} from={day} />
        {link === null && (
          <Button
            size="sm"
            variant="quiet"
            className={styles.deadlineOff}
            aria-label="Add a link"
            onClick={() => setLink('')}
          >
            <LinkIcon /> Link
          </Button>
        )}
        <Button type="submit" size="sm" disabled={draft.trim() === '' || Boolean(blocker)}>
          Add
        </Button>
      </div>
      {blocker ? (
        <p className={styles.blocked} role="status">
          {target.name} has an overdue to-do, “{blocker.todo.title}”. Tick it off, delete it or give
          it a later deadline before adding another here.{' '}
          <button
            type="button"
            className={styles.blockedOpen}
            onClick={() => onOpenBlocker(blocker)}
          >
            Open it
          </button>
        </p>
      ) : (
        <p className={styles.addHint}>
          {day === today ? 'For today' : `For ${shortDay(day)}, its next routine day`}
          {!picker || target === GENERAL ? '' : `, under ${target.name}`}
          {deadline === null
            ? ', no deadline'
            : `, due ${shortDay(deadline)} (${daysFromNow(deadline, day)})`}
          .{' '}
          {day === today
            ? 'Not done today, it comes back on its next routine day until you tick it off.'
            : 'Change the routine and it moves with it.'}
        </p>
      )}
    </form>
  );
}
