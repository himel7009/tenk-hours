import { usePersistentState } from '../../components/usePersistentState';
import { ActivityCalendar } from '../progress/ActivityCalendar';
import { HoursCalendar } from '../progress/HoursCalendar';
import { useDashboard, useOverallActivity } from '../progress/useDashboard';
import { useToday } from '../progress/useNow';
import { TrackerTabs } from '../trackers/TrackerTabs';
import styles from './ProgressPage.module.css';
import { ReportView } from './ReportPage';
import { WeekChart } from './WeekChart';

type View = 'overview' | 'report';

/** Everything that looks back: the calendars, and the week or month report. */
export function ProgressPage() {
  const [view, setView] = usePersistentState<View>('tenk.progressView', 'overview');
  return (
    <>
      <h1 className={styles.heading}>Progress</h1>
      <TrackerTabs
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'report', label: 'Week and month report' },
        ]}
        selected={view}
        onSelect={setView}
        label="Progress views"
      >
        {view === 'overview' ? <Overview /> : <ReportView />}
      </TrackerTabs>
    </>
  );
}

function Overview() {
  const today = useToday();
  const dashboard = useDashboard();
  const byDay = useOverallActivity(dashboard);
  return (
    <div className={styles.overview}>
      <WeekChart dashboard={dashboard} today={today} />
      <HoursCalendar byDay={byDay} today={today} />
      <section className={styles.activity} aria-labelledby="activity-title">
        <h2 id="activity-title" className={styles.activityTitle}>
          Activity across everything
        </h2>
        <ActivityCalendar byDay={byDay} today={today} />
      </section>
    </div>
  );
}
