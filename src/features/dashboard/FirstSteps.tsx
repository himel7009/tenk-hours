import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { usePersistentState } from '../../components/usePersistentState';
import { useTrackerStore } from '../../store/trackerStore';
import styles from './FirstSteps.module.css';

/** The three basics, ticked off as they happen. Goes away once done or hidden. */
export function FirstSteps() {
  const [hidden, setHidden] = usePersistentState<boolean>('tenk.firstStepsHidden', false);
  const tracking = useTrackerStore((state) => state.skills.length > 0);
  const timed = useTrackerStore((state) => state.sessions.length > 0);
  const planned = useTrackerStore((state) => state.todos.length > 0);
  if (hidden || (tracking && timed && planned)) return null;

  const steps = [
    { done: tracking, title: 'Add a skill, habit or project', how: 'On the Skills & habits page.' },
    {
      done: timed,
      title: 'Time your first session',
      how: 'Press Start beside it above. The time is saved when the timer ends.',
    },
    { done: planned, title: 'Write a to-do for today', how: 'In the To-do list just below.' },
  ];

  return (
    <section className={styles.card} aria-labelledby="first-steps-title">
      <div className={styles.head}>
        <h2 id="first-steps-title" className={styles.title}>
          First steps
        </h2>
        <Button size="sm" variant="quiet" onClick={() => setHidden(true)}>
          Hide
        </Button>
      </div>
      <ol className={styles.steps}>
        {steps.map(({ done, title, how }, index) => (
          <li key={title} data-done={done}>
            <span className={styles.mark} aria-hidden="true">
              {done ? '✓' : index + 1}
            </span>
            <span>
              <strong>{title}</strong>
              {done ? <span className="visually-hidden">, done</span> : <span>{how}</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.more}>
        <Link to="/guide">See everything Tenk can do</Link>
      </p>
    </section>
  );
}
