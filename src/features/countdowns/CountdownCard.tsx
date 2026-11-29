import { useState } from 'react';
import { Button } from '../../components/Button';
import { fromDayKey } from '../../domain/dates';
import type { Countdown, CountdownStatus } from '../../domain/countdowns';
import { useCountdowns } from '../progress/useCountdowns';
import { CountdownDialog } from './CountdownDialog';
import styles from './CountdownCard.module.css';

const longDay = (day: string) =>
  fromDayKey(day).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: fromDayKey(day).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });

/**
 * Days to count down to, nearest first: an exam, a defence, a trip. Tap one
 * to change or delete it.
 */
export function CountdownCard() {
  const list = useCountdowns();
  const [editing, setEditing] = useState<Countdown | 'new' | null>(null);

  return (
    <section className={styles.card} aria-labelledby="countdowns-title">
      <div className={styles.head}>
        <h2 id="countdowns-title" className={styles.title}>
          Countdowns
        </h2>
        <Button size="sm" variant="quiet" onClick={() => setEditing('new')}>
          Add
        </Button>
      </div>

      {list.length === 0 ? (
        <p className={styles.empty}>
          Count down to an exam, a defence or a trip.{' '}
          <button type="button" className={styles.emptyAdd} onClick={() => setEditing('new')}>
            Add one
          </button>
        </p>
      ) : (
        <ul className={styles.list}>
          {list.map((status) => (
            <CountdownRow
              key={status.countdown.id}
              status={status}
              onEdit={() => setEditing(status.countdown)}
            />
          ))}
        </ul>
      )}

      {editing && (
        <CountdownDialog
          countdown={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function CountdownRow({ status, onEdit }: { status: CountdownStatus; onEdit: () => void }) {
  const { countdown, daysLeft, headline, detail, tone } = status;
  const number = daysLeft > 1 ? daysLeft : null;
  return (
    <li>
      <button
        type="button"
        className={styles.row}
        data-color={countdown.color}
        data-tone={tone}
        onClick={onEdit}
        aria-label={`${countdown.title}, ${longDay(countdown.day)}: ${headline}${
          number !== null ? ' left' : ''
        }. Edit`}
      >
        <span className={styles.icon} aria-hidden="true">
          {countdown.icon}
        </span>
        <span className={styles.what}>
          <span className={styles.name}>{countdown.title}</span>
          <span className={styles.when}>
            {longDay(countdown.day)}
            {detail && `, ${detail}`}
          </span>
        </span>
        <span className={styles.count} aria-hidden="true">
          {number !== null ? (
            <>
              <span className={`tabular ${styles.number}`}>{number}</span>
              <span className={styles.unit}>days</span>
            </>
          ) : (
            <span className={styles.word}>{headline}</span>
          )}
        </span>
      </button>
    </li>
  );
}
