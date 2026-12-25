import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canAddFocus, isFocus } from '../domain/todos';
import { initialSyncState } from '../sync/types';
import { POMODORO_PLANS } from '../domain/pomodoro';
import { resetTrackerStore, useTrackerStore } from './trackerStore';

const store = () => useTrackerStore.getState();
const newSkill = () =>
  store().addSkill('skill', {
    name: 'Drawing',
    icon: '🎨',
    color: 'plum',
    targetHours: 10_000,
    dailyGoalMinutes: 60,
    keepStreak: true,
    routineDays: [],
    domainId: null,
  });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 10, 9, 0));
  resetTrackerStore();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sessions', () => {
  it('logs, edits and deletes a session', () => {
    const skillId = newSkill();
    store().logSession(skillId, { day: '2026-03-10', minutes: 45, note: '' });
    const [session] = store().sessions;
    expect(session).toMatchObject({ skillId, minutes: 45, source: 'manual' });

    store().updateSession(session!.id, { day: '2026-03-09', minutes: 30, note: 'gesture' });
    expect(store().sessions[0]).toMatchObject({ day: '2026-03-09', minutes: 30, note: 'gesture' });

    store().deleteSession(session!.id);
    expect(store().sessions).toEqual([]);
  });

  it('deleting a skill removes its sessions and running timer', () => {
    const skillId = newSkill();
    store().logSession(skillId, { day: '2026-03-10', minutes: 45, note: '' });
    store().startTimer(skillId, null);

    store().deleteSkill(skillId);

    expect(store()).toMatchObject({ skills: [], sessions: [], activeTimer: null });
  });
});

describe('groups', () => {
  it('makes a group from its name, looking unlike the skill saved with it', () => {
    const id = store().joinDomain('  Visual   arts ', { icon: '🎨', color: 'cobalt' });
    const [group] = store().domains;
    expect(group).toMatchObject({ id, name: 'Visual arts' });
    expect(group!.icon).not.toBe('🎨');
    expect(group!.color).not.toBe('cobalt');
  });

  it('joins the group that already has the name', () => {
    const id = store().joinDomain('AI');
    expect(store().joinDomain(' ai ')).toBe(id);
    expect(store().domains).toHaveLength(1);
  });

  it('makes nothing from an empty name', () => {
    expect(store().joinDomain('   ')).toBeNull();
    expect(store().domains).toEqual([]);
  });

  it('fills a group with chosen skills and new ones, each with its own look', () => {
    const dribbling = newSkill();
    // Signed in, with nothing waiting, so every change must be queued to sync.
    useTrackerStore.setState({ sync: { ...initialSyncState, ownerId: 'user' } });
    const football = store().joinDomain('Football')!;
    store().changeDomainSkills(football, {
      join: [dribbling],
      create: [' Shooting ', '', 'Free kick'],
    });

    const { skills, sync } = store();
    expect(skills.map((skill) => skill.name)).toEqual(['Drawing', 'Shooting', 'Free kick']);
    expect(skills.every((skill) => skill.domainId === football)).toBe(true);
    expect(new Set(skills.map((skill) => skill.icon)).size).toBe(3);
    expect(new Set(skills.map((skill) => skill.color)).size).toBe(3);
    for (const skill of skills) expect(sync.pendingSkills[skill.id]?.op).toBe('upsert');
  });

  it('moves a skill from one group to another, and out again', () => {
    const skill = newSkill();
    const first = store().joinDomain('Football')!;
    const second = store().joinDomain('Fitness')!;
    store().changeDomainSkills(first, { join: [skill] });
    store().changeDomainSkills(second, { join: [skill] });
    expect(store().skills[0]!.domainId).toBe(second);

    // Leaving a group it is no longer in changes nothing.
    store().changeDomainSkills(first, { leave: [skill] });
    expect(store().skills[0]!.domainId).toBe(second);
    store().changeDomainSkills(second, { leave: [skill] });
    expect(store().skills[0]!.domainId).toBeNull();
  });

  it('starts new skills on the days the group already shares', () => {
    const skill = newSkill();
    store().setRoutine({ skillId: skill }, [1, 3]);
    const group = store().joinDomain('Football')!;
    store().changeDomainSkills(group, { join: [skill], create: ['Shooting'] });
    expect(store().skills[1]!.routineDays).toEqual([1, 3]);
  });

  it('never puts a habit in a group', () => {
    const habit = newSkill();
    store().updateSkill(habit, { ...store().skills[0]!, kind: 'habit' });
    const group = store().joinDomain('Football')!;
    store().changeDomainSkills(group, { join: [habit] });
    expect(store().skills[0]!.domainId).toBeNull();
  });
});

