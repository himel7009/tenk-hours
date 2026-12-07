import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import type { DayKey } from '../../domain/dates';
import { formatDay, formatDuration, formatHours } from '../../domain/format';
import { projectStats } from '../../domain/projectStats';
import type { Progress } from '../../domain/progress';
import { hasDailyGoal, keepsStreak, type Skill } from '../../domain/types';
import { StreakBadge } from '../progress/StreakBadge';
import { useToday } from '../progress/useNow';
import { useSkillProgress } from '../progress/useProgress';
import { WeekStrip } from '../progress/WeekStrip';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { usePomodoroPlan } from '../timer/usePomodoroPlan';
import { useTimer } from '../timer/useTimer';
import { SessionNoteField } from '../timer/SessionNoteField';
import { cleanSessionNote } from '../../domain/timer';
import styles from './SkillCard.module.css';
import { SkillFormDialog } from './SkillFormDialog';

interface SkillCardProps {
  skill: Skill;
  /** Name the domain on the card, for lists outside the domain's own panel. */
  showDomain?: boolean;
}

interface CardSummary {
  /** The one figure that leads the card, set large. */
  figure: string;
  /** What the figure is, in small type beside it. */
  unit: string;
  /** How full the bar is, or null for no bar. */
  fraction: number | null;
  caption: string;
}

/** Skills measure the long haul to the next milestone. */
function summarizeSkill(skill: Skill, progress: Progress): CardSummary {
  // Against 10,000 hours a bar barely moves, so measure to the next milestone.
  const milestone = progress.nextMilestoneHours ?? skill.targetHours;
  const fraction = Math.min(1, progress.loggedMinutes / (milestone * 60));
  return {
    figure: formatHours(progress.loggedMinutes),
    unit: `of ${skill.targetHours.toLocaleString()} hours`,
    fraction,
    caption:
      progress.nextMilestoneHours === null
        ? 'Target reached'
        : `${Math.floor(fraction * 100)}% of the way to ${milestone.toLocaleString()}h`,
  };
}

/** Habits measure today against the daily goal. */
function summarizeHabit(skill: Skill, progress: Progress): CardSummary {
  const remaining = skill.dailyGoalMinutes - progress.minutesToday;
  return {
    figure: formatDuration(progress.minutesToday),
    unit: `of ${formatDuration(skill.dailyGoalMinutes)} today`,
    fraction: Math.min(1, progress.minutesToday / skill.dailyGoalMinutes),
    caption: remaining <= 0 ? 'Done for today' : `${formatDuration(remaining)} to go today`,
  };
}

/** Projects just add up time: no target, no goal, so no bar. */
function summarizeProject(progress: Progress, today: DayKey): CardSummary {
  const { weekMinutes, lastDay } = projectStats(progress.byDay, today);
  const last =
    lastDay === null
      ? 'Not started yet'
      : lastDay === today
        ? 'Worked on today'
        : `Last worked on ${formatDay(lastDay, today)}`;
  return {
    figure: formatDuration(progress.loggedMinutes),
    unit: 'in all',
    fraction: null,
    caption: weekMinutes > 0 ? `${formatDuration(weekMinutes)} this week. ${last}.` : `${last}.`,
  };
}

/** The quick start runs a countdown of the daily goal, or a stopwatch without one. */
function withGoalSeconds(skill: Skill): number | null {
  return hasDailyGoal(skill) ? skill.dailyGoalMinutes * 60 : null;
}

const NOUNS = { skill: 'skill', habit: 'habit', project: 'project' } as const;

