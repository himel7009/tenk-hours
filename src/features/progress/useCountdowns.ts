import { useMemo } from 'react';
import { listCountdowns, type CountdownStatus } from '../../domain/countdowns';
import { useTrackerStore } from '../../store/trackerStore';
import { useToday } from './useNow';

/** Countdowns to show, nearest first, recalculated when the day turns. */
export function useCountdowns(): CountdownStatus[] {
  const countdowns = useTrackerStore((state) => state.countdowns);
  const today = useToday();
  return useMemo(() => listCountdowns(countdowns, today), [countdowns, today]);
}
