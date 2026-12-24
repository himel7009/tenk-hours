import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router';
import { Toast } from '../components/Toast';
import { SyncIndicator } from '../features/account/SyncIndicator';
import { RunningTimerBar } from '../features/timer/RunningTimerBar';
import styles from './AppLayout.module.css';
import { BOTTOM_BAR, HEADER_GROUPS, isCurrent } from './navigation';

export function AppLayout() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();

  // A new page opens at its top. Back and forward keep the browser's place.
  useEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigation]);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.wordmark} aria-label="Tenk home">
          <span className={styles.mark} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          Tenk
        </Link>
        <nav className={styles.nav} aria-label="Main">
          {HEADER_GROUPS.map((group) => (
            <div key={group[0]?.to} className={styles.navGroup}>
              {group.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={styles.navLink}
                  aria-current={isCurrent(item, pathname) ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <SyncIndicator />
      </header>

      <RunningTimerBar />

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <Link to="/guide">How to use Tenk</Link>
        <Link to="/privacy">Privacy and your data</Link>
      </footer>

      <nav className={styles.bottomBar} aria-label="Main">
        {BOTTOM_BAR.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={styles.bottomLink}
            aria-current={isCurrent(item, pathname) ? 'page' : undefined}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {item.icon}
            </svg>
            {item.label}
          </Link>
        ))}
      </nav>

      <Toast />
    </div>
  );
}
