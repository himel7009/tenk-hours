import { describe, expect, it } from 'vitest';
import { checkInId, type BadHabit, type CheckIn } from '../domain/badHabits';
import type { Domain } from '../domain/domains';
import type { LibraryItem } from '../domain/library';
import type { Session, Skill } from '../domain/types';
import { BackupError, createBackup, parseBackup } from './backup';

const DOMAIN_ID = '5a1f0c2e-7b3d-4e6f-9a8b-1c2d3e4f5a6b';
const SKILL_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const skill: Skill = {
  id: SKILL_ID,
  kind: 'skill',
  name: 'Python',
  icon: '🐍',
  color: 'moss',
  targetHours: 10_000,
  dailyGoalMinutes: 60,
  keepStreak: true,
  routineDays: [],
  addedDays: ['2026-11-23'],
  skippedDays: [],
  cue: 'After breakfast',
  domainId: DOMAIN_ID,
  createdAt: 1,
};
const domain: Domain = {
  id: DOMAIN_ID,
  name: 'AI',
  icon: '🤖',
  color: 'cobalt',
  routineDays: [],
  addedDays: [],
  skippedDays: [],
  createdAt: 0,
};
const session: Session = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  skillId: SKILL_ID,
  day: '2026-03-10',
  minutes: 90,
  note: 'decorators',
  source: 'timer',
  createdAt: 2,
};

const item: LibraryItem = {
  id: '9b2c1f6e-1d3a-4f5b-8c7d-2e4f6a8b0c1d',
  kind: 'course',
  title: 'Neural Networks: Zero to Hero',
  author: 'Andrej Karpathy',
  url: 'https://www.youtube.com/playlist?list=example',
  unit: 'lesson',
  totalUnits: 8,
  doneUnits: 3,
  position: 'Video 4 at 12:30',
  notes: 'Redo the backprop exercise',
  status: 'active',
  deadline: '2026-12-15',
  createdAt: 3,
};

const HABIT_ID = '7d3e1a2b-4c5d-4e6f-8a9b-0c1d2e3f4a5b';
const habit: BadHabit = {
  id: HABIT_ID,
  name: 'Doomscrolling',
  icon: '📱',
  color: 'rose',
  createdAt: 4,
};
const checkIn: CheckIn = {
  id: checkInId(HABIT_ID, '2026-11-18'),
  habitId: HABIT_ID,
  day: '2026-11-18',
  status: 'clean',
  createdAt: 5,
};

