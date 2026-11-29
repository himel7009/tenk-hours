import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field, Input } from '../../components/Field';
import { cleanCountdownTitle, COUNTDOWN_TITLE_MAX, type Countdown } from '../../domain/countdowns';
import { addDays, isDayKey } from '../../domain/dates';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { LookPicker } from '../appearance/LookPicker';
import { useLook } from '../appearance/useLook';
import { useToday } from '../progress/useNow';
import formStyles from '../skills/SkillFormDialog.module.css';

interface CountdownDialogProps {
  /** The countdown to edit. Omit to add a new one. */
  countdown?: Countdown;
  onClose: () => void;
}

export function CountdownDialog({ countdown, onClose }: CountdownDialogProps) {
  const today = useToday();
  const addCountdown = useTrackerStore((state) => state.addCountdown);
  const updateCountdown = useTrackerStore((state) => state.updateCountdown);
  const deleteCountdown = useTrackerStore((state) => state.deleteCountdown);
  const toast = useToastStore((state) => state.show);

  const [title, setTitle] = useState(countdown?.title ?? '');
  const [day, setDay] = useState(countdown?.day ?? addDays(today, 7));
  const look = useLook({ kind: 'countdown', name: title, current: countdown });
  const { icon, color } = look;
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const clean = cleanCountdownTitle(title);
    if (clean === '') {
      setError('Name what you are counting down to.');
      return;
    }
    if (!isDayKey(day)) {
      setError('Pick the day it happens.');
      return;
    }
    const input = { title: clean, icon, color, day };
    if (countdown) {
      updateCountdown(countdown.id, input);
      toast('Changes saved');
    } else {
      addCountdown(input);
      toast(`Counting down to ${clean}`);
    }
    onClose();
  };

  return (
    <Dialog title={countdown ? 'Edit countdown' : 'Add a countdown'} onClose={onClose}>
      <form onSubmit={submit} className={formStyles.form} data-color={color} noValidate>
        <Field label="What is happening?">
          {(id) => (
            <Input
              id={id}
              maxLength={COUNTDOWN_TITLE_MAX}
              placeholder="Thesis defence, final exam, trip home"
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          )}
        </Field>
        <Field label="Date">
          {(id) => (
            <Input
              id={id}
              type="date"
              value={day}
              onChange={(event) => setDay(event.target.value || day)}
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
          {countdown && (
            <Button
              variant="quiet"
              onClick={() => {
                deleteCountdown(countdown.id);
                toast(`Deleted ${countdown.title}`);
                onClose();
              }}
            >
              Delete
            </Button>
          )}
          <span className={formStyles.spacer} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {countdown ? 'Save changes' : 'Add countdown'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
