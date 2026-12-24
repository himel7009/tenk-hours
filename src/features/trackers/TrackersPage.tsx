import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../../components/Button';
import { usePersistentState } from '../../components/usePersistentState';
import type { Domain, DomainId } from '../../domain/domains';
import type { Skill, TrackerKind } from '../../domain/types';
import { useTrackerStore } from '../../store/trackerStore';
import { BadHabitCard } from '../badHabits/BadHabitCard';
import { BadHabitFormDialog } from '../badHabits/BadHabitFormDialog';
import { LockScreen } from '../badHabits/LockScreen';
import { useBadHabitsLocked, useLockSession } from '../badHabits/lockSession';
import { PinDialog } from '../badHabits/PinDialog';
import { useUnansweredBadHabits } from '../badHabits/useBadHabitProgress';
import { DomainFormDialog } from '../domains/DomainFormDialog';
import { DomainPanel } from '../domains/DomainPanel';
import { SkillCard } from '../skills/SkillCard';
import { SkillFormDialog } from '../skills/SkillFormDialog';
import { TrackerTabs } from './TrackerTabs';
import styles from './TrackersPage.module.css';

type DialogState =
  | { type: 'tracker'; kind: TrackerKind; domainId: DomainId | null }
  | { type: 'domain'; domain?: Domain }
  | { type: 'bad' }
  | { type: 'pin' }
  | null;

type TabId = 'skills' | 'habits' | 'projects' | 'domains' | 'bad';

const TAB_COPY: Record<TabId, { label: string; note: string; empty: string; add: string }> = {
  domains: {
    label: 'Domains',
    note: 'A domain is a folder for related skills and projects, with all their hours added up.',
    empty:
      'No domains yet. Add one, such as AI, to group skills like machine learning and deep learning.',
    add: 'Add domain',
  },
  skills: {
    label: 'Skills',
    note: 'Things you want to get good at, counted towards 10,000 hours.',
    empty: 'No skills yet. Add something you are learning, such as Python or drawing.',
    add: 'Add skill',
  },
  projects: {
    label: 'Projects',
    note: 'Work you put time into with no hour target, such as a thesis or an app.',
    empty: 'No projects yet. Add the thing you are building, such as your thesis.',
    add: 'Add project',
  },
  habits: {
    label: 'Habits',
    note: 'Things you want to do every day.',
    empty: 'No habits yet. Add one, such as reading or exercise.',
    add: 'Add habit',
  },
  bad: {
    label: 'Bad habits',
    note: 'Things you want to stay away from. Answer once a day: did you avoid it?',
    empty: 'No bad habits yet. Add one you want to quit, such as doomscrolling.',
    add: 'Add bad habit',
  },
};

const TAB_KIND: Record<Exclude<TabId, 'domains' | 'bad'>, TrackerKind> = {
  skills: 'skill',
  projects: 'project',
  habits: 'habit',
};

const isTab = (value: string | null): value is TabId => value !== null && value in TAB_COPY;

