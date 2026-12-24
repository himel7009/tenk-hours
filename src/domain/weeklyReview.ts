import { addDays, type DayKey } from './dates';
import { stableUuid } from './ids';
import { periodContaining } from './report';

/**
 * A short look back at one week: what went well, what got in the way, and one
 * focus for the week after, which the Today page shows for those seven days.
 */
export interface WeeklyReview {
  /** Derived from the week, so two devices reviewing it share one row. */
  id: string;
  /** The Monday the reviewed week starts on. */
  week: DayKey;
  wentWell: string;
  gotInTheWay: string;
  nextFocus: string;
  createdAt: number;
}

export type WeeklyReviewInput = Pick<WeeklyReview, 'wentWell' | 'gotInTheWay' | 'nextFocus'>;

export const REVIEW_TEXT_MAX = 1000;
export const REVIEW_FOCUS_MAX = 140;

/** The Monday of the week a day falls in. */
export const weekOf = (day: DayKey): DayKey => periodContaining('week', day).start;

/** The same week always gets the same id. Unique per account, not globally. */
export const weeklyReviewId = (week: DayKey): string => stableUuid(`weekly-review:${week}`);

export function cleanWeeklyReview(input: WeeklyReviewInput): WeeklyReviewInput {
  return {
    wentWell: input.wentWell.trim().slice(0, REVIEW_TEXT_MAX),
    gotInTheWay: input.gotInTheWay.trim().slice(0, REVIEW_TEXT_MAX),
    nextFocus: input.nextFocus.replace(/\s+/g, ' ').trim().slice(0, REVIEW_FOCUS_MAX),
  };
}

export const isEmptyReview = (input: WeeklyReviewInput): boolean =>
  input.wentWell === '' && input.gotInTheWay === '' && input.nextFocus === '';

/** The focus for the week `today` is in, set in the review of the week before; '' for none. */
export function focusForWeek(reviews: readonly WeeklyReview[], today: DayKey): string {
  const before = addDays(weekOf(today), -7);
  return reviews.find((review) => review.week === before)?.nextFocus ?? '';
}

/**
 * The week worth looking back at today, or null. Offered on Sunday for the
 * week ending and on Monday for the one just over, and only when that week
 * has time logged and no review yet. After Monday it lets go by itself.
 */
export function weekToReview(
  reviews: readonly WeeklyReview[],
  sessions: readonly { day: DayKey }[],
  today: DayKey,
): DayKey | null {
  const monday = weekOf(today);
  const week =
    today === addDays(monday, 6) ? monday : today === monday ? addDays(monday, -7) : null;
  if (week === null || reviews.some((review) => review.week === week)) return null;
  const end = addDays(week, 6);
  return sessions.some(({ day }) => day >= week && day <= end) ? week : null;
}
