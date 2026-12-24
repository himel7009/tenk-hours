import { Link } from 'react-router';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import { LinkIcon } from '../../components/LinkIcon';
import {
  canAddFocus,
  FOCUS_MAX,
  GENERAL,
  groupTodoTargets,
  isFocus,
  unplannedToday,
  overdueBlocks,
  cleanTodoUrl,
  describeDeadline,
  linkSite,
  targetKindName,
  TODO_TITLE_MAX,
  type PlannedTodo,
  type TodoBoard,
  type TodoTarget,
} from '../../domain/todos';
import { daysBetween, type DayKey } from '../../domain/dates';
import { countByPlace, filterTodos, groupByDeadline, type TodoView } from '../../domain/todoFind';
import { usePersistentState } from '../../components/usePersistentState';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { useToday } from '../progress/useNow';
import { useTodoBoard, useTodoTargets } from '../progress/useTodos';
import { placeOf, shortDay } from './todoPlace';
import { DeadlinePicker } from './DeadlinePicker';
import { TodoEditDialog } from './TodoEditDialog';
import { TodoHistoryDialog } from './TodoHistoryDialog';
import styles from './TodoList.module.css';

/** "7 days after", "the same day": the deadline counted from the planned day. */
function daysFromNow(deadline: DayKey, from: DayKey): string {
  const days = daysBetween(from, deadline);
  if (days <= 0) return 'the same day';
  return `${days} day${days === 1 ? '' : 's'} after`;
}

/**
 * Today's to-dos, by the domain or skill they belong to. One left undone
 * moves on by itself to the next working day of its domain or skill.
 */
export function TodoList() {
  const today = useToday();
  const board = useTodoBoard();
  const targets = useTodoTargets();
  const addTodo = useTrackerStore((state) => state.addTodo);

  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [targetKey, setTargetKey] = useState(GENERAL.key);
  const [deadline, setDeadline] = useState<DayKey | null>(null);
  // Null while the link box is closed.
  const [link, setLink] = useState<string | null>(null);
  const [linkError, setLinkError] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [editing, setEditing] = useState<PlannedTodo | null>(null);
  const [history, setHistory] = useState(false);
  // Finding a to-do in a long day: search, one place, by place or deadline.
  const [query, setQuery] = useState('');
  const [placeKey, setPlaceKey] = useState<string | null>(null);
  const [view, setView] = usePersistentState<TodoView>('tenk.todoView', 'place');
  // Folded sections, by key, joined with spaces (keys never hold one).
  const [foldedText, setFoldedText] = usePersistentState<string>('tenk.todoFolded', '');
  const folded = new Set(foldedText.split(' ').filter(Boolean));
  const setFolded = (keys: Set<string>) => setFoldedText([...keys].join(' '));

  // New to-dos are for today; one not done comes back on its next routine day.
  const day = today;
  const target = targets.find((t) => t.key === targetKey) ?? GENERAL;
  // A place with an overdue to-do takes no new one until that is cleared.
  const blocks = overdueBlocks([...board.todayItems, ...board.upcoming]);
  const blocker = blocks.get(target.key);
  const groups = groupTodoTargets(targets, day);
  // A quiet reminder of what today's routine holds with no to-do yet.
  const unplanned = unplannedToday(targets, board, today);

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
    <section className={styles.card} aria-labelledby="todo-title">
      <div className={styles.head}>
        <h2 id="todo-title" className={styles.title}>
          To-do
        </h2>
        <p className={`tabular ${styles.count}`}>
          {board.openToday > 0
            ? `${board.openToday} left today`
            : board.doneToday.length > 0
              ? 'All done for today'
              : ''}
        </p>
        <Button size="sm" variant="quiet" onClick={() => setHistory(true)}>
          History
        </Button>
      </div>

      <form className={styles.add} onSubmit={submit} noValidate>
        <label htmlFor="todo-new" className="visually-hidden">
          New to-do
        </label>
        <input
          id="todo-new"
          ref={input}
          className={styles.input}
          value={draft}
          maxLength={TODO_TITLE_MAX}
          placeholder="Solve 5 loop problems"
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
        />
        {link !== null && (
          <div className={styles.linkRow}>
            <label htmlFor="todo-link" className="visually-hidden">
              Link
            </label>
            <input
              id="todo-link"
              type="url"
              inputMode="url"
              className={styles.input}
              value={link}
              placeholder="Paste a link to a video or page"
              autoComplete="off"
              aria-invalid={linkError || undefined}
              aria-describedby={linkError ? 'todo-link-error' : undefined}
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
          <p id="todo-link-error" className={styles.linkError} role="alert">
            That is not a web link. Paste one that starts with https://, or remove it.
          </p>
        )}
        <div className={styles.addRow}>
          <label className={styles.place}>
            <span className="visually-hidden">To-do belongs to</span>
            <select value={target.key} onChange={(event) => setTargetKey(event.target.value)}>
              <option value={GENERAL.key}>📝 General</option>
              {groups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.targets.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.icon} {t.name}
                      {group.offRoutine ? ` (${targetKindName(t).toLowerCase()})` : ''}
                      {blocks.has(t.key) ? ', overdue to-do' : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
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
            {target.name} has an overdue to-do, “{blocker.todo.title}”. Tick it off, delete it or
            give it a later deadline before adding another here.{' '}
            <button
              type="button"
              className={styles.blockedOpen}
              onClick={() => setEditing(blocker)}
            >
              Open it
            </button>
          </p>
        ) : (
          <p className={styles.addHint}>
            For today
            {target === GENERAL ? '' : `, under ${target.name}`}
            {deadline === null
              ? ', no deadline'
              : `, due ${shortDay(deadline)} (${daysFromNow(deadline, day)})`}
            . Not done today, it comes back on its next routine day until you tick it off.
          </p>
        )}
      </form>

      {board.today.length === 0 ? (
        <p className={styles.empty}>
          {board.doneToday.length > 0
            ? 'Everything for today is done.'
            : 'Nothing for today. Write down what you want to get done, and pick its skill.'}
        </p>
      ) : (
        <TodayView
          board={board}
          today={today}
          query={query}
          onQuery={setQuery}
          placeKey={placeKey}
          onPlace={setPlaceKey}
          view={view}
          onView={setView}
          folded={folded}
          onFolded={setFolded}
          onEdit={setEditing}
        />
      )}

      {unplanned.length > 0 && (
        <p className={styles.unplanned}>
          On your routine with nothing planned:{' '}
          {unplanned.map((t, i) => (
            <span key={t.key}>
              {i > 0 && ', '}
              <button
                type="button"
                className={styles.unplannedName}
                title={`Write a to-do for ${t.name}`}
                onClick={() => {
                  setTargetKey(t.key);
                  input.current?.focus();
                }}
              >
                <span aria-hidden="true">{t.icon}</span> {t.name}
              </button>
            </span>
          ))}
        </p>
      )}

      {board.doneToday.length > 0 && (
        <Fold
          label="Done today"
          count={board.doneToday.length}
          open={showDone}
          onToggle={() => setShowDone(!showDone)}
        >
          <ul className={styles.items}>
            {board.doneToday.map((item) => (
              <TodoItem key={item.todo.id} item={item} onEdit={() => setEditing(item)} showPlace />
            ))}
          </ul>
        </Fold>
      )}

      {editing && <TodoEditDialog item={editing} onClose={() => setEditing(null)} />}
      {history && <TodoHistoryDialog onClose={() => setHistory(false)} />}
    </section>
  );
}