describe('backup', () => {
  it('drops check-ins whose bad habit is not in the backup', () => {
    const json = JSON.stringify(
      createBackup({
        skills: [],
        sessions: [],
        library: [],
        domains: [],
        badHabits: [],
        checkIns: [checkIn],
        todos: [],
        moneySections: [],
        moneyEntries: [],
        debts: [],
        debtPayments: [],
        countdowns: [],
        mindMaps: [],
        mindNodes: [],
        weeklyReviews: [],
      }),
    );
    expect(parseBackup(json).checkIns).toEqual([]);
  });

  it('makes a skill standalone when its domain is not in the backup', () => {
    const json = JSON.stringify(
      createBackup({
        skills: [skill],
        sessions: [],
        library: [],
        domains: [],
        badHabits: [],
        checkIns: [],
        todos: [],
        moneySections: [],
        moneyEntries: [],
        debts: [],
        debtPayments: [],
        countdowns: [],
        mindMaps: [],
        mindNodes: [],
        weeklyReviews: [],
      }),
    );
    expect(parseBackup(json).skills[0]?.domainId).toBeNull();
  });

  it('drops a link that is not a web address', () => {
    const json = JSON.stringify(
      createBackup({
        skills: [],
        sessions: [],
        library: [{ ...item, url: 'javascript:alert(1)' }],
        domains: [],
        badHabits: [],
        checkIns: [],
        todos: [],
        moneySections: [],
        moneyEntries: [],
        debts: [],
        debtPayments: [],
        countdowns: [],
        mindMaps: [],
        mindNodes: [],
        weeklyReviews: [],
      }),
    );
    expect(parseBackup(json).library[0]?.url).toBe('');
  });

  it('keeps custom colours and replaces anything that is not a colour', () => {
    const skill = (id: string, color: string) => ({
      id,
      name: 'Python',
      color,
      targetHours: 10_000,
    });
    const json = JSON.stringify({
      ...createBackup({
        skills: [],
        sessions: [],
        library: [],
        domains: [],
        badHabits: [],
        checkIns: [],
        todos: [],
        moneySections: [],
        moneyEntries: [],
        debts: [],
        debtPayments: [],
        countdowns: [],
        mindMaps: [],
        mindNodes: [],
        weeklyReviews: [],
      }),
      skills: [
        skill('00000000-0000-4000-8000-0000000000a1', '#1f8a70'),
        skill('00000000-0000-4000-8000-0000000000a2', 'gold'),
        skill('00000000-0000-4000-8000-0000000000a3', "red'] body {"),
      ],
    });
    expect(parseBackup(json).skills.map((s) => s.color)).toEqual(['#1f8a70', 'gold', 'cobalt']);
  });

  it('fills in defaults for backups made before habits existed', () => {
    const oldSkill = { id: SKILL_ID, name: 'Python', color: 'moss', targetHours: 10_000 };
    const json = JSON.stringify({
      ...createBackup({
        skills: [],
        sessions: [],
        library: [],
        domains: [],
        badHabits: [],
        checkIns: [],
        todos: [],
        moneySections: [],
        moneyEntries: [],
        debts: [],
        debtPayments: [],
        countdowns: [],
        mindMaps: [],
        mindNodes: [],
        weeklyReviews: [],
      }),
      version: 1,
      skills: [oldSkill],
    });
    expect(parseBackup(json).skills[0]).toMatchObject({
      kind: 'skill',
      icon: '🎯',
      dailyGoalMinutes: 60,
      keepStreak: true,
      routineDays: [],
    });
  });

  it('round-trips skills and sessions', () => {
    const json = JSON.stringify(
      createBackup({
        skills: [skill],
        sessions: [session],
        library: [item],
        domains: [domain],
        badHabits: [habit],
        checkIns: [checkIn],
        todos: [],
        moneySections: [],
        moneyEntries: [],
        debts: [],
        debtPayments: [],
        countdowns: [],
        mindMaps: [],
        mindNodes: [],
        weeklyReviews: [],
      }),
    );
    expect(parseBackup(json)).toEqual({
      skills: [skill],
      sessions: [session],
      library: [item],
      domains: [domain],
      badHabits: [habit],
      checkIns: [checkIn],
      todos: [],
      moneySections: [],
      moneyEntries: [],
      debts: [],
      debtPayments: [],
      countdowns: [],
      mindMaps: [],
      mindNodes: [],
      weeklyReviews: [],
    });
  });

  it('drops sessions whose skill is missing', () => {
    const json = JSON.stringify(
      createBackup({
        skills: [skill],
        sessions: [{ ...session, skillId: '00000000-0000-4000-8000-000000000000' }],
        library: [],
        domains: [],
        badHabits: [],
        checkIns: [],
        todos: [],
        moneySections: [],
        moneyEntries: [],
        debts: [],
        debtPayments: [],
        countdowns: [],
        mindMaps: [],
        mindNodes: [],
        weeklyReviews: [],
      }),
    );
    expect(parseBackup(json).sessions).toEqual([]);
  });

  it.each([
    ['not json', 'not valid JSON'],
    [JSON.stringify({ app: 'other' }), 'not a Tenk backup'],
    [JSON.stringify({ app: 'tenk', version: 99, skills: [], sessions: [] }), 'newer version'],
    [
      JSON.stringify({
        ...createBackup({
          skills: [skill],
          sessions: [{ ...session, day: '2026-02-31' }],
          library: [],
          domains: [],
          badHabits: [],
          checkIns: [],
          todos: [],
          moneySections: [],
          moneyEntries: [],
          debts: [],
          debtPayments: [],
          countdowns: [],
          mindMaps: [],
          mindNodes: [],
          weeklyReviews: [],
        }),
      }),
      'session that cannot be read',
    ],
  ])('rejects bad input: %#', (json, message) => {
    expect(() => parseBackup(json)).toThrow(BackupError);
    expect(() => parseBackup(json)).toThrow(message);
  });
});

