import { Link } from 'react-router';
import styles from './about.module.css';

/** When this notice last changed. Update it with every change to the wording. */
const UPDATED = '24 December 2026';

const REPO = 'https://github.com/himel7009/tenk-hours';

/**
 * The privacy notice and disclaimer: what Tenk keeps, where, who can see it
 * and what the person can do about it. Plain words, no legal padding, and
 * nothing promised that the code does not do.
 */
export function PrivacyPage() {
  return (
    <article className={styles.page}>
      <h1 className={styles.title}>Your privacy and your data</h1>
      <p className={styles.lede}>
        Tenk is a web app for tracking the time you put into skills, habits and projects. This page
        says, in plain words, what it keeps about you, where it keeps it, who can see it and how you
        stay in control.
      </p>
      <p className={styles.updated}>Last updated {UPDATED}</p>

      <section className={styles.summary} aria-labelledby="privacy-short">
        <h2 id="privacy-short">The short version</h2>
        <ul className={styles.list}>
          <li>
            You can use Tenk without an account. Then everything stays in your browser, on your
            device.
          </li>
          <li>An account is optional and only used to keep your devices in step.</li>
          <li>Your data is yours. Tenk does not sell it, share it, show ads or track you.</li>
          <li>Other users can never see your data. The database itself refuses them.</li>
          <li>You can download all of it, or delete your account and all of it, at any time.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>What Tenk keeps</h2>
        <p>Only what you type in or start yourself:</p>
        <ul className={styles.list}>
          <li>
            Your skills, habits, projects and domains, with their names, icons, colours, goals and
            routines, and when and where you plan to do them.
          </li>
          <li>Time sessions, with the note you give each one.</li>
          <li>
            To-dos, countdowns, mind maps, books and courses in your library, with any links and
            notes.
          </li>
          <li>Weekly reviews you write.</li>
          <li>Bad habits and their daily check-ins.</li>
          <li>Money sections, expenses, budgets and debts you write down.</li>
          <li>Your settings, such as theme and style.</li>
          <li>
            If you make an account: your email address, and your name and picture if you continue
            with Google. Tenk uses only the email, to sign you in.
          </li>
        </ul>
        <p>
          Tenk does not ask for your location, contacts, camera, microphone or files, and has no
          access to them.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Where it is stored</h2>
        <h3>Without an account</h3>
        <p>
          Everything stays in your browser&apos;s storage on this device. Nothing is sent anywhere.
          Clearing your browser&apos;s data for this site removes it, so download a backup now and
          then.
        </p>
        <h3>With an account</h3>
        <p>
          A copy is also kept in a database run on Supabase, a hosted database service, in its
          Sydney (Australia) region. Data travels there over an encrypted connection (HTTPS) and
          Supabase stores it encrypted on disk. Your password is never stored by Tenk; Supabase
          keeps only a secure hash of it, and Google sign-in never shows Tenk your Google password
          at all.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Who can see it</h2>
        <ul className={styles.list}>
          <li>
            <strong>Other users cannot.</strong> Every row in the database belongs to one account,
            and database rules (row level security) let an account read and change only its own
            rows. This is enforced by the database, not by the app, so changing the app cannot get
            round it.
          </li>
          <li>
            <strong>People who use your device can,</strong> if you leave it open. You can hide bad
            habits and money behind a PIN in Settings. The PIN is a privacy screen for this device,
            not encryption.
          </li>
          <li>
            <strong>The person who runs Tenk</strong> manages the database and could, in principle,
            open it. They do not look at, sell or share your data, and only would to fix a problem
            you reported. Your data is not end-to-end encrypted, so do not keep anything in Tenk you
            would not want stored on a server.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>What Tenk does not do</h2>
        <ul className={styles.list}>
          <li>No advertising and no selling or renting of data.</li>
          <li>
            No analytics, tracking pixels or third-party cookies. Fonts and icons ship with the app.
          </li>
          <li>No emails to you, except the sign-up and password reset emails you ask for.</li>
          <li>No reading of anything outside what you enter into Tenk.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Your control over your data</h2>
        <ul className={styles.list}>
          <li>
            <strong>See and change it.</strong> Everything Tenk keeps is on screen, and can be
            edited or deleted item by item.
          </li>
          <li>
            <strong>Take it with you.</strong> <Link to="/settings">Settings</Link>, Your data,
            Download backup gives you every item in one file (JSON) that you keep. Restore from
            backup brings it back, here or on another device.
          </li>
          <li>
            <strong>Delete it all.</strong> Signed in, <Link to="/settings">Settings</Link>,
            Account, Delete account removes your account and everything stored for it from the
            database at once. It cannot be undone. Without an account, clear this site&apos;s data
            in your browser.
          </li>
          <li>
            <strong>Stop syncing.</strong> Sign out at any time. What is on this device stays here.
          </li>
          <li>
            <strong>Your content is yours.</strong> Tenk claims no ownership of anything you write
            in it.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Good to know</h2>
        <ul className={styles.list}>
          <li>Do not store passwords, bank card numbers or similar secrets in notes.</li>
          <li>On a shared or public computer, sign out when you are done.</li>
          <li>
            Tenk is a student project, built and maintained by one developer and still growing. Keep
            a backup of anything you care about.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Disclaimer</h2>
        <p>
          Tenk is offered free and as it is, without any warranty. It is a tool for tracking and
          reflecting on your own time. Its figures, streaks and reports are for your own use, and
          its money pages are a notebook for your spending, not financial advice. The developer is
          not responsible for lost data or for decisions made from what Tenk shows; backups are the
          way to keep your data safe.
        </p>
        <p>
          The code is open source under the MIT licence and can be read by anyone at{' '}
          <a href={REPO} target="_blank" rel="noopener noreferrer">
            github.com/himel7009/tenk-hours
          </a>
          , including the database rules described above. Emoji data comes from Emojibase (MIT) and
          the fonts, Bricolage Grotesque and Instrument Sans, are under the SIL Open Font License.
        </p>
        <p>
          If this notice changes, the date at the top changes with it. Questions or requests about
          your data can be sent to the developer through the person who shared Tenk with you, or on{' '}
          <a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          .
        </p>
      </section>
    </article>
  );
}