/** Everything being tracked, one kind per tab. `?tab=bad` opens a given tab. */
export function TrackersPage() {
  const skills = useTrackerStore((state) => state.skills);
  const domains = useTrackerStore((state) => state.domains);
  const badHabits = useTrackerStore((state) => state.badHabits);
  const unanswered = useUnansweredBadHabits();
  const hasLock = useTrackerStore((state) => state.badHabitLock !== null);
  const locked = useBadHabitsLocked();
  const lockNow = useLockSession((state) => state.lock);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [params, setParams] = useSearchParams();
  const [savedTab, setSavedTab] = usePersistentState<TabId>('tenk.trackersTab', 'skills');
  const asked = params.get('tab');
  const tab = isTab(asked) ? asked : isTab(savedTab) ? savedTab : 'skills';
  const setTab = (next: TabId) => {
    setSavedTab(next);
    // In the address too, so Back returns to the tab that was open.
    setParams({ tab: next }, { replace: true });
  };

  // Unlocked bad habits lock again on leaving their tab or this page, and
  // whenever the app goes to the background.
  useEffect(() => {
    if (tab !== 'bad') lockNow();
  }, [tab, lockNow]);
  useEffect(() => {
    const lockWhenHidden = () => {
      if (document.visibilityState === 'hidden') lockNow();
    };
    document.addEventListener('visibilitychange', lockWhenHidden);
    return () => {
      document.removeEventListener('visibilitychange', lockWhenHidden);
      lockNow();
    };
  }, [lockNow]);

  const addTracker = (kind: TrackerKind, domainId: DomainId | null = null) =>
    setDialog({ type: 'tracker', kind, domainId });

  const lists: Record<Exclude<TabId, 'domains' | 'bad'>, Skill[]> = {
    // Every one, so none has to be looked for inside a domain; cards name it.
    skills: skills.filter((skill) => skill.kind === 'skill'),
    projects: skills.filter((skill) => skill.kind === 'project'),
    habits: skills.filter((skill) => skill.kind === 'habit'),
  };
  const copy = TAB_COPY[tab];

  return (
    <>
      <h1 className={styles.heading}>Skills & habits</h1>
      <TrackerTabs
        tabs={[
          { id: 'skills', label: 'Skills', count: lists.skills.length },
          { id: 'habits', label: 'Habits', count: lists.habits.length },
          { id: 'projects', label: 'Projects', count: lists.projects.length },
          { id: 'domains', label: 'Domains', count: domains.length },
          {
            id: 'bad',
            label: 'Bad habits',
            // While locked, not even how many there are is shown.
            count: locked ? null : badHabits.length,
            // Shown on the tab so a missing answer is hard to miss.
            alert: !locked && unanswered > 0 ? `${unanswered} to answer today` : undefined,
          },
        ]}
        selected={tab}
        onSelect={setTab}
        label="Your skills and habits"
      >
        <div className={styles.panelHead}>
          <p className={styles.note}>{copy.note}</p>
          {tab === 'bad' && !locked && (
            <Button variant="quiet" onClick={hasLock ? lockNow : () => setDialog({ type: 'pin' })}>
              {hasLock ? 'Lock now' : 'Lock with a PIN'}
            </Button>
          )}
          {!(tab === 'bad' && locked) && (
            <Button
              variant="primary"
              onClick={() =>
                tab === 'domains'
                  ? setDialog({ type: 'domain' })
                  : tab === 'bad'
                    ? setDialog({ type: 'bad' })
                    : addTracker(TAB_KIND[tab])
              }
            >
              {copy.add}
            </Button>
          )}
        </div>

        {tab === 'bad' ? (
          locked ? (
            <LockScreen />
          ) : badHabits.length === 0 ? (
            <p className={styles.empty}>{copy.empty}</p>
          ) : (
            <ul className={styles.cards}>
              {badHabits.map((habit) => (
                <BadHabitCard key={habit.id} habit={habit} />
              ))}
            </ul>
          )
        ) : tab === 'domains' ? (
          domains.length === 0 ? (
            <p className={styles.empty}>{copy.empty}</p>
          ) : (
            <ul>
              {domains.map((domain) => (
                <DomainPanel
                  key={domain.id}
                  domain={domain}
                  onEdit={() => setDialog({ type: 'domain', domain })}
                  onAddSkill={() => addTracker('skill', domain.id)}
                />
              ))}
            </ul>
          )
        ) : lists[tab].length === 0 ? (
          <p className={styles.empty}>{copy.empty}</p>
        ) : (
          <ul className={styles.cards}>
            {lists[tab].map((skill) => (
              <SkillCard key={skill.id} skill={skill} showDomain />
            ))}
          </ul>
        )}
      </TrackerTabs>
      {dialog?.type === 'tracker' && (
        <SkillFormDialog
          kind={dialog.kind}
          domainId={dialog.domainId}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'domain' && (
        <DomainFormDialog domain={dialog.domain} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'bad' && <BadHabitFormDialog onClose={() => setDialog(null)} />}
      {dialog?.type === 'pin' && <PinDialog mode="set" onClose={() => setDialog(null)} />}
    </>
  );
}
