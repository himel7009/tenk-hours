import { daysBetween, fromDayKey, toDayKey, type DayKey } from './dates';
import type { SkillColor } from './types';

export type CountdownId = string;

/**
 * A day to count down to: an exam, a thesis defence, a trip. Only the day is
 * stored; how long is left is always worked out from today.
 */
export interface Countdown {
  id: CountdownId;
  title: string;
  icon: string;
  color: SkillColor;
  day: DayKey;
  createdAt: number;
}

export const COUNTDOWN_TITLE_MAX = 120;

/** How long past its day a countdown still shows before it is put away. */
export const COUNTDOWN_KEEP_DAYS = 7;

export interface CountdownStatus {
  countdown: Countdown;
  /** Calendar days from today: 0 on the day, negative once past. */
  daysLeft: number;
  /** "16 days", "Tomorrow", "Today", "3 days ago". */
  headline: string;
  /** "2 weeks and 2 days" for longer waits; '' when the headline says it all. */
  detail: string;
  tone: 'calm' | 'soon' | 'today' | 'past';
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Weeks and days, or months and days past two months, for long waits. */
function spell(days: number, from: DayKey, to: DayKey): string {
  if (days < 14) return '';
  if (days < 60) {
    const weeks = Math.floor(days / 7);
    const rest = days % 7;
    return rest ? `${plural(weeks, 'week')} and ${plural(rest, 'day')}` : plural(weeks, 'week');
  }
  const a = fromDayKey(from);
  const b = fromDayKey(to);
  let months = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) months -= 1;
  const anchor = new Date(a.getFullYear(), a.getMonth() + months, a.getDate());
  const rest = daysBetween(toDayKey(anchor), to);
  return rest ? `${plural(months, 'month')} and ${plural(rest, 'day')}` : plural(months, 'month');
}

export function describeCountdown(countdown: Countdown, today: DayKey): CountdownStatus {
  const daysLeft = daysBetween(today, countdown.day);
  const base = { countdown, daysLeft };
  if (daysLeft < 0) {
    const ago = -daysLeft;
    return {
      ...base,
      headline: ago === 1 ? 'Yesterday' : `${plural(ago, 'day')} ago`,
      detail: '',
      tone: 'past',
    };
  }
  if (daysLeft === 0) return { ...base, headline: 'Today', detail: '', tone: 'today' };
  if (daysLeft === 1) return { ...base, headline: 'Tomorrow', detail: '', tone: 'soon' };
  return {
    ...base,
    headline: plural(daysLeft, 'day'),
    detail: spell(daysLeft, today, countdown.day),
    tone: daysLeft <= 7 ? 'soon' : 'calm',
  };
}

/**
 * What the countdown card shows: upcoming ones nearest first, then those
 * passed within the last week (most recent first). Older ones are left out
 * but kept until deleted.
 */
export function listCountdowns(countdowns: readonly Countdown[], today: DayKey): CountdownStatus[] {
  const all = countdowns.map((c) => describeCountdown(c, today));
  const upcoming = all
    .filter((s) => s.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft || a.countdown.createdAt - b.countdown.createdAt);
  const past = all
    .filter((s) => s.daysLeft < 0 && -s.daysLeft <= COUNTDOWN_KEEP_DAYS)
    .sort((a, b) => b.daysLeft - a.daysLeft);
  return [...upcoming, ...past];
}

/** A title as stored: one line, trimmed, within the limit. */
export function cleanCountdownTitle(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, COUNTDOWN_TITLE_MAX);
}
