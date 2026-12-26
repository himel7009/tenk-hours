import { useRef, useState, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import {
  FOCUS_MAX,
  GENERAL,
  groupTodoTargets,
  isFocus,
  overdueBlocks,
  targetKindName,
  unplannedToday,
  type PlannedTodo,
  type TodoBoard,
} from '../../domain/todos';
import type { DayKey } from '../../domain/dates';
import { countByPlace, filterTodos, groupByDeadline, type TodoView } from '../../domain/todoFind';
import { usePersistentState } from '../../components/usePersistentState';
import { useToday } from '../progress/useNow';
import { useTodoBoard, useTodoTargets } from '../progress/useTodos';
import { TodoAddForm } from './TodoAddForm';
import { TodoEditDialog } from './TodoEditDialog';
import { TodoHistoryDialog } from './TodoHistoryDialog';
import { Fold, PlaceTag, TodoItem } from './TodoItem';
import styles from './TodoList.module.css';

/**
 * Today's to-dos, by the domain or skill they belong to. One left undone
 * moves on by itself to the next working day of its domain or skill.
 */
export function TodoList() {
  const today = useToday();
  const board = useTodoBoard();
  const targets = useTodoTargets();

  const input = useRef<HTMLInputElement>(null);
  const [targetKey, setTargetKey] = useState(GENERAL.key);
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

  const target = targets.find((t) => t.key === targetKey) ?? GENERAL;
  // A place with an overdue to-do takes no new one until that is cleared.
  const blocks = overdueBlocks([...board.todayItems, ...board.upcoming]);
  const groups = groupTodoTargets(targets, today);
  // A quiet reminder of what today's routine holds with no to-do yet.
  const unplanned = unplannedToday(targets, board, today);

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

      <TodoAddForm
        inputRef={input}
        target={target}
        day={today}
        blocker={blocks.get(target.key)}
        onOpenBlocker={setEditing}
        picker={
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
        }
      />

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
