import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Field, Input, Textarea } from '../../components/Field';
import type { DayKey } from '../../domain/dates';
import {
  REVIEW_FOCUS_MAX,
  REVIEW_TEXT_MAX,
  type WeeklyReviewInput,
} from '../../domain/weeklyReview';
import { useTrackerStore } from '../../store/trackerStore';
import styles from './WeekReviewCard.module.css';

const EMPTY: WeeklyReviewInput = { wentWell: '', gotInTheWay: '', nextFocus: '' };

/**
 * A look back at the week in the report: two questions and one focus for the
 * week after, which Today then shows. Mount it with the week as its key.
 */
export function WeekReviewCard({ week, startOpen }: { week: DayKey; startOpen: boolean }) {
  const review = useTrackerStore((state) => state.weeklyReviews.find((r) => r.week === week));
  const save = useTrackerStore((state) => state.saveWeeklyReview);
  const [draft, setDraft] = useState<WeeklyReviewInput | null>(startOpen && !review ? EMPTY : null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (draft) save(week, draft);
    setDraft(null);
  };
  const set = (patch: Partial<WeeklyReviewInput>) => setDraft({ ...(draft ?? EMPTY), ...patch });

  return (
    <section className={styles.card} aria-labelledby="week-review-title">
      <div className={styles.head}>
        <div>
          <h2 id="week-review-title" className={styles.title}>
            Look back at the week
          </h2>
          {!review && !draft && (
            <p className={styles.note}>
              Two questions and one focus for the week after. Skip any you like.
            </p>
          )}
        </div>
        {!draft && (
          <Button size="sm" variant="quiet" onClick={() => setDraft(review ?? EMPTY)}>
            {review ? 'Change' : 'Write a review'}
          </Button>
        )}
      </div>

      {draft ? (
        <form onSubmit={submit}>
          <div className={styles.questions}>
            <Field label="What went well?">
              {(id) => (
                <Textarea
                  id={id}
                  rows={3}
                  value={draft.wentWell}
                  maxLength={REVIEW_TEXT_MAX}
                  onChange={(event) => set({ wentWell: event.target.value })}
                />
              )}
            </Field>
            <Field label="What got in the way?">
              {(id) => (
                <Textarea
                  id={id}
                  rows={3}
                  value={draft.gotInTheWay}
                  maxLength={REVIEW_TEXT_MAX}
                  onChange={(event) => set({ gotInTheWay: event.target.value })}
                />
              )}
            </Field>
          </div>
          <Field label="One focus for the week after" hint="It stays on Today all that week.">
            {(id) => (
              <Input
                id={id}
                value={draft.nextFocus}
                maxLength={REVIEW_FOCUS_MAX}
                placeholder="Finish chapter 3 of the thesis"
                autoComplete="off"
                onChange={(event) => set({ nextFocus: event.target.value })}
              />
            )}
          </Field>
          <div className={styles.actions}>
            <Button type="submit" variant="primary" size="sm">
              Save review
            </Button>
            <Button variant="quiet" size="sm" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        review && (
          <dl className={styles.answers}>
            {(
              [
                ['What went well', review.wentWell],
                ['What got in the way', review.gotInTheWay],
                ['Focus for the week after', review.nextFocus],
              ] as const
            )
              .filter(([, text]) => text !== '')
              .map(([label, text]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
          </dl>
        )
      )}
    </section>
  );
}
