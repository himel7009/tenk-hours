import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { usePersistentState } from '../../components/usePersistentState';
import { formatDuration } from '../../domain/format';
import {
  buildRoutineView,
  weekdayOf,
  type RoutineViewGroup,
  type Weekday,
} from '../../domain/routine';
import { hasDailyGoal } from '../../domain/types';
import { useTrackerStore } from '../../store/trackerStore';
import { useToday } from '../progress/useNow';
import styles from './routine.module.css';

const dayName = (weekday: number, style: 'long' | 'short' | 'narrow' = 'long') =>
  // 2023-01-01 was a Sunday.
  new Date(2023, 0, 1 + weekday).toLocaleDateString(undefined, { weekday: style });

/** One line each, the group's name under the tracker's. */
function Items({ groups }: { groups: RoutineViewGroup[] }) {
  return (
    <ul className={styles.viewItems}>
      {groups.flatMap(({ domain, items }) =>
        items.map((item) => (
          <li key={item.id} className={styles.viewItem} data-color={item.color}>
            <span className={styles.viewIcon} aria-hidden="true">
              {item.icon}
            </span>
            <span>
              <span className={styles.viewName}>{item.name}</span>
              {domain && <span className={styles.viewGroup}>{domain.name}</span>}
            </span>
            {item.goalMinutes !== null && (
              <span className={`tabular ${styles.viewGoal}`}>
                {formatDuration(item.goalMinutes)}
              </span>
            )}
          </li>
        )),
      )}
    </ul>
  );
}

/** Every tracker once, with a mark on each day it is planned. */
function WeekTable({ groups, today }: { groups: RoutineViewGroup[]; today: Weekday }) {
  const weekdays = [0, 1, 2, 3, 4, 5, 6] as const;
  return (
    <table className={styles.weekTable}>
      <thead>
        <tr>
          <th scope="col">
            <span className="visually-hidden">Name</span>
          </th>
          {weekdays.map((weekday) => (
            <th key={weekday} scope="col" data-today={weekday === today}>
              <span className={styles.weekShort} aria-hidden="true">
                {dayName(weekday, 'short')}
              </span>
              <span className={styles.weekNarrow} aria-hidden="true">
                {dayName(weekday, 'narrow')}
              </span>
              <span className="visually-hidden">{dayName(weekday)}</span>
            </th>
          ))}
        </tr>
      </thead>
      {groups.map(({ domain, items }) => (
        <tbody key={domain?.id ?? 'own'}>
          {/* Labelled only beside groups, so it is not read as part of the last one. */}
          {(domain || groups.length > 1) && (
            <tr className={styles.weekGroup}>
              <th scope="rowgroup" colSpan={8}>
                {domain?.name ?? 'Not in a group'}
              </th>
            </tr>
          )}
          {items.map((item) => (
            <tr key={item.id} data-color={item.color}>
              <th scope="row">
                <span aria-hidden="true">{item.icon}</span> {item.name}
              </th>
              {weekdays.map((weekday) => (
                <td key={weekday} data-today={weekday === today}>
                  {item.days.includes(weekday) && (
                    <span className={styles.weekMark}>
                      <span className="visually-hidden">Planned</span>
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

/** The weekly routine to read: one day in full, or the whole week on a page. */
export function RoutineView({ onClose, onEdit }: { onClose: () => void; onEdit: () => void }) {
  const domains = useTrackerStore((state) => state.domains);
  const skills = useTrackerStore((state) => state.skills);
  const today = weekdayOf(useToday());
  const [mode, setMode] = usePersistentState<'day' | 'week'>('tenk.routineView', 'day');
  const [open, setOpen] = useState<Weekday>(today);
  const view = useMemo(
    () =>
      buildRoutineView(
        domains,
        skills.map((skill) => ({
          ...skill,
          goalMinutes: hasDailyGoal(skill) ? skill.dailyGoalMinutes : null,
        })),
      ),
    [domains, skills],
  );
  const day = view.days[open]!;

  return (
    <Dialog title="Your routine" onClose={onClose} size="wide" align="top">
      <div className={styles.viewModes} role="group" aria-label="Show">
        {(
          [
            ['day', 'Day by day'],
            ['week', 'Whole week'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={styles.viewMode}
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'week' ? (
        <WeekTable groups={view.week} today={today} />
      ) : (
        <>
          <div className={styles.viewDays} role="group" aria-label="Day">
            {view.days.map(({ weekday, goalMinutes }) => (
              <button
                key={weekday}
                type="button"
                className={styles.viewDay}
                aria-pressed={weekday === open}
                aria-label={`${dayName(weekday)}${weekday === today ? ', today' : ''}`}
                data-today={weekday === today}
                onClick={() => setOpen(weekday)}
              >
                {dayName(weekday, 'short')}
                <span className={`tabular ${styles.viewDayGoal}`}>
                  {goalMinutes > 0 ? formatDuration(goalMinutes) : 'No goals'}
                </span>
              </button>
            ))}
          </div>
          <section className={styles.viewPlan} aria-labelledby="open-day">
            <h3 id="open-day" className={styles.viewHeading}>
              {open === today ? `Today, ${dayName(open)}` : dayName(open)}
              <span className={`tabular ${styles.viewTotal}`}>
                {day.goalMinutes > 0
                  ? `${formatDuration(day.goalMinutes)} of goals`
                  : 'No daily goals'}
              </span>
            </h3>
            {day.groups.length > 0 ? (
              <Items groups={day.groups} />
            ) : (
              <p className={styles.viewEmpty}>
                {view.everyDay.length > 0
                  ? 'Only what you do every day.'
                  : 'Nothing planned. A day to rest.'}
              </p>
            )}
            {view.everyDay.length > 0 && (
              <>
                <h4 className={styles.viewSubheading}>Every day</h4>
                <Items groups={view.everyDay} />
              </>
            )}
          </section>
        </>
      )}

      <div className={styles.viewActions}>
        <Button variant="quiet" onClick={onEdit}>
          Edit routine
        </Button>
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}