interface Section {
  key: string;
  head: ReactNode;
  /** Its place's colour, for the mark beside the head. */
  color?: string;
  items: PlannedTodo[];
  /** Name each to-do's place above its title (when sections are not places). */
  placeTags?: boolean;
  showWhen?: boolean;
}

/**
 * Today's list with ways to find a to-do in it: a search (titles, places and
 * link sites), a filter to one place, grouping by place or by deadline, and
 * sections that fold away. While searching, open to-dos waiting for a later
 * routine day are listed too, so nothing written down is out of reach.
 */
function TodayView({
  board,
  today,
  query,
  onQuery,
  placeKey,
  onPlace,
  view,
  onView,
  folded,
  onFolded,
  onEdit,
}: {
  board: TodoBoard;
  today: DayKey;
  query: string;
  onQuery: (query: string) => void;
  placeKey: string | null;
  onPlace: (key: string | null) => void;
  view: TodoView;
  onView: (view: TodoView) => void;
  folded: Set<string>;
  onFolded: (keys: Set<string>) => void;
  onEdit: (item: PlannedTodo) => void;
}) {
  const total = board.todayItems.length;
  const places = countByPlace(board.todayItems);
  // A filter to a place that has since emptied falls back to every place.
  const place = places.some((p) => p.target.key === placeKey) ? placeKey : null;
  const searching = query.trim() !== '';
  const finding = searching || place !== null;
  const filter = { query, placeKey: place };
  const shown = new Set(filterTodos(board.todayItems, filter));
  const later = searching ? filterTodos(board.upcoming, filter) : [];
  // Long lists get the finding tools; a short one is easy to read as it is.
  const tools = total + board.upcoming.length > 4;

  // The few picked to do first lead the list, and are not repeated below.
  const first = board.todayItems.filter((item) => shown.has(item) && isFocus(item.todo, today));
  const rest = new Set([...shown].filter((item) => !first.includes(item)));

  const sections: Section[] =
    view === 'deadline'
      ? groupByDeadline(board.todayItems.filter((item) => rest.has(item))).map((section) => ({
          key: `due:${section.bucket}`,
          head: (
            <span className={styles.sectionName} data-bucket={section.bucket}>
              {section.label}
            </span>
          ),
          items: section.items,
          placeTags: true,
        }))
      : board.today
          .map(({ target, items }) => ({
            key: target.key,
            head: <PlaceTag target={target} />,
            color: target.color ?? undefined,
            items: items.filter((item) => rest.has(item)),
          }))
          .filter((section) => section.items.length > 0);
  if (first.length > 0) {
    sections.unshift({
      key: 'first',
      head: <span className={`${styles.sectionName} ${styles.firstName}`}>Do first</span>,
      items: first,
      placeTags: true,
    });
  }
  if (later.length > 0) {
    sections.push({
      key: 'later',
      head: <span className={styles.sectionName}>On a later routine day</span>,
      items: later,
      showWhen: true,
    });
  }

  // Searching opens every section, so a match is never hidden in a fold.
  const isFolded = (key: string) => !finding && folded.has(key);
  const anyOpen = sections.some((section) => !folded.has(section.key));
  const toggle = (key: string) => {
    const next = new Set(folded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onFolded(next);
  };
  const foldAll = () => {
    const next = new Set(folded);
    for (const section of sections) {
      if (anyOpen) next.add(section.key);
      else next.delete(section.key);
    }
    onFolded(next);
  };
  const matches = shown.size + later.length;

  return (
    <>
      {tools && (
        <div className={styles.finder}>
          <div className={styles.finderRow}>
            <label className={styles.search}>
              <span className="visually-hidden">Find a to-do</span>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5 14 14" />
              </svg>
              <input
                type="search"
                value={query}
                placeholder="Find a to-do"
                autoComplete="off"
                onChange={(event) => onQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') onQuery('');
                }}
              />
            </label>
            <div className={styles.views} role="group" aria-label="Group to-dos">
              {(
                [
                  ['place', 'By place'],
                  ['deadline', 'By deadline'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={styles.view}
                  aria-pressed={view === value}
                  onClick={() => onView(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            {!finding && sections.length > 1 && (
              <button type="button" className={styles.foldAll} onClick={foldAll}>
                {anyOpen ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>
          {places.length > 1 && (
            <div className={styles.chips} role="group" aria-label="Show one place">
              <button
                type="button"
                className={styles.chip}
                aria-pressed={place === null}
                onClick={() => onPlace(null)}
              >
                All <span className="tabular">{total}</span>
              </button>
              {places.map(({ target, count }) => (
                <button
                  key={target.key}
                  type="button"
                  className={styles.chip}
                  data-color={target.color ?? undefined}
                  aria-pressed={place === target.key}
                  onClick={() => onPlace(place === target.key ? null : target.key)}
                >
                  <span aria-hidden="true">{target.icon}</span> {target.name}{' '}
                  <span className="tabular">{count}</span>
                </button>
              ))}
            </div>
          )}
          {finding && (
            <p className={`tabular ${styles.findStatus}`} role="status">
              {matches === 0
                ? searching
                  ? `No to-do matches “${query.trim()}”.`
                  : 'Nothing here.'
                : `${matches} found`}{' '}
              <button
                type="button"
                className={styles.blockedOpen}
                onClick={() => {
                  onQuery('');
                  onPlace(null);
                }}
              >
                Show all
              </button>
            </p>
          )}
        </div>
      )}

      {tools && !finding && !board.todayItems.some((item) => isFocus(item.todo, today)) && (
        <p className={styles.firstHint}>
          A lot for one day? Press the star on up to {FOCUS_MAX} to do first.
        </p>
      )}

      {sections.length > 0 && (
        // A long day scrolls inside the card rather than pushing the page down.
        <div
          className={styles.todayList}
          tabIndex={0}
          aria-label="Today's to-dos"
          data-long={matches > 6 || undefined}
        >
          {sections.map((section) => {
            const closed = isFolded(section.key);
            return (
              <section
                key={section.key}
                className={styles.todayGroup}
                data-color={section.color}
                data-folded={closed || undefined}
              >
                <div className={styles.groupHead}>
                  <button
                    type="button"
                    className={styles.groupToggle}
                    aria-expanded={!closed}
                    onClick={() => toggle(section.key)}
                    disabled={finding}
                    title={closed ? 'Show these to-dos' : 'Hide these to-dos'}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                    <span className="visually-hidden">{closed ? 'Show' : 'Hide'}</span>
                  </button>
                  {section.head}
                  <span className={`tabular ${styles.groupCount}`}>{section.items.length}</span>
                </div>
                {!closed && (
                  <ul className={styles.items}>
                    {section.items.map((item) => (
                      <TodoItem
                        key={item.todo.id}
                        item={item}
                        onEdit={() => onEdit(item)}
                        placeTag={section.placeTags}
                        showWhen={section.showWhen}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

function Fold({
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

function TodoItem({
  item,
  onEdit,
  showWhen = false,
  showPlace = false,
  placeTag = false,
}: {
  item: PlannedTodo;
  onEdit: () => void;
  showWhen?: boolean;
  showPlace?: boolean;
  /** Names its skill, habit or project above the title, linked to its page. */
  placeTag?: boolean;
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
      {/* One waiting for a later day cannot be first today. */}
      {!todo.done && !showWhen && (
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
function PlaceTag({ target }: { target: TodoTarget }) {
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
