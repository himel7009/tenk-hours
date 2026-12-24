import { useState } from 'react';
import { Link } from 'react-router';
import type { TrackerKind } from '../../domain/types';
import { weekOf } from '../../domain/weeklyReview';
import { useTrackerStore } from '../../store/trackerStore';
import { useBadHabitsLocked } from '../badHabits/lockSession';
import { useUnansweredBadHabits } from '../badHabits/useBadHabitProgress';
import { CountdownCard } from '../countdowns/CountdownCard';
import { useDashboard } from '../progress/useDashboard';
import { useToday } from '../progress/useNow';
import { useWeekFocus, useWeekToReview } from '../progress/useWeeklyReview';
import { RoutineCard } from '../routine/RoutineCard';
import { SkillFormDialog } from '../skills/SkillFormDialog';
import { TodoList } from '../todos/TodoList';
import { FirstSteps } from './FirstSteps';
import styles from './HomePage.module.css';
import { DayCard, YearCard } from './TimeCards';
import { TodayCard } from './TodayCard';
import { TodayLog } from './TodayLog';

/** The Today page: today's goals with a Start button each, then the to-dos. */
export function HomePage() {
  const today = useToday();
  const isEmpty = useTrackerStore(
    (state) =>
      state.skills.length === 0 && state.domains.length === 0 && state.badHabits.length === 0,
  );
  const unanswered = useUnansweredBadHabits();
  const locked = useBadHabitsLocked();
  const dashboard = useDashboard();
  const weekFocus = useWeekFocus();
  const reviewWeek = useWeekToReview();

  if (isEmpty) return <Welcome />;

  return (
    <div className={styles.workspace}>
      <div className={styles.main}>
        <TodayCard dashboard={dashboard} today={today} weekFocus={weekFocus} />
        <FirstSteps />
        {!locked && unanswered > 0 && (
          <p className={styles.todayNudge}>
            {unanswered === 1 ? '1 bad habit' : `${unanswered} bad habits`} to answer today.{' '}
            <Link to="/skills?tab=bad">Answer now</Link>
          </p>
        )}
        {reviewWeek && (
          <p className={styles.reviewNudge}>
            {reviewWeek === weekOf(today) ? 'The week is nearly over.' : 'Last week is done.'}{' '}
            <Link to={`/report?view=report&week=${reviewWeek}`}>Take two minutes to look back</Link>
          </p>
        )}
        <TodoList />
        <TodayLog />
      </div>
      <div className={styles.aside}>
        <RoutineCard />
        <CountdownCard />
        <DayCard />
        <YearCard />
      </div>
    </div>
  );
}

const CHOICES: { kind: TrackerKind; title: string; what: string }[] = [
  {
    kind: 'skill',
    title: 'Add a skill',
    what: 'Something to get good at, like Python or drawing. Hours add up towards 10,000.',
  },
  {
    kind: 'habit',
    title: 'Add a habit',
    what: 'Something to do every day, like reading or exercise. Keeps a streak.',
  },
  {
    kind: 'project',
    title: 'Add a project',
    what: 'Work with no hour target, like a thesis or an app. Counts the time you spend.',
  },
];

/** What a new visitor sees until they add something. */
function Welcome() {
  const [adding, setAdding] = useState<TrackerKind | null>(null);
  return (
    <>
      <section className={styles.welcome}>
        <h1 className={styles.welcomeTitle}>Ten thousand hours, counted one at a time.</h1>
        <p className={styles.lede}>
          Add one thing you want to spend time on, then press Start whenever you work on it. Tenk
          counts the hours. What would you like to track first?
        </p>
      </section>
      <div className={styles.choices}>
        {CHOICES.map(({ kind, title, what }) => (
          <button
            key={kind}
            type="button"
            className={styles.choice}
            onClick={() => setAdding(kind)}
          >
            <strong>{title}</strong>
            <span>{what}</span>
          </button>
        ))}
      </div>
      <p className={styles.welcomeMore}>
        You can also <Link to="/skills?tab=bad">quit a bad habit</Link>,{' '}
        <Link to="/skills?tab=domains">group skills into a domain</Link>, or{' '}
        <Link to="/guide">see everything Tenk can do</Link>.
      </p>
      {adding && <SkillFormDialog kind={adding} onClose={() => setAdding(null)} />}
    </>
  );
}
