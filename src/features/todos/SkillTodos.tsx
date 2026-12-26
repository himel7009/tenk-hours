import { useState } from 'react';
import { Button } from '../../components/Button';
import { defaultTodoDay, overdueBlocks, type PlannedTodo } from '../../domain/todos';
import { useToday } from '../progress/useNow';
import { usePlaceTodos } from '../progress/useTodos';
import { TodoAddForm } from './TodoAddForm';
import { TodoEditDialog } from './TodoEditDialog';
import { TodoHistoryDialog } from './TodoHistoryDialog';
import { Fold, TodoItem } from './TodoItem';
import { shortDay } from './todoPlace';
import styles from './TodoList.module.css';

/** Done ones listed on the page; History has the rest. */
const DONE_SHOWN = 20;

/**
 * The to-dos of one skill, habit or project, on its own page. They are the
 * same to-dos as on Today, together with those waiting for a later routine day.
 */
export function SkillTodos({ skillId }: { skillId: string }) {
  const today = useToday();
  const { target, open, openCount, done } = usePlaceTodos(`skill:${skillId}`);
  const [editing, setEditing] = useState<PlannedTodo | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [history, setHistory] = useState(false);
  const blocker = overdueBlocks(open.flatMap((group) => group.items)).get(target.key);

  return (
    <section className={styles.card} aria-labelledby="skill-todo-title">
      <div className={styles.head}>
        <h2 id="skill-todo-title" className={styles.title}>
          To-do
        </h2>
        <p className={`tabular ${styles.count}`}>{openCount > 0 ? `${openCount} open` : ''}</p>
        <Button size="sm" variant="quiet" onClick={() => setHistory(true)}>
          History
        </Button>
      </div>

      <TodoAddForm
        target={target}
        day={defaultTodoDay(target, today)}
        blocker={blocker}
        onOpenBlocker={setEditing}
      />

      {openCount === 0 ? (
        <p className={styles.empty}>
          Nothing to do here yet. What you add also shows on Today when its day comes.
        </p>
      ) : (
        <div
          className={styles.todayList}
          tabIndex={0}
          aria-label={`To-dos for ${target.name}`}
          data-long={openCount > 6 || undefined}
        >
          {open.map(({ day, items }) => (
            <section key={day} className={styles.todayGroup}>
              <h3 className={styles.sectionName}>
                {day === today ? 'Today' : `Next on your routine, ${shortDay(day)}`}
              </h3>
              <ul className={styles.items}>
                {items.map((item) => (
                  <TodoItem
                    key={item.todo.id}
                    item={item}
                    onEdit={() => setEditing(item)}
                    canFocus={day === today}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {done.length > 0 && (
        <Fold
          label="Done"
          count={done.length}
          open={showDone}
          onToggle={() => setShowDone(!showDone)}
        >
          <ul className={styles.items}>
            {done.slice(0, DONE_SHOWN).map((item) => (
              <TodoItem key={item.todo.id} item={item} onEdit={() => setEditing(item)} />
            ))}
          </ul>
          {done.length > DONE_SHOWN && (
            <p className={styles.addHint}>The latest {DONE_SHOWN}. Earlier ones are in History.</p>
          )}
        </Fold>
      )}

      {editing && <TodoEditDialog item={editing} onClose={() => setEditing(null)} />}
      {history && (
        <TodoHistoryDialog initialTarget={target.key} onClose={() => setHistory(false)} />
      )}
    </section>
  );
}
