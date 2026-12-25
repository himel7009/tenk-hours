import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field, Input } from '../../components/Field';
import {
  DOMAIN_NAME_MAX,
  cleanDomainName,
  findDomainByName,
  type Domain,
} from '../../domain/domains';
import { SKILL_NAME_MAX, canJoinDomain, cleanSkillName, type SkillId } from '../../domain/types';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { LookPicker } from '../appearance/LookPicker';
import { useLook } from '../appearance/useLook';
import formStyles from '../skills/SkillFormDialog.module.css';
import styles from './DomainFormDialog.module.css';

interface DomainFormDialogProps {
  /** The group to edit. Omit to make a new one. */
  domain?: Domain;
  /** Called after a new group is saved. */
  onCreated?: () => void;
  onClose: () => void;
}

/** Makes a group, or renames, restyles or deletes one, and picks what is in it. */
export function DomainFormDialog({ domain, onCreated, onClose }: DomainFormDialogProps) {
  const domains = useTrackerStore((state) => state.domains);
  const skills = useTrackerStore((state) => state.skills);
  const addDomain = useTrackerStore((state) => state.addDomain);
  const updateDomain = useTrackerStore((state) => state.updateDomain);
  const changeDomainSkills = useTrackerStore((state) => state.changeDomainSkills);
  const deleteDomain = useTrackerStore((state) => state.deleteDomain);
  const toast = useToastStore((state) => state.show);

  const [name, setName] = useState(domain?.name ?? '');
  const look = useLook({ kind: 'domain', name, current: domain, exceptId: domain?.id });
  const { icon, color } = look;
  // Only what was ticked or unticked here, so a change synced meanwhile is kept.
  const [picked, setPicked] = useState<ReadonlyMap<SkillId, boolean>>(new Map());
  const [newSkills, setNewSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const choices = skills.filter((skill) => canJoinDomain(skill.kind));
  const skillCount = choices.filter((skill) => skill.domainId === domain?.id).length;
  const otherGroup = (id: string | null) =>
    id === null || id === domain?.id ? undefined : domains.find((d) => d.id === id)?.name;

  /** The new skills with the one still in the field, leaving out repeats. */
  const withTyped = () => {
    const typed = cleanSkillName(newSkill);
    const repeated = newSkills.some((other) => other.toLowerCase() === typed.toLowerCase());
    return typed === '' || repeated ? newSkills : [...newSkills, typed];
  };
  const addTyped = () => {
    setNewSkills(withTyped());
    setNewSkill('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = cleanDomainName(name);
    if (cleaned === '') {
      setError('Give the group a name.');
      return;
    }
    const existing = domain ? undefined : findDomainByName(domains, cleaned);
    if (existing) {
      setError(`You already have a group called ${existing.name}. Edit it to change its skills.`);
      return;
    }

    const input = { name: cleaned, icon, color };
    const id = domain ? domain.id : addDomain(input);
    if (domain) updateDomain(id, input);
    const ids = (ticked: boolean) =>
      [...picked].filter(([, value]) => value === ticked).map(([skillId]) => skillId);
    changeDomainSkills(id, { join: ids(true), leave: ids(false), create: withTyped() });

    toast(domain ? 'Changes saved' : `Created ${cleaned}`);
    onClose();
    if (!domain) onCreated?.();
  };

  const handleDelete = () => {
    if (!domain) return;
    deleteDomain(domain.id);
    toast(`Deleted ${domain.name}. Its skills were kept.`);
    onClose();
  };

  return (
    <Dialog title={domain ? 'Edit group' : 'New group'} onClose={onClose}>
      <form onSubmit={handleSubmit} className={formStyles.form} data-color={color} noValidate>
        <Field label="Name" hint="Its hours are the total of the skills and projects in it.">
          {(id) => (
            <Input
              id={id}
              type="text"
              maxLength={DOMAIN_NAME_MAX}
              placeholder="Football, music, languages"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>

        {choices.length > 0 && (
          <fieldset className={styles.choices}>
            <legend>Choose from what you have</legend>
            <ul className={styles.list}>
              {choices.map((skill) => {
                const elsewhere = otherGroup(skill.domainId);
                const notes = [
                  skill.kind === 'project' && 'Project',
                  elsewhere && `Now in ${elsewhere}`,
                ].filter(Boolean);
                return (
                  <li key={skill.id}>
                    <label className={styles.choice}>
                      <input
                        type="checkbox"
                        checked={
                          picked.get(skill.id) ??
                          (domain !== undefined && skill.domainId === domain.id)
                        }
                        onChange={(event) =>
                          setPicked(new Map(picked).set(skill.id, event.target.checked))
                        }
                      />
                      <span aria-hidden="true">{skill.icon}</span>
                      <span className={styles.choiceName}>
                        {skill.name}
                        {notes.length > 0 && <small>{notes.join('. ')}</small>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        )}

        <div>
          <Field
            label="Add new skills (optional)"
            hint="Each starts with a one hour daily goal and a 10,000 hour target. You can change that on the skill later."
          >
            {(id) => (
              <span className={styles.addRow}>
                <Input
                  id={id}
                  type="text"
                  maxLength={SKILL_NAME_MAX}
                  placeholder="Dribbling, then press Enter"
                  value={newSkill}
                  onChange={(event) => setNewSkill(event.target.value)}
                  onKeyDown={(event) => {
                    // Enter adds the skill; with nothing typed it saves the group.
                    // While a word is being composed, Enter only finishes the word.
                    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                    if (newSkill.trim() === '') return;
                    event.preventDefault();
                    addTyped();
                  }}
                />
                <Button onClick={addTyped} disabled={newSkill.trim() === ''}>
                  Add
                </Button>
              </span>
            )}
          </Field>
          {newSkills.length > 0 && (
            <ul className={styles.added} aria-label="New skills in this group">
              {newSkills.map((added) => (
                <li key={added}>
                  <span>{added}</span>
                  <Button
                    size="sm"
                    variant="quiet"
                    aria-label={`Remove ${added}`}
                    onClick={() => setNewSkills(newSkills.filter((other) => other !== added))}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <LookPicker look={look} />

        {error && (
          <p className={formStyles.error} role="alert">
            {error}
          </p>
        )}

        <div className={formStyles.actions}>
          {domain &&
            (confirmingDelete ? (
              <Button variant="danger" onClick={handleDelete}>
                {skillCount > 0
                  ? `Delete group, keep its ${skillCount} skill${skillCount === 1 ? '' : 's'}`
                  : 'Confirm delete'}
              </Button>
            ) : (
              <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
                Delete group
              </Button>
            ))}
          <span className={formStyles.spacer} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {domain ? 'Save changes' : 'Create group'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
