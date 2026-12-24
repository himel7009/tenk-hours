import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Field, Input } from '../../components/Field';
import { CUE_MAX, type Skill } from '../../domain/types';
import { useTrackerStore } from '../../store/trackerStore';
import styles from './CueLine.module.css';

/**
 * When and where a tracker happens. Deciding that ahead of time makes it far
 * likelier to happen, so it is one line, set here and repeated on Today.
 */
export function CueLine({ skill }: { skill: Skill }) {
  const setCue = useTrackerStore((state) => state.setCue);
  // Null while not editing.
  const [draft, setDraft] = useState<string | null>(null);
  const cue = skill.cue ?? '';

  if (draft === null) {
    return (
      <p className={styles.line}>
        {cue && <span>When and where: {cue}</span>}
        <button type="button" className={styles.edit} onClick={() => setDraft(cue)}>
          {cue ? 'Change' : 'Decide when and where'}
        </button>
      </p>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setCue(skill.id, draft);
    setDraft(null);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <Field
        label="When and where will you do it?"
        hint="Tie it to something you already do. It shows on Today until the goal is met."
      >
        {(id) => (
          <Input
            id={id}
            autoFocus
            value={draft}
            maxLength={CUE_MAX}
            placeholder="After breakfast, at my desk"
            autoComplete="off"
            onChange={(event) => setDraft(event.target.value)}
          />
        )}
      </Field>
      <div className={styles.actions}>
        <Button type="submit" variant="primary" size="sm">
          Save
        </Button>
        <Button variant="quiet" size="sm" onClick={() => setDraft(null)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