describe('countdowns in backups', () => {
  const empty = {
    skills: [],
    sessions: [],
    library: [],
    domains: [],
    badHabits: [],
    checkIns: [],
    todos: [],
    moneySections: [],
    moneyEntries: [],
    debts: [],
    debtPayments: [],
    mindMaps: [],
    mindNodes: [],
    weeklyReviews: [],
  };

  it('round-trips a countdown and cleans what it cannot trust', () => {
    const countdown = {
      id: '9b2c4d6e-8f1a-4b3c-9d5e-7f9a1b3c5d7e',
      title: '  Thesis\n defence ',
      icon: '🎓',
      color: 'not-a-colour',
      day: '2026-12-15',
      createdAt: 1,
    };
    const json = JSON.stringify({
      ...createBackup({ ...empty, countdowns: [] }),
      countdowns: [countdown],
    });
    expect(parseBackup(json).countdowns).toEqual([
      { ...countdown, title: 'Thesis defence', color: 'cobalt' },
    ]);
  });

  it('reads backups from before countdowns as having none', () => {
    const old: Record<string, unknown> = { ...createBackup({ ...empty, countdowns: [] }) };
    delete old.countdowns;
    expect(parseBackup(JSON.stringify(old)).countdowns).toEqual([]);
  });
});

const empty = {
  skills: [],
  sessions: [],
  library: [],
  domains: [],
  badHabits: [],
  checkIns: [],
  todos: [],
  moneySections: [],
  moneyEntries: [],
  debts: [],
  debtPayments: [],
  countdowns: [],
  mindMaps: [],
  mindNodes: [],
  weeklyReviews: [],
};

describe('mind maps in backups', () => {
  const map = {
    id: '1b2c4d6e-8f1a-4b3c-9d5e-7f9a1b3c5d70',
    title: 'Travel',
    icon: '✈️',
    color: 'sky',
    createdAt: 1,
  };
  const india = {
    id: '1b2c4d6e-8f1a-4b3c-9d5e-7f9a1b3c5d71',
    mapId: map.id,
    parentId: null,
    title: ' India ',
    note: 'Winter',
    done: false,
    position: 0,
    createdAt: 2,
  };
  const mumbai = {
    ...india,
    id: '1b2c4d6e-8f1a-4b3c-9d5e-7f9a1b3c5d72',
    parentId: india.id,
    title: 'Mumbai',
    done: true,
  };

  it('round-trips maps with their branches', () => {
    const json = JSON.stringify(
      createBackup({ ...empty, mindMaps: [map] as never, mindNodes: [india, mumbai] }),
    );
    const parsed = parseBackup(json);
    expect(parsed.mindMaps).toEqual([map]);
    expect(parsed.mindNodes).toEqual([{ ...india, title: 'India' }, mumbai]);
  });

  it('drops branches with nothing to grow from', () => {
    const lost = { ...mumbai, id: '1b2c4d6e-8f1a-4b3c-9d5e-7f9a1b3c5d73', parentId: mumbai.id };
    const json = JSON.stringify(
      createBackup({ ...empty, mindMaps: [map] as never, mindNodes: [lost] }),
    );
    expect(parseBackup(json).mindNodes).toEqual([]);
  });

  it('reads backups from before mind maps as having none', () => {
    const old: Record<string, unknown> = { ...createBackup(empty) };
    delete old.mindMaps;
    delete old.mindNodes;
    expect(parseBackup(JSON.stringify(old)).mindMaps).toEqual([]);
  });
});

describe('weekly reviews, do first and when and where in backups', () => {
  it('survive a round trip', () => {
    const json = JSON.stringify({
      ...createBackup(empty),
      skills: [
        {
          id: '10000000-0000-4000-8000-000000000001',
          name: 'Python',
          targetHours: 100,
          cue: 'At my desk',
        },
      ],
      todos: [
        { id: '10000000-0000-4000-8000-000000000002', title: 'Read', focusDay: '2026-12-24' },
      ],
      weeklyReviews: [{ week: '2026-12-21', wentWell: 'Early starts', nextFocus: 'Chapter 3' }],
    });
    const data = parseBackup(json);
    expect(data.skills[0]?.cue).toBe('At my desk');
    expect(data.todos[0]?.focusDay).toBe('2026-12-24');
    expect(data.weeklyReviews[0]).toMatchObject({ week: '2026-12-21', nextFocus: 'Chapter 3' });
  });

  it('reads backups from before weekly reviews as having none', () => {
    const old: Record<string, unknown> = { ...createBackup(empty) };
    delete old.weeklyReviews;
    expect(parseBackup(JSON.stringify(old)).weeklyReviews).toEqual([]);
  });
});
