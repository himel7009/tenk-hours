import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field, Input, Select } from '../../components/Field';
import { Toggle } from '../../components/Toggle';
import { WeekdayPicker } from '../../components/WeekdayPicker';
import type { Weekday } from '../../domain/routine';
import { DOMAIN_NAME_MAX, type DomainId } from '../../domain/domains';
import {
  DEFAULT_DAILY_GOAL_MINUTES,
  DEFAULT_TARGET_HOURS,
  SKILL_NAME_MAX,
  canJoinDomain,
  hasDailyGoal,
  type Skill,
  type TrackerKind,
} from '../../domain/types';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { LookPicker } from '../appearance/LookPicker';
import { useLook } from '../appearance/useLook';
import styles from './SkillFormDialog.module.css';

/** The Group list's last choice, which asks for a name. */
const NEW_GROUP = 'new';
const MAX_TARGET_HOURS = 100_000;
const MAX_DAILY_GOAL_MINUTES = 24 * 60;

const COPY: Record<TrackerKind, { noun: string; add: string; placeholder: string }> = {
  skill: { noun: 'skill', add: 'Add a skill', placeholder: 'Python, drawing, deep learning' },
  habit: { noun: 'habit', add: 'Add a habit', placeholder: 'Reading, exercise, meditation' },
  project: { noun: 'project', add: 'Add a project', placeholder: 'Thesis, portfolio site, an app' },
};

/** Skills and projects can be switched between; habits stay habits. */
const TRACK_AS: { kind: 'skill' | 'project'; label: string; hint: string }[] = [
  { kind: 'skill', label: 'Skill', hint: 'Hours towards a target, with a daily goal' },
  { kind: 'project', label: 'Project', hint: 'Time spent on it, no target' },
];

type SkillFormDialogProps = { onClose: () => void } & (
  | { /** The skill or habit to edit. */ skill: Skill; kind?: never }
  | {
      /** What to create. */
      kind: TrackerKind;
      /** The group a new skill starts in. */
      domainId?: DomainId | null;
      skill?: never;
    }
);

