import { useMemo } from 'react';
import type { DayKey } from '../../domain/dates';
import { focusForWeek, weekToReview } from '../../domain/weeklyReview';
import { useTrackerStore } from '../../store/trackerStore';
import { useToday } from './useNow';

/** This week's focus, set in last week's review; '' for none. */
export function useWeekFocus(): string {
  const reviews = useTrackerStore((state) => state.weeklyReviews);
  return focusForWeek(reviews, useToday());
}

/** The week to offer a look back at today, or null. */
export function useWeekToReview(): DayKey | null {
  const reviews = useTrackerStore((state) => state.weeklyReviews);
  const sessions = useTrackerStore((state) => state.sessions);
  const today = useToday();
  return useMemo(() => weekToReview(reviews, sessions, today), [reviews, sessions, today]);
}
