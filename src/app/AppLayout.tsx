import { Link, NavLink, Outlet } from 'react-router';
import { Toast } from '../components/Toast';
import { SyncIndicator } from '../features/account/SyncIndicator';
import { RunningTimerBar } from '../features/timer/RunningTimerBar';
import styles from './AppLayout.module.css';

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink;

export function AppLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <NavLink to="/" className={styles.wordmark} aria-label="Tenk home">
          <span className={styles.mark} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          Tenk
        </NavLink>
        <nav className={styles.nav} aria-label="Main">
          <NavLink to="/" end className={navClass}>
            Home
          </NavLink>
          <NavLink to="/report" className={navClass}>
            Report
          </NavLink>
          <NavLink to="/money" className={navClass}>
            Money
          </NavLink>
          <NavLink to="/library" className={navClass}>
            Library
          </NavLink>
          <NavLink to="/mind-maps" className={navClass}>
            Mind maps
          </NavLink>
          <NavLink to="/settings" className={navClass}>
            Settings
          </NavLink>
          <SyncIndicator />
        </nav>
      </header>

      <RunningTimerBar />

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <Link to="/guide">What you can do</Link>
        <Link to="/privacy">Privacy and your data</Link>
      </footer>

      <Toast />
    </div>
  );
}
