import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { useMindMapSummaries } from '../progress/useMindMaps';
import { MindMapDialog } from './MindMapDialog';
import styles from './mindMaps.module.css';

/** Every mind map, each its own idea with branches, newest first. */
export function MindMapsPage() {
  const summaries = useMindMapSummaries();
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>Mind maps</h1>
          <p className={styles.lede}>
            Put an idea in the middle and grow branches out of it, branch from branch, to see
            everything it holds and what you still want to explore.
          </p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="primary" onClick={() => setAdding(true)}>
            New mind map
          </Button>
        </div>
      </header>

      {summaries.length === 0 ? (
        <p className={styles.empty}>
          No mind maps yet. Start one for a trip, a subject or a project: Travel in the middle,
          India and Germany branching from it, Mumbai and Berlin from those.
        </p>
      ) : (
        <ul className={styles.grid}>
          {summaries.map(({ map, branches, total, done }) => (
            <li key={map.id}>
              <Link to={`/mind-maps/${map.id}`} className={styles.mapCard} data-color={map.color}>
                <span className={styles.mapIcon} aria-hidden="true">
                  {map.icon}
                </span>
                <span className={styles.mapTitle}>{map.title}</span>
                <span className={styles.mapCounts}>
                  {total === 0
                    ? 'No branches yet'
                    : `${branches} main ${branches === 1 ? 'branch' : 'branches'}, ${total} in all`}
                </span>
                {total > 0 && (
                  <span className={styles.mapProgress}>
                    <span className={styles.bar}>
                      <span
                        className={styles.barFill}
                        style={{ width: `${Math.round((done / total) * 100)}%` }}
                      />
                    </span>
                    <span className="tabular">
                      {done} of {total} explored
                    </span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <MindMapDialog
          onClose={() => setAdding(false)}
          onCreated={(id) => void navigate(`/mind-maps/${id}`)}
        />
      )}
    </>
  );
}