export function SkillCard({ skill, showDomain = false }: SkillCardProps) {
  const today = useToday();
  const progress = useSkillProgress(skill);
  const { activeTimer, start } = useTimer();
  const { plan } = usePomodoroPlan();
  const running = activeTimer?.skillId === skill.id;
  const deleteSkill = useTrackerStore((state) => state.deleteSkill);
  const setKeepStreak = useTrackerStore((state) => state.setKeepStreak);
  const toggleStreak = () => {
    const on = !skill.keepStreak;
    setKeepStreak(skill.id, on);
    useToastStore
      .getState()
      .show(
        on
          ? `Keeping a streak on ${skill.name}.`
          : `Streak off for ${skill.name}. Its hours and activity stay.`,
      );
  };
  const domain = useTrackerStore((state) =>
    showDomain ? state.domains.find((candidate) => candidate.id === skill.domainId) : undefined,
  );
  const sessionCount = useTrackerStore(
    (state) => state.sessions.filter((session) => session.skillId === skill.id).length,
  );
  const toast = useToastStore((state) => state.show);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Null until Start is pressed; then the note asked for before the timer runs.
  const [startNote, setStartNote] = useState<string | null>(null);
  const goalSeconds = withGoalSeconds(skill);
  const noun = NOUNS[skill.kind];
  const withGoal = hasDailyGoal(skill);
  const streakOn = withGoal && keepsStreak(skill);

  const handleDelete = () => {
    deleteSkill(skill.id);
    toast(`Deleted ${skill.name}`);
  };
  const { figure, unit, fraction, caption } =
    skill.kind === 'habit'
      ? summarizeHabit(skill, progress)
      : skill.kind === 'project'
        ? summarizeProject(progress, today)
        : summarizeSkill(skill, progress);

  return (
    <li className={styles.card} data-color={skill.color}>
      {/* Icon and shortcuts share the top row, so the name below gets the
          card's full width and long names wrap between words. */}
      <Link to={`/skills/${skill.id}`} className={styles.main}>
        <span className={styles.icon} aria-hidden="true">
          {skill.icon}
        </span>
        <span className={styles.heading}>
          <span className={styles.name}>{skill.name}</span>
          {showDomain && domain && (
            <span className={styles.domainTag}>
              {domain.icon} {domain.name}
            </span>
          )}
        </span>
        <span className={`tabular ${styles.figureLine}`}>
          <span className={styles.figure}>{figure}</span> <span>{unit}</span>
        </span>
        {fraction !== null && (
          <span className={styles.bar} aria-hidden="true">
            <span className={styles.barFill} style={{ width: `${fraction * 100}%` }} />
          </span>
        )}
        <span className={`tabular ${styles.caption}`}>{caption}</span>
      </Link>

      <div className={styles.shortcuts}>
        <button
          type="button"
          className={styles.shortcut}
          data-on={skill.keepStreak}
          onClick={toggleStreak}
          aria-pressed={skill.keepStreak}
          aria-label={`Keep a streak on ${skill.name}`}
          title={
            skill.keepStreak ? 'Streak on. Click to turn it off' : 'Streak off. Click to keep one'
          }
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8.3 1.5c.4 2.2-.6 3.3-1.6 4.4C5.6 7.1 4.5 8.3 4.5 10.3a3.5 3.5 0 0 0 7 0c0-1.2-.4-2.1-1-2.9-.3.8-.7 1.3-1.3 1.6.4-2.6.3-5.4-.9-7.5Z" />
          </svg>
        </button>
        <button
          type="button"
          className={styles.shortcut}
          onClick={() => setEditing(true)}
          aria-label={`Edit ${skill.name}`}
          title={`Edit ${noun}`}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M11.3 1.9a1.5 1.5 0 0 1 2.1 0l.7.7a1.5 1.5 0 0 1 0 2.1l-8 8-3.3.8.8-3.3 7.7-8.3Z" />
          </svg>
        </button>
        <button
          type="button"
          className={`${styles.shortcut} ${styles.shortcutDanger}`}
          onClick={() => setConfirmingDelete(true)}
          aria-label={`Delete ${skill.name}`}
          title={`Delete ${noun}`}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.6 9.5h6.8L12 4M6.7 6.5V11M9.3 6.5V11" />
          </svg>
        </button>
      </div>

      {confirmingDelete ? (
        <div className={styles.confirm} role="alertdialog" aria-label={`Delete ${skill.name}`}>
          <p>
            Delete this {noun}
            {sessionCount > 0 && ` and its ${sessionCount} session${sessionCount === 1 ? '' : 's'}`}
            ? This cannot be undone.
          </p>
          <div className={styles.confirmActions}>
            <Button size="sm" variant="quiet" onClick={() => setConfirmingDelete(false)} autoFocus>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onClick={handleDelete}>
              Delete {noun}
            </Button>
          </div>
        </div>
      ) : startNote !== null ? (
        <form
          className={styles.confirm}
          onSubmit={(event) => {
            event.preventDefault();
            if (cleanSessionNote(startNote) === '' || activeTimer) return;
            start(skill.id, goalSeconds, plan, startNote);
            setStartNote(null);
          }}
        >
          <SessionNoteField
            skillId={skill.id}
            value={startNote}
            onChange={setStartNote}
            autoFocus
          />
          <div className={styles.confirmActions}>
            <Button size="sm" variant="quiet" onClick={() => setStartNote(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="primary"
              disabled={cleanSessionNote(startNote) === '' || Boolean(activeTimer)}
            >
              {goalSeconds === null ? 'Start timer' : `Start ${formatDuration(goalSeconds / 60)}`}
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.footer}>
          <div className={styles.streak}>
            {streakOn ? (
              <StreakBadge streak={progress.streak} dayOff={!progress.plannedToday} />
            ) : (
              <span className={`tabular ${styles.today}`}>
                {progress.minutesToday > 0
                  ? `${formatDuration(progress.minutesToday)} today`
                  : progress.plannedToday
                    ? 'Nothing today'
                    : 'Day off today'}
              </span>
            )}
            <WeekStrip
              // Without a goal, any time at all fills the day.
              completedDays={withGoal ? progress.completedDays : new Set(progress.byDay.keys())}
              doneLabel={withGoal ? undefined : 'worked on'}
              activeDays={progress.byDay}
              today={today}
            />
          </div>
          <Button
            size="sm"
            // Asks what the session is about before the timer starts.
            onClick={() => setStartNote('')}
            disabled={Boolean(activeTimer)}
          >
            {running
              ? 'Timer running'
              : !withGoal
                ? 'Start timer'
                : `Start ${formatDuration(skill.dailyGoalMinutes)}`}
          </Button>
        </div>
      )}

      {editing && <SkillFormDialog skill={skill} onClose={() => setEditing(false)} />}
    </li>
  );
}
