import { Link } from 'react-router';
import styles from './MorePage.module.css';

const PAGES = [
  { to: '/library', name: 'Library', what: 'Books and courses, and where you are in each' },
  { to: '/mind-maps', name: 'Mind maps', what: 'Ideas drawn out branch by branch' },
  { to: '/settings', name: 'Settings', what: 'Account, theme, backup and restore' },
  { to: '/guide', name: 'How to use Tenk', what: 'What each part is for, with examples' },
  { to: '/privacy', name: 'Privacy and your data', what: 'What is kept, where, and who sees it' },
];

/** What does not fit in the phone's bottom bar. */
export function MorePage() {
  return (
    <>
      <h1 className={styles.heading}>More</h1>
      <ul className={styles.list}>
        {PAGES.map(({ to, name, what }) => (
          <li key={to}>
            <Link to={to} className={styles.item}>
              <strong>{name}</strong>
              <span>{what}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
