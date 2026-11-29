import { describe, expect, it } from 'vitest';
import {
  cleanCountdownTitle,
  describeCountdown,
  listCountdowns,
  type Countdown,
} from './countdowns';

const countdown = (id: string, day: string, createdAt = 0): Countdown => ({
  id,
  title: `Event ${id}`,
  icon: '🎓',
  color: 'cobalt',
  day,
  createdAt,
});

describe('describeCountdown', () => {
  const today = '2026-11-29';
  it('counts calendar days and spells out longer waits', () => {
    const thesis = describeCountdown(countdown('t', '2026-12-15'), today);
    expect(thesis).toMatchObject({ daysLeft: 16, headline: '16 days', tone: 'calm' });
    expect(thesis.detail).toBe('2 weeks and 2 days');
    expect(describeCountdown(countdown('w', '2026-12-13'), today).detail).toBe('2 weeks');
    expect(describeCountdown(countdown('s', '2026-12-06'), today)).toMatchObject({
      headline: '7 days',
      detail: '',
      tone: 'soon',
    });
  });

  it('switches to months past two months', () => {
    expect(describeCountdown(countdown('m', '2027-02-20'), today).detail).toBe(
      '2 months and 22 days',
    );
    expect(describeCountdown(countdown('m', '2027-03-29'), today).detail).toBe('4 months');
  });

  it('says tomorrow, today and how long ago', () => {
    expect(describeCountdown(countdown('a', '2026-11-30'), today)).toMatchObject({
      headline: 'Tomorrow',
      tone: 'soon',
    });
    expect(describeCountdown(countdown('b', today), today)).toMatchObject({
      headline: 'Today',
      tone: 'today',
    });
    expect(describeCountdown(countdown('c', '2026-11-28'), today).headline).toBe('Yesterday');
    expect(describeCountdown(countdown('d', '2026-11-26'), today)).toMatchObject({
      headline: '3 days ago',
      tone: 'past',
    });
  });
});

describe('listCountdowns', () => {
  it('puts the nearest first, then the last week of past ones', () => {
    const list = listCountdowns(
      [
        countdown('far', '2027-01-10'),
        countdown('old', '2026-11-01'),
        countdown('near', '2026-12-01'),
        countdown('past', '2026-11-27'),
        countdown('today', '2026-11-29'),
      ],
      '2026-11-29',
    );
    expect(list.map((s) => s.countdown.id)).toEqual(['today', 'near', 'far', 'past']);
  });
});

describe('cleanCountdownTitle', () => {
  it('keeps one trimmed line', () => {
    expect(cleanCountdownTitle('  Thesis\n defence ')).toBe('Thesis defence');
  });
});
