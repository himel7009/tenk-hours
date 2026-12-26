import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field, Input, Select } from '../../components/Field';
import {
  GENERAL,
  overdueBlocks,
  groupTodoTargets,
  targetKindName,
  cleanTodoUrl,
  describeDeadline,
  TODO_TITLE_MAX,
  type PlannedTodo,
} from '../../domain/todos';
import { daysBetween, type DayKey } from '../../domain/dates';
import { useToday } from '../progress/useNow';
import { DeadlinePicker } from './DeadlinePicker';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { useTodoBoard, useTodoTargets } from '../progress/useTodos';
import formStyles from '../skills/SkillFormDialog.module.css';
import { placeOf } from './todoPlace';

/** Rename a to-do, move it to another skill, or change its deadline or link. */
export function TodoEditDialog({ item, onClose }: { item: PlannedTodo; onClose: () => void }) {
  const targets = useTodoTargets(item.target);
  const updateTodo = useTrackerStore((state) => state.updateTodo);
  const today = useToday();
  const deleteTodo = useTrackerStore((state) => state.deleteTodo);
  const toast = useToastStore((state) => state.show);

  const [title, setTitle] = useState(item.todo.title);
  const [targetKey, setTargetKey] = useState(item.target.key);
  const [deadline, setDeadline] = useState<DayKey | null>(item.todo.deadline ?? null);
  const [link, setLink] = useState(item.todo.url ?? '');
  const [linkError, setLinkError] = useState(false);
  // Moving it to another place is held back while that place has an overdue to-do.
  const board = useTodoBoard();
  const blocks = overdueBlocks([...board.todayItems, ...board.upcoming]);
  const blocker = targetKey === item.target.key ? undefined : blocks.get(targetKey);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const url = cleanTodoUrl(link);
    if (url === null) {
      setLinkError(true);
      return;
    }
    if (blocker) return;
    const target = targets.find((t) => t.key === targetKey) ?? GENERAL;
    // There is no day to pick: to-dos live on today's list and move on by the
    // routine. A new place starts it afresh today; otherwise its first day is
    // kept (the history reads it), except a General one left in the future by
    // the old Day field, which comes back to today so it cannot go missing.
    // One of a skill waits for its next routine day, which planTodo works out.
    const moved = targetKey !== item.target.key;
    const day = item.todo.done
      ? item.todo.day
      : moved || (item.target === GENERAL && item.todo.day > today)
        ? today
        : item.todo.day;
    updateTodo(item.todo.id, {
      title,
      ...placeOf(target),
      day,
      deadline,
      url,
    });
    toast('Changes saved');
    onClose();
  };

  return (
    <Dialog title="Edit to-do" onClose={onClose}>
      <form className={formStyles.form} onSubmit={submit} noValidate>
        <Field label="To-do">
          {(id) => (
            <Input
              id={id}
              value={title}
              maxLength={TODO_TITLE_MAX}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
            />
          )}
        </Field>
        <div className={formStyles.numbers}>
          <Field
            label="Belongs to"
            hint={
              blocker
                ? `It has an overdue to-do, “${blocker.todo.title}”. Tick it off or delete it first.`
                : undefined
            }
          >
            {(id) => (
              <Select
                id={id}
                value={targetKey}
                onChange={(event) => setTargetKey(event.target.value)}
              >
                <option value={GENERAL.key}>
                  {GENERAL.icon} {GENERAL.name}
                </option>
                {groupTodoTargets(targets, today, item.target.key).map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.targets.map((target) => (
                      <option key={target.key} value={target.key}>
                        {target.icon} {target.name}
                        {group.offRoutine ? ` (${targetKindName(target).toLowerCase()})` : ''}
                        {target.key !== item.target.key && blocks.has(target.key)
                          ? ', overdue to-do'
                          : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field
          label="Link"
          hint={
            linkError
              ? 'That is not a web link. Use one that starts with https://.'
              : 'A video or page to open for it. Leave empty for none.'
          }
        >
          {(id) => (
            <Input
              id={id}
              type="url"
              inputMode="url"
              value={link}
              placeholder="https://youtube.com/watch?v=..."
              aria-invalid={linkError || undefined}
              onChange={(event) => {
                setLink(event.target.value);
                setLinkError(false);
              }}
            />
          )}
        </Field>
        <Field
          label="Deadline"
          hint={
            deadline === null
              ? 'None. It can take as long as it takes.'
              : `${describeDeadline({ daysLeft: daysBetween(today, deadline), todo: item.todo })?.text}.`
          }
        >
          {(id) => (
            <span>
              <DeadlinePicker
                id={id}
                value={deadline}
                onChange={setDeadline}
                from={item.todo.done ? item.addedDay : today}
              />
            </span>
          )}
        </Field>
        <div className={formStyles.actions}>
          <Button
            variant="quiet"
            onClick={() => {
              deleteTodo(item.todo.id);
              toast('To-do deleted');
              onClose();
            }}
          >
            Delete
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={title.trim() === '' || Boolean(blocker)}
            title={
              blocker
                ? `That place has an overdue to-do, “${blocker.todo.title}”. Clear it first.`
                : undefined
            }
          >
            Save changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
