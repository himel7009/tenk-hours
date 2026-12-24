import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field, Input } from '../../components/Field';
import { DOMAIN_NAME_MAX, type Domain } from '../../domain/domains';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { LookPicker } from '../appearance/LookPicker';
import { useLook } from '../appearance/useLook';
import formStyles from '../skills/SkillFormDialog.module.css';

interface DomainFormDialogProps {
  domain: Domain;
  onClose: () => void;
}

/** Renames, restyles or deletes a group. Groups are made from the skill form. */
export function DomainFormDialog({ domain, onClose }: DomainFormDialogProps) {
  const updateDomain = useTrackerStore((state) => state.updateDomain);
  const deleteDomain = useTrackerStore((state) => state.deleteDomain);
  const skillCount = useTrackerStore(
    (state) => state.skills.filter((skill) => skill.domainId === domain.id).length,
  );
  const toast = useToastStore((state) => state.show);

  const [name, setName] = useState(domain.name);
  const look = useLook({ kind: 'domain', name, current: domain, exceptId: domain.id });
  const { icon, color } = look;
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === '') {
      setError('Give the group a name.');
      return;
    }

    updateDomain(domain.id, { name: trimmed, icon, color });
    toast('Changes saved');
    onClose();
  };

  const handleDelete = () => {
    deleteDomain(domain.id);
    toast(`Deleted ${domain.name}. Its skills were kept.`);
    onClose();
  };

  return (
    <Dialog title="Edit group" onClose={onClose}>
      <form onSubmit={handleSubmit} className={formStyles.form} data-color={color} noValidate>
        <Field label="Name" hint="Its hours are the total of the skills and projects in it.">
          {(id) => (
            <Input
              id={id}
              type="text"
              maxLength={DOMAIN_NAME_MAX}
              placeholder="AI, music, languages"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>

        <LookPicker look={look} />

        {error && (
          <p className={formStyles.error} role="alert">
            {error}
          </p>
        )}

        <div className={formStyles.actions}>
          {confirmingDelete ? (
            <Button variant="danger" onClick={handleDelete}>
              {skillCount > 0
                ? `Delete group, keep its ${skillCount} skill${skillCount === 1 ? '' : 's'}`
                : 'Confirm delete'}
            </Button>
          ) : (
            <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
              Delete group
            </Button>
          )}
          <span className={formStyles.spacer} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