export function SkillFormDialog(props: SkillFormDialogProps) {
  const { skill, onClose } = props;
  const [kind, setKind] = useState<TrackerKind>(props.skill ? props.skill.kind : props.kind);
  const { noun, add, placeholder } = COPY[kind];

  const changeKind = (next: TrackerKind) => setKind(next);

  const navigate = useNavigate();
  const addSkill = useTrackerStore((state) => state.addSkill);
  const updateSkill = useTrackerStore((state) => state.updateSkill);
  const deleteSkill = useTrackerStore((state) => state.deleteSkill);
  const domains = useTrackerStore((state) => state.domains);
  const joinDomain = useTrackerStore((state) => state.joinDomain);
  const sessionCount = useTrackerStore(
    (state) => state.sessions.filter((session) => session.skillId === skill?.id).length,
  );
  const toast = useToastStore((state) => state.show);

  const [name, setName] = useState(skill?.name ?? '');
  const look = useLook({ kind, name, current: skill, exceptId: skill?.id });
  const { icon, color } = look;
  const [target, setTarget] = useState(String(skill?.targetHours ?? DEFAULT_TARGET_HOURS));
  const [dailyGoal, setDailyGoal] = useState(
    String(skill?.dailyGoalMinutes ?? DEFAULT_DAILY_GOAL_MINUTES),
  );
  // A group's id, '' for none or NEW_GROUP for one named below.
  const [group, setGroup] = useState<DomainId>(
    (props.skill ? props.skill.domainId : props.domainId) ?? '',
  );
  const [newGroup, setNewGroup] = useState('');
  // Everything new starts with a streak; it is one switch away from off.
  const [keepStreak, setKeepStreak] = useState(skill?.keepStreak ?? true);
  const skills = useTrackerStore((state) => state.skills);
  // A new skill starts on the days its group's skills already share.
  const daysInDomain = (id: DomainId | null) =>
    skills.find((s) => id !== null && s.domainId === id && s.id !== skill?.id)?.routineDays;
  const [routineDays, setRoutineDays] = useState<Weekday[]>(() => [
    ...(skill?.routineDays ?? daysInDomain(props.skill ? null : (props.domainId ?? null)) ?? []),
  ]);
  const [daysTouched, setDaysTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    const targetHours = Number(target);
    const dailyGoalMinutes = Number(dailyGoal);

    if (trimmed === '') {
      setError(`Give the ${noun} a name.`);
      return;
    }
    if (
      kind === 'skill' &&
      (!Number.isInteger(targetHours) || targetHours < 1 || targetHours > MAX_TARGET_HOURS)
    ) {
      setError(`Set a target between 1 and ${MAX_TARGET_HOURS.toLocaleString()} hours.`);
      return;
    }
    const withGoal = hasDailyGoal({ kind, keepStreak });
    if (
      withGoal &&
      (!Number.isInteger(dailyGoalMinutes) ||
        dailyGoalMinutes < 1 ||
        dailyGoalMinutes > MAX_DAILY_GOAL_MINUTES)
    ) {
      setError('Set a daily goal between 1 and 1,440 minutes.');
      return;
    }

    const makesGroup = canJoinDomain(kind) && group === NEW_GROUP;
    if (makesGroup && newGroup.trim() === '') {
      setError('Name the new group, or choose No group.');
      return;
    }
    const domainId = makesGroup ? joinDomain(newGroup, { icon, color }) : group || null;

    // Fields a kind does not use keep their last valid value, so switching a
    // project back to a skill restores its target and daily goal.
    const input = {
      name: trimmed,
      icon,
      color,
      targetHours: kind === 'skill' ? targetHours : (skill?.targetHours ?? DEFAULT_TARGET_HOURS),
      dailyGoalMinutes: withGoal
        ? dailyGoalMinutes
        : (skill?.dailyGoalMinutes ?? DEFAULT_DAILY_GOAL_MINUTES),
      domainId: canJoinDomain(kind) ? domainId : null,
      keepStreak,
      routineDays,
    };
    if (skill) {
      updateSkill(skill.id, { ...input, kind });
      toast('Changes saved');
    } else {
      void navigate(`/skills/${addSkill(kind, input)}`);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!skill) return;
    deleteSkill(skill.id);
    toast(`Deleted ${skill.name}`);
    void navigate('/skills');
  };

  return (
    <Dialog title={skill ? `Edit ${noun}` : add} onClose={onClose}>
      <form onSubmit={handleSubmit} className={styles.form} data-color={color} noValidate>
        {kind !== 'habit' && (
          <fieldset className={styles.trackAs}>
            <legend>Track as</legend>
            {TRACK_AS.map((option) => (
              <label key={option.kind} className={styles.trackOption}>
                <input
                  type="radio"
                  name="track-as"
                  className="visually-hidden"
                  checked={kind === option.kind}
                  onChange={() => changeKind(option.kind)}
                />
                <strong>{option.label}</strong>
                <span>{option.hint}</span>
              </label>
            ))}
          </fieldset>
        )}

        <Field label="Name">
          {(id) => (
            <Input
              id={id}
              type="text"
              maxLength={SKILL_NAME_MAX}
              placeholder={placeholder}
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>

        <LookPicker look={look} />

        {canJoinDomain(kind) && (
          <Field
            label="Group (optional)"
            hint="Puts related skills together and adds up their hours, such as AI for machine learning and deep learning."
          >
            {(id) => (
              <Select
                id={id}
                value={group}
                onChange={(event) => {
                  const next = event.target.value;
                  setGroup(next);
                  const shared = daysInDomain(next || null);
                  if (!skill && !daysTouched && shared) setRoutineDays([...shared]);
                }}
              >
                <option value="">No group</option>
                {domains.map((domain) => (
                  <option key={domain.id} value={domain.id}>
                    {domain.icon} {domain.name}
                  </option>
                ))}
                <option value={NEW_GROUP}>New group…</option>
              </Select>
            )}
          </Field>
        )}

        {canJoinDomain(kind) && group === NEW_GROUP && (
          <Field label="New group name">
            {(id) => (
              <Input
                id={id}
                type="text"
                maxLength={DOMAIN_NAME_MAX}
                placeholder="AI, music, languages"
                autoFocus
                value={newGroup}
                onChange={(event) => setNewGroup(event.target.value)}
              />
            )}
          </Field>
        )}

        <Toggle
          label="Keep a streak"
          checked={keepStreak}
          onChange={setKeepStreak}
          hint={
            keepStreak
              ? 'Counts the days in a row you reach the daily goal. Days off your routine never break it.'
              : kind === 'project'
                ? 'Turn on to give the project a daily goal and a streak.'
                : 'No streak to keep up. Your hours, activity map and daily goal stay.'
          }
        />

        <WeekdayPicker
          legend="Days you plan to work on it"
          hint="Days off never break a streak"
          value={routineDays}
          onChange={(days) => {
            setRoutineDays(days);
            setDaysTouched(true);
          }}
        />

        {(hasDailyGoal({ kind, keepStreak }) || kind === 'skill') && (
          <div className={styles.numbers}>
            {hasDailyGoal({ kind, keepStreak }) && (
              <Field
                label="Daily goal, minutes"
                hint={
                  keepStreak
                    ? 'A day counts towards your streak once you reach this.'
                    : "Shown as today's target on the Today page."
                }
              >
                {(id) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_DAILY_GOAL_MINUTES}
                    value={dailyGoal}
                    onChange={(event) => setDailyGoal(event.target.value)}
                  />
                )}
              </Field>
            )}

            {kind === 'skill' && (
              <Field label="Target hours" hint="10,000 is the classic figure.">
                {(id) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_TARGET_HOURS}
                    value={target}
                    onChange={(event) => setTarget(event.target.value)}
                  />
                )}
              </Field>
            )}
          </div>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          {skill &&
            (confirmingDelete ? (
              <Button variant="danger" onClick={handleDelete}>
                {sessionCount > 0
                  ? `Delete ${noun} and ${sessionCount} session${sessionCount === 1 ? '' : 's'}`
                  : 'Confirm delete'}
              </Button>
            ) : (
              <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
                Delete {noun}
              </Button>
            ))}
          <span className={styles.spacer} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {skill ? 'Save changes' : `Add ${noun}`}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