describe('timer', () => {
  it('saves what the session was about as its note', () => {
    const skillId = newSkill();
    store().startTimer(skillId, null, null, '  Module 11,\n gradient descent  ');
    expect(store().activeTimer?.note).toBe('Module 11, gradient descent');
    vi.advanceTimersByTime(30 * 60_000);
    expect(store().stopTimer()).toMatchObject({ note: 'Module 11, gradient descent' });
  });

  it('keeps a timer from before notes working, with an empty note', () => {
    const skillId = newSkill();
    store().startTimer(skillId, null);
    useTrackerStore.setState((state) => ({
      activeTimer: state.activeTimer && { ...state.activeTimer, note: undefined },
    }));
    vi.advanceTimersByTime(30 * 60_000);
    expect(store().stopTimer()).toMatchObject({ note: '', minutes: 30 });
  });

  it('saves the elapsed time as a session on the day it started', () => {
    const skillId = newSkill();
    vi.setSystemTime(new Date(2026, 2, 10, 23, 30));
    store().startTimer(skillId, null);
    vi.setSystemTime(new Date(2026, 2, 11, 0, 45));

    const saved = store().stopTimer();

    expect(saved).toMatchObject({ day: '2026-03-10', minutes: 75, source: 'timer' });
    expect(store().activeTimer).toBeNull();
    expect(store().sessions).toHaveLength(1);
  });

  it('saves a countdown as its planned length, however late it is stopped', () => {
    store().startTimer(newSkill(), 120 * 60);
    // The tab was closed and reopened five hours later.
    vi.advanceTimersByTime(5 * 60 * 60_000);

    expect(store().stopTimer()).toMatchObject({ minutes: 120, day: '2026-03-10' });
  });

  it('saves only the time spent when a countdown is stopped early', () => {
    store().startTimer(newSkill(), 120 * 60);
    vi.advanceTimersByTime(45 * 60_000);

    expect(store().stopTimer()).toMatchObject({ minutes: 45 });
  });

  it('leaves paused time out of the saved session', () => {
    store().startTimer(newSkill(), null);
    vi.advanceTimersByTime(20 * 60_000);
    store().pauseTimer();
    vi.advanceTimersByTime(45 * 60_000); // away from the desk
    store().resumeTimer();
    vi.advanceTimersByTime(10 * 60_000);

    expect(store().stopTimer()).toMatchObject({ minutes: 30 });
  });

  it('saves what was done when stopped while paused', () => {
    store().startTimer(newSkill(), 60 * 60);
    vi.advanceTimersByTime(25 * 60_000);
    store().pauseTimer();
    vi.advanceTimersByTime(3 * 60 * 60_000);

    expect(store().stopTimer()).toMatchObject({ minutes: 25 });
  });

  it('does not save a run shorter than a minute', () => {
    store().startTimer(newSkill(), null);
    vi.advanceTimersByTime(20_000);

    expect(store().stopTimer()).toBeNull();
    expect(store().sessions).toEqual([]);
  });
  it('saves only focus time from a Pomodoro session, never the breaks', () => {
    store().startTimer(newSkill(), 120 * 60, POMODORO_PLANS.classic);
    for (let round = 1; round <= 4; round += 1) {
      vi.advanceTimersByTime(25 * 60_000);
      expect(store().advancePomodoro()).toBe('break');
      vi.advanceTimersByTime((round === 4 ? 15 : 5) * 60_000);
      expect(store().advancePomodoro()).toBe('ready');
      vi.advanceTimersByTime(10 * 60_000); // slow to come back
      store().startNextRound();
    }
    vi.advanceTimersByTime(20 * 60_000);
    expect(store().advancePomodoro()).toBe('done');

    expect(store().stopTimer()).toMatchObject({ minutes: 120 });
  });

  it('never gives a stopwatch Pomodoro rounds', () => {
    store().startTimer(newSkill(), null, POMODORO_PLANS.classic);
    expect(store().activeTimer?.pomodoro).toBeNull();
  });
});

