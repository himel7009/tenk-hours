import { describe, expect, it } from 'vitest';
import {
  cleanWeeklyReview,
  focusForWeek,
  weekToReview,
  weeklyReviewId,
  type WeeklyReview,
} from './weeklyReview';

const review = (week: string, nextFocus = ''): WeeklyReview => ({
  id: weeklyReviewId(week),
  week,
  wentWell: 'Good',
  gotInTheWay: '',
  nextFocus,
  createdAt: 0,
});

describe('focusForWeek', () => {
  const reviews = [review('2026-12-14', 'Chapter 3'), review('2026-12-21', 'Chapter 4')];
  it('shows the focus from Monday to Sunday of the week after the review', () => {
    expect(focusForWeek(reviews, '2026-12-20')).toBe('');
    expect(focusForWeek(reviews, '2026-12-21')).toBe('Chapter 3');
    expect(focusForWeek(reviews, '2026-12-27')).toBe('Chapter 3');
    expect(focusForWeek(reviews, '2026-12-28')).toBe('Chapter 4');
  });
});

describe('weekToReview', () => {
  const sessions = [{ day: '2026-12-23' }];
  it('offers the week on its Sunday and on the Monday after, and no other day', () => {
    expect(weekToReview([], sessions, '2026-12-26')).toBeNull();
    expect(weekToReview([], sessions, '2026-12-27')).toBe('2026-12-21');
    expect(weekToReview([], sessions, '2026-12-28')).toBe('2026-12-21');
    expect(weekToReview([], sessions, '2026-12-29')).toBeNull();
  });
  it('stays quiet once reviewed, or when the week had no time logged', () => {
    expect(weekToReview([review('2026-12-21')], sessions, '2026-12-27')).toBeNull();
    expect(weekToReview([], [{ day: '2026-12-20' }], '2026-12-27')).toBeNull();
  });
});

describe('cleanWeeklyReview', () => {
  it('keeps line breaks in the answers but makes the focus one line', () => {
    expect(
      cleanWeeklyReview({ wentWell: ' a\nb ', gotInTheWay: '', nextFocus: ' x \n y ' }),
    ).toEqual({ wentWell: 'a\nb', gotInTheWay: '', nextFocus: 'x y' });
  });
});
