import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field, Input } from '../../components/Field';
import { cleanMindTitle, MIND_MAP_TITLE_MAX, type MindMap } from '../../domain/mindMaps';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { LookPicker } from '../appearance/LookPicker';
import { useLook } from '../appearance/useLook';
import formStyles from '../skills/SkillFormDialog.module.css';

interface MindMapDialogProps {
  /** The map to edit. Omit to start a new one. */
  map?: MindMap;
  /** How many branches the map holds, said when deleting it. */
  branches?: number;
  onClose: () => void;
  /** Called with the new map's id once it is made. */
  onCreated?: (id: string) => void;
  onDeleted?: () => void;
}

export function MindMapDialog({
  map,
  branches = 0,
  onClose,
  onCreated,
  onDeleted,
}: MindMapDialogProps) {
  const addMindMap = useTrackerStore((state) => state.addMindMap);
  const updateMindMap = useTrackerStore((state) => state.updateMindMap);
  const deleteMindMap = useTrackerStore((state) => state.deleteMindMap);
  const toast = useToastStore((state) => state.show);

  const [title, setTitle] = useState(map?.title ?? '');
  const look = useLook({ kind: 'mindMap', name: title, current: map });
  const { icon, color } = look;
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const clean = cleanMindTitle(title);
    if (clean === '') {
      setError('Name the idea in the middle of the map.');
      return;
    }
    const input = { title: clean, icon, color };
    if (map) {
      updateMindMap(map.id, input);
      toast('Changes saved');
      onClose();
      return;
    }
    const id = addMindMap(input);
    onClose();
    if (id) onCreated?.(id);
  };

  return (
    <Dialog title={map ? 'Edit mind map' : 'New mind map'} onClose={onClose}>
      <form onSubmit={submit} className={formStyles.form} data-color={color} noValidate>
        <Field
          label="What is it about?"
          hint="This sits in the middle. You grow branches out of it next."
        >
          {(id) => (
            <Input
              id={id}
              maxLength={MIND_MAP_TITLE_MAX}
              placeholder="Travel, machine learning, thesis ideas"
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          )}
        </Field>

        <LookPicker look={look} />

        {error && (
          <p className={formStyles.error} role="alert">
            {error}
          </p>
        )}

        {confirmDelete && map && (
          <p className={formStyles.error} role="alert">
            {branches === 0
              ? `Delete ${map.title}?`
              : `Delete ${map.title} and its ${branches} ${branches === 1 ? 'branch' : 'branches'}? This cannot be undone.`}
          </p>
        )}

        <div className={formStyles.actions}>
          {map &&
            (confirmDelete ? (
              <Button
                variant="danger"
                onClick={() => {
                  deleteMindMap(map.id);
                  toast(`Deleted ${map.title}`);
                  onClose();
                  onDeleted?.();
                }}
              >
                Delete map
              </Button>
            ) : (
              <Button variant="quiet" onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            ))}
          <span className={formStyles.spacer} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {map ? 'Save changes' : 'Start map'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