describe('streak switch', () => {
  it('turns a streak off and on and queues the change for sync', () => {
    store().adoptAccount('user-1');
    const id = newSkill();
    const rev = store().sync.rev;
    store().setKeepStreak(id, false);
    expect(store().skills.find((skill) => skill.id === id)?.keepStreak).toBe(false);
    expect(store().sync.pendingSkills[id]).toBeDefined();
    expect(store().sync.rev).toBeGreaterThan(rev);
    store().setKeepStreak(id, true);
    expect(store().skills.find((skill) => skill.id === id)?.keepStreak).toBe(true);
  });
});

describe('repeated looks', () => {
  it('gives the newer of two look-alikes its own icon and colour, and syncs it', () => {
    store().adoptAccount('user-1');
    const first = newSkill();
    const second = newSkill();
    const domainId = store().addDomain({ name: 'Art', icon: '🎨', color: 'plum' });
    const firstRev = store().sync.pendingSkills[first]!.rev;
    expect(store().fixRepeatedLooks()).toBe(2);
    const skills = store().skills;
    expect(skills.find((s) => s.id === first)).toMatchObject({ icon: '🎨', color: 'plum' });
    const changed = skills.find((s) => s.id === second)!;
    expect(changed.icon).not.toBe('🎨');
    expect(changed.color).not.toBe('plum');
    expect(store().domains[0]!.icon).not.toBe('🎨');
    expect(store().sync.pendingSkills[second]).toBeDefined();
    expect(store().sync.pendingSkills[first]!.rev).toBe(firstRev);
    expect(store().sync.pendingDomains[domainId]).toBeDefined();
    expect(store().fixRepeatedLooks()).toBe(0);
  });
});

describe('stored data from an older version', () => {
  it('keeps v14 debts as records that leave section balances alone', async () => {
    const debt = {
      id: '00000000-0000-4000-8000-0000000000d1',
      direction: 'borrowed',
      person: 'Bro',
      amount: 365000,
      day: '2026-11-01',
      dueDay: null,
      sectionId: '00000000-0000-4000-8000-0000000000e1',
      note: '',
      createdAt: 0,
    };
    localStorage.setItem(
      'tenk',
      JSON.stringify({ version: 14, state: { ...store(), debts: [debt] } }),
    );
    await useTrackerStore.persist.rehydrate();
    expect(store().debts).toEqual([{ ...debt, inBudget: false }]);
  });
});

describe('changing one day of the plan', () => {
  it('adds and skips days on a standalone tracker and syncs it', () => {
    store().adoptAccount('user-1');
    const id = newSkill();
    store().changeDayPlan({ skillId: id }, '2026-11-23', 'skip');
    expect(store().skills[0]).toMatchObject({ skippedDays: ['2026-11-23'], addedDays: [] });
    expect(store().sync.pendingSkills[id]).toBeDefined();
    store().changeDayPlan({ skillId: id }, '2026-11-23', 'reset');
    expect(store().skills[0]).toMatchObject({ skippedDays: [], addedDays: [] });
  });

  it('adds a day to a domain', () => {
    store().adoptAccount('user-1');
    const domainId = store().addDomain({ name: 'Problem solving', icon: '🧩', color: 'moss' });
    store().setRoutine({ domainId }, [1]);
    store().changeDayPlan({ domainId }, '2026-11-24', 'add');
    expect(store().domains[0]).toMatchObject({ addedDays: ['2026-11-24'] });
    expect(store().sync.pendingDomains[domainId]).toBeDefined();
  });
});

describe('to-do deadlines', () => {
  it('adds a to-do with a deadline, changes it and clears it', () => {
    store().adoptAccount('user-1');
    store().addTodo(
      'Finish the thesis draft',
      { domainId: null, skillId: null, day: '2026-11-23' },
      { deadline: '2026-12-01' },
    );
    const id = store().todos[0]!.id;
    expect(store().todos[0]?.deadline).toBe('2026-12-01');
    store().updateTodo(id, { deadline: '2026-12-05' });
    expect(store().todos[0]?.deadline).toBe('2026-12-05');
    store().updateTodo(id, { title: 'Finish the draft' });
    expect(store().todos[0]?.deadline).toBe('2026-12-05');
    store().updateTodo(id, { deadline: null });
    expect(store().todos[0]?.deadline).toBeNull();
    expect(store().sync.pendingTodos[id]).toBeDefined();
  });
});

