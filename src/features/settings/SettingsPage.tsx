import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { BackupError, createBackup, parseBackup } from '../../data/backup';
import { todayKey } from '../../domain/dates';
import type { SurfaceStyle, Theme } from '../../domain/types';
import { isCloudEnabled } from '../../sync/supabaseClient';
import { useAccountStore } from '../../store/accountStore';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';
import { AccountSection } from '../account/AccountSection';
import { useRepeatedLooks } from '../appearance/useRepeatedLooks';
import { PinDialog, type PinDialogMode } from '../badHabits/PinDialog';
import styles from './SettingsPage.module.css';

const SURFACES: { value: SurfaceStyle; label: string }[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'glass', label: 'Glass' },
];

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Match device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function SettingsPage() {
  const theme = useTrackerStore((state) => state.theme);
  const setTheme = useTrackerStore((state) => state.setTheme);
  const surface = useTrackerStore((state) => state.surface);
  const setSurface = useTrackerStore((state) => state.setSurface);
  const replaceData = useTrackerStore((state) => state.replaceData);
  const toast = useToastStore((state) => state.show);
  const signedIn = useAccountStore((state) => state.user !== null);
  const hasLock = useTrackerStore((state) => state.badHabitLock !== null);
  const [pinMode, setPinMode] = useState<PinDialogMode | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleExport = () => {
    const {
      skills,
      sessions,
      library,
      domains,
      badHabits,
      checkIns,
      todos,
      moneySections,
      moneyEntries,
      debts,
      debtPayments,
      countdowns,
      mindMaps,
      mindNodes,
      weeklyReviews,
    } = useTrackerStore.getState();
    const backup = createBackup({
      skills,
      sessions,
      library,
      domains,
      badHabits,
      checkIns,
      todos,
      moneySections,
      moneyEntries,
      debts,
      debtPayments,
      countdowns,
      mindMaps,
      mindNodes,
      weeklyReviews,
    });
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tenk-backup-${todayKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast('Backup downloaded');
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const data = parseBackup(await file.text());
      const confirmed = window.confirm(
        `Replace everything in Tenk${signedIn ? ', on all your devices,' : ''} with this backup (${data.skills.length} skills and habits, ${data.sessions.length} sessions, ${data.library.length} books and courses)?`,
      );
      if (!confirmed) return;
      replaceData(data);
      setImportError(null);
      toast('Backup restored');
    } catch (error) {
      setImportError(error instanceof BackupError ? error.message : 'This file could not be read.');
    }
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Settings</h1>

      <section className={styles.section}>
        <h2>Appearance</h2>
        <div className={styles.segmented} role="radiogroup" aria-label="Theme">
          {THEMES.map(({ value, label }) => (
            <label key={value} className={styles.segment}>
              <input
                type="radio"
                name="theme"
                className="visually-hidden"
                checked={theme === value}
                onChange={() => setTheme(value)}
              />
              {label}
            </label>
          ))}
        </div>
        <h3 className={styles.subhead}>Style</h3>
        <div className={styles.segmented} role="radiogroup" aria-label="Style">
          {SURFACES.map(({ value, label }) => (
            <label key={value} className={styles.segment}>
              <input
                type="radio"
                name="surface"
                className="visually-hidden"
                checked={surface === value}
                onChange={() => setSurface(value)}
              />
              {label}
            </label>
          ))}
        </div>
        <p className={styles.styleHint}>
          Glass makes cards see-through and frosted, over a soft wash of colour. It is set for this
          device only, and turns itself off if your system asks for less transparency.
        </p>
        <RepeatedLooks />
      </section>

      {isCloudEnabled && (
        <section className={styles.section}>
          <h2>Account</h2>
          <AccountSection />
        </section>
      )}

      <section className={styles.section}>
        <h2>Privacy lock</h2>
        <p className={styles.help}>
          {hasLock
            ? 'Bad habits and money on this device are hidden until your PIN is entered. They lock again when you leave them.'
            : 'Hide your bad habits and money behind a PIN on this device. Each device has its own PIN.'}
        </p>
        <div className={styles.actions}>
          {hasLock ? (
            <>
              <Button onClick={() => setPinMode('change')}>Change PIN</Button>
              <Button variant="danger" onClick={() => setPinMode('remove')}>
                Remove PIN
              </Button>
            </>
          ) : (
            <Button onClick={() => setPinMode('set')}>Set a PIN</Button>
          )}
        </div>
      </section>

      <section className={styles.section}>
        <h2>Your data</h2>
        <p className={styles.help}>
          {signedIn
            ? 'Your skills and sessions are saved to your account. A backup file is an extra copy you keep yourself.'
            : 'Tenk keeps your skills and sessions in this browser only. Download a backup to move them to another device or to keep a copy safe.'}{' '}
          <Link to="/privacy">How Tenk handles your data</Link>
        </p>
        <div className={styles.actions}>
          <Button onClick={handleExport}>Download backup</Button>
          <Button onClick={() => fileInput.current?.click()}>Restore from backup</Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            tabIndex={-1}
            aria-label="Backup file"
            onChange={(event) => void handleImport(event)}
          />
        </div>
        {importError && (
          <p className={styles.error} role="alert">
            {importError}
          </p>
        )}
      </section>
      <p className={styles.version}>Version {__APP_VERSION__}</p>
      {pinMode && <PinDialog mode={pinMode} onClose={() => setPinMode(null)} />}
    </div>
  );
}

/** Offers to give items that copy an older item's icon or colour their own. */
function RepeatedLooks() {
  const repeats = useRepeatedLooks();
  const fixRepeatedLooks = useTrackerStore((state) => state.fixRepeatedLooks);
  const toast = useToastStore((state) => state.show);
  return (
    <div className={styles.looks}>
      <h3>Colours and icons</h3>
      <p>
        New skills, habits, projects, domains, bad habits and money sections get a colour and an
        icon nothing else uses.{' '}
        {repeats === 0
          ? 'Everything already looks different.'
          : `${repeats} ${repeats === 1 ? 'item shares' : 'items share'} an icon or colour with an older one.`}
      </p>
      {repeats > 0 && (
        <Button
          onClick={() => {
            const changed = fixRepeatedLooks();
            toast(
              `Gave ${changed} ${changed === 1 ? 'item' : 'items'} a look of ${changed === 1 ? 'its' : 'their'} own`,
            );
          }}
        >
          Give each its own look
        </Button>
      )}
    </div>
  );
}
