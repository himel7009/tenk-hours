import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field, Input, Textarea } from '../../components/Field';
import { Toggle } from '../../components/Toggle';
import {
  cleanMindTitle,
  MIND_NODE_NOTE_MAX,
  MIND_NODE_TITLE_MAX,
  type MindTreeNode,
} from '../../domain/mindMaps';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import formStyles from '../skills/SkillFormDialog.module.css';
import styles from './mindMaps.module.css';

interface BranchDialogProps {
  branch: MindTreeNode;
  /** What it grows from: the map's title or the parent branch's. */
  parentTitle: string;
  isFirst: boolean;
  isLast: boolean;
  onClose: () => void;
  onAddBranch: () => void;
}

/** Rename a branch, note something on it, tick it off, move or delete it. */
export function BranchDialog({
  branch,
  parentTitle,
  isFirst,
  isLast,
  onClose,
  onAddBranch,
}: BranchDialogProps) {
  const { node, descendants } = branch;
  const updateMindNode = useTrackerStore((state) => state.updateMindNode);
  const moveMindNode = useTrackerStore((state) => state.moveMindNode);
  const deleteMindNode = useTrackerStore((state) => state.deleteMindNode);
  const toast = useToastStore((state) => state.show);

  const [title, setTitle] = useState(node.title);
  const [note, setNote] = useState(node.note);
  const [done, setDone] = useState(node.done);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const clean = cleanMindTitle(title, MIND_NODE_TITLE_MAX);
    if (clean === '') {
      setError('Give the branch a name.');
      return;
    }
    updateMindNode(node.id, { title: clean, note, done });
    onClose();
  };

  return (
    <Dialog title="Edit branch" onClose={onClose}>
      <form onSubmit={submit} className={formStyles.form} data-color={branch.color} noValidate>
        <p className={styles.dialogPath}>Grows from {parentTitle}</p>
        <Field label="Name">
          {(id) => (
            <Input
              id={id}
              maxLength={MIND_NODE_TITLE_MAX}
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          )}
        </Field>
        <Field label="Note" hint="Anything to remember: when, why, a link, what to see.">
          {(id) => (
            <Textarea
              id={id}
              rows={3}
              maxLength={MIND_NODE_NOTE_MAX}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </Field>
        <Toggle
          label="Explored"
          hint="Tick it off once you have been there or done it."
          checked={done}
          onChange={setDone}
        />

        <div className={styles.dialogTools}>
          <Button
            size="sm"
            onClick={() => {
              onClose();
              onAddBranch();
            }}
          >
            Add a branch to it
          </Button>
          <Button
            size="sm"
            variant="quiet"
            disabled={isFirst}
            onClick={() => moveMindNode(node.id, -1)}
          >
            Move up
          </Button>
          <Button
            size="sm"
            variant="quiet"
            disabled={isLast}
            onClick={() => moveMindNode(node.id, 1)}
          >
            Move down
          </Button>
        </div>

        {error && (
          <p className={formStyles.error} role="alert">
            {error}
          </p>
        )}
        {confirmDelete && (
          <p className={formStyles.error} role="alert">
            {descendants === 0
              ? `Delete ${node.title}?`
              : `Delete ${node.title} and the ${descendants} ${descendants === 1 ? 'branch' : 'branches'} growing from it?`}
          </p>
        )}

        <div className={formStyles.actions}>
          {confirmDelete ? (
            <Button
              variant="danger"
              onClick={() => {
                deleteMindNode(node.id);
                toast(`Deleted ${node.title}`);
                onClose();
              }}
            >
              Delete branch
            </Button>
          ) : (
            <Button variant="quiet" onClick={() => setConfirmDelete(true)}>
              Delete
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