describe('to-do links', () => {
  it('keeps web links only, adding https:// when it is left off', () => {
    store().adoptAccount('user-1');
    const place = { domainId: null, skillId: null, day: '2026-11-24' };
    store().addTodo('Watch the lecture', place, { url: 'youtube.com/watch?v=abc' });
    expect(store().todos[0]?.url).toBe('https://youtube.com/watch?v=abc');
    const id = store().todos[0]!.id;
    store().updateTodo(id, { url: 'javascript:alert(1)' });
    expect(store().todos[0]?.url).toBe('');
    store().updateTodo(id, { url: 'https://example.com/notes' });
    expect(store().todos[0]?.url).toBe('https://example.com/notes');
  });
});

describe('mind map branches', () => {
  beforeEach(() => resetTrackerStore());

  it('deletes a branch with what grows from it, and undoes that', () => {
    const mapId = store().addMindMap({ title: 'Travel', icon: '✈️', color: 'cobalt' })!;
    const india = store().addMindNode(mapId, null, 'India')!;
    store().addMindNode(mapId, india, 'Mumbai');
    store().addMindNode(mapId, null, 'Germany');

    const removed = store().deleteMindNode(india);
    expect(removed.map((n) => n.title).sort()).toEqual(['India', 'Mumbai']);
    expect(store().mindNodes.map((n) => n.title)).toEqual(['Germany']);

    store().restoreMindNodes(removed);
    expect(
      store()
        .mindNodes.map((n) => n.title)
        .sort(),
    ).toEqual(['Germany', 'India', 'Mumbai']);
  });

  it('does not bring back branches whose map is gone', () => {
    const mapId = store().addMindMap({ title: 'Travel', icon: '✈️', color: 'cobalt' })!;
    const india = store().addMindNode(mapId, null, 'India')!;
    const removed = store().deleteMindNode(india);
    store().deleteMindMap(mapId);
    store().restoreMindNodes(removed);
    expect(store().mindNodes).toEqual([]);
  });
});

describe('do first and when and where', () => {
  beforeEach(() => resetTrackerStore());

  it('makes room for three open to-dos a day, and a done one frees its place', () => {
    const today = '2026-12-24';
    const place = { domainId: null, skillId: null, day: today };
    for (const title of ['a', 'b', 'c', 'd']) store().addTodo(title, place);
    const ids = store().todos.map((todo) => todo.id);
    ids.slice(0, 2).forEach((id) => store().setTodoFocus(id, today));
    expect(canAddFocus(store().todos, today)).toBe(true);
    store().setTodoFocus(ids[2]!, today);
    expect(canAddFocus(store().todos, today)).toBe(false);
    store().toggleTodo(ids[0]!);
    expect(canAddFocus(store().todos, today)).toBe(true);
    // Yesterday's picks do not carry over.
    expect(store().todos.some((todo) => isFocus(todo, '2026-12-25'))).toBe(false);
  });

  it('keeps when and where through an edit of the tracker, and queues it for sync', () => {
    store().adoptAccount('user-1');
    const input = {
      name: 'Python',
      icon: '🐍',
      color: 'moss' as const,
      targetHours: 100,
      dailyGoalMinutes: 60,
      domainId: null,
      keepStreak: true,
      routineDays: [],
    };
    const id = store().addSkill('skill', input);
    store().setCue(id, '  After breakfast,\n at my desk ');
    expect(store().skills[0]?.cue).toBe('After breakfast, at my desk');
    store().updateSkill(id, { ...input, name: 'Python 3' });
    expect(store().skills[0]?.cue).toBe('After breakfast, at my desk');
    expect(store().sync.pendingSkills[id]?.op).toBe('upsert');
  });

  it('upgrading pulls rows changed since the release again, but no more', async () => {
    const upgrade = async (cursor: string) => {
      localStorage.setItem(
        'tenk',
        JSON.stringify({
          version: 18,
          state: { sync: { ...initialSyncState, ownerId: 'u', cursor, todoCursor: cursor } },
        }),
      );
      await useTrackerStore.persist.rehydrate();
      return store().sync;
    };
    const later = await upgrade('2026-12-26T08:00:00+00:00');
    expect(later.cursor).toBe('2026-12-24T00:00:00.000Z');
    expect(later.todoCursor).toBe('2026-12-24T00:00:00.000Z');
    expect(store().weeklyReviews).toEqual([]);
    const earlier = await upgrade('2026-12-01T08:00:00+00:00');
    expect(earlier.cursor).toBe('2026-12-01T08:00:00+00:00');
  });
});
