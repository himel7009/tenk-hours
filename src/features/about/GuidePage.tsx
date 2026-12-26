import styles from './about.module.css';

interface UseCase {
  title: string;
  what: string;
  example: string;
  where: string;
}

/** What Tenk is for, each with a worked example and where to find it. */
const USE_CASES: UseCase[] = [
  {
    title: 'Put hours into a skill on the way to 10,000',
    what: 'Add a skill, set a daily goal and start a timer whenever you practise. Every hour fills a square of its 10,000-hour grid, and Tenk works out your pace and when you would reach the goal.',
    example:
      'Rina adds "Python" with a one hour daily goal. She starts a 50 minute timer, types "Exercises from chapter 4", and the time is saved when it ends. The skill page shows 1.2 of 10,000 hours and a 3-day streak.',
    where: 'Skills & habits, Skills tab, then a skill',
  },
  {
    title: 'Study in short rounds with breaks',
    what: 'Turn on Pomodoro on a countdown timer to split it into focus rounds with breaks. Breaks never count as time spent.',
    example:
      'A 100 minute revision block becomes four 25 minute rounds with short breaks in between. Only the 100 minutes of focus are logged.',
    where: 'Any skill, habit or project, Start timer',
  },
  {
    title: 'Build a daily habit and keep a streak',
    what: 'Habits work like skills without a 10,000-hour target. A day counts towards the streak once its daily goal is met. Streaks can be switched off for anything.',
    example:
      'Arif adds "Reading" with a 30 minute goal. Each evening he logs his time, and the habit card shows his streak growing.',
    where: 'Skills & habits, Habits tab',
  },
  {
    title: 'Track a project with no finish line',
    what: 'A project adds up time with no target, like a thesis, an app or a club event. It can keep a streak if you want one.',
    example:
      'A final year student adds "Thesis" as a project and sees 86 hours spent so far, and how many of them came this month.',
    where: 'Skills & habits, Projects tab',
  },
  {
    title: 'Group related skills together',
    what: 'Give related skills and projects the same group and their hours are added up. A group keeps its streak as long as one of its skills keeps up.',
    example:
      'The group "AI" holds Machine learning, Deep learning and the project "Image classifier", with 140 hours across all three.',
    where: 'Skills & habits, New group, or the Group choice when you add or edit a skill',
  },
  {
    title: 'Plan a weekly routine',
    what: 'Choose the weekdays each skill, habit or project is on. Days off the routine never break a streak, and single days can be added or skipped.',
    example:
      'Maths on Sunday, Tuesday and Thursday, Programming every weekday, Guitar on Friday. A sick Tuesday is skipped from the week card and the streak is safe.',
    where: 'Today, the Your week card',
  },
  {
    title: 'Keep a to-do list for today',
    what: 'Add to-dos to a skill, habit, project or General, with an optional deadline and a link. Unfinished ones move to the next routine day by themselves.',
    example:
      '"Submit lab report 3" under Physics, due Thursday, with a link to the course page. Tenk shows "2 days left" until it is ticked off.',
    where: 'Today, the To-do list, or the page of the skill, habit or project',
  },
  {
    title: 'Pick what to do first',
    what: 'On a long day, press the star on up to three to-dos. They move to the top of the list under "Do first". Tomorrow starts with a fresh choice.',
    example:
      'Out of nine to-dos, Nadia stars "Rewrite the results section" and "Email the lab". The other seven wait below.',
    where: 'Today, the star beside a to-do',
  },
  {
    title: 'Decide when and where',
    what: 'Give a skill, habit or project a moment and a place, tied to something you already do. Today shows it until the goal is met.',
    example: 'Reading: "In bed, before the lights go off". Python: "After breakfast, at my desk".',
    where: 'The page of any skill, habit or project, under its name',
  },
  {
    title: 'Count down to an exam or a deadline',
    what: 'Add a day to count down to. The nearest comes first, in big figures.',
    example: '"Mid-term exam" shows "12 days", then "Tomorrow", then "Today".',
    where: 'Today, the Countdowns card',
  },
  {
    title: 'Follow books and courses',
    what: 'Keep the books, courses and playlists you are working through, with progress in chapters, pages or lessons, a bookmark, notes and an optional finish date.',
    example:
      'A machine learning course at lesson 14 of 40 shows 35% done, "Next: lesson 15" and the pace needed to finish by the end of the month.',
    where: 'Library',
  },
  {
    title: 'Map out an idea, branch by branch',
    what: 'Start a mind map with one idea in the middle and grow branches out of it, and branches out of those, as deep as you need. Tick off each branch once it is explored.',
    example:
      '"Travel" branches into India, Germany, Dubai and USA. India grows Mumbai, Himachal Pradesh and Kolkata; Germany grows Frankfurt and Berlin. After the Mumbai trip, India shows 1/3 explored.',
    where: 'Mind maps',
  },
  {
    title: 'Stay away from a bad habit',
    what: 'Answer once a day: clean or slipped. Tenk counts clean days in a row and shows which weekdays are hardest. A PIN can hide them on a shared device.',
    example:
      '"No phone after midnight" reaches 9 clean days, and its page shows that most slips fall on Fridays.',
    where: 'Skills & habits, Bad habits tab',
  },
  {
    title: 'Keep a simple budget',
    what: 'Split your money into sections with their own budgets and write spending the quick way. Tenk sorts it into kinds of spending and tracks money you owe or are owed.',
    example:
      'Typing "130 bus" in Transport logs 130 taka. At the end of the month the report shows how much went on transport, food and books.',
    where: 'Money',
  },
  {
    title: 'See how your week or month went',
    what: 'A report compares a week or month with the one before: hours, daily goals met and a day-by-day chart.',
    example: 'This week: 14 hours, up from 11, with daily goals met on 5 of 6 planned days.',
    where: 'Progress, Report tab',
  },
  {
    title: 'Look back at your week',
    what: 'Two short questions and one focus for the week after, which then stays on Today all week. Today offers it on Sunday and Monday.',
    example:
      'What went well: "Kept my mornings". What got in the way: "Phone on the desk". Focus: "Finish the draft of chapter 3".',
    where: 'Progress, Week and month report',
  },
  {
    title: 'Use it on every device, or on one with no account',
    what: 'Use Tenk straight away with no account; your data stays in the browser. Sign in with Google or an email to keep your phone and laptop in step. Tenk can be installed to the home screen and works offline.',
    example:
      'An hour logged on the laptop in the library shows on the phone a moment later, and time logged on the bus syncs when the phone is back online.',
    where: 'Settings, Account',
  },
];

export function GuidePage() {
  return (
    <article className={styles.page}>
      <h1 className={styles.title}>What you can do with Tenk</h1>
      <p className={styles.lede}>
        Tenk helps students and self-learners see where their time goes: the hours behind a skill,
        the streak behind a habit and the plan behind a week. Here is what it is for, each with an
        example.
      </p>

      <section className={styles.section} aria-labelledby="guide-uses">
        <h2 id="guide-uses">Ways to use it</h2>
        <div className={styles.cases}>
          {USE_CASES.map((useCase, index) => (
            <div key={useCase.title}>
              <h3>
                {index + 1}. {useCase.title}
              </h3>
              <p>{useCase.what}</p>
              <p className={styles.example}>For example: {useCase.example}</p>
              <p className={styles.where}>Find it in: {useCase.where}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>Getting started in two minutes</h2>
        <ol className={styles.list}>
          <li>Open Tenk. No sign-up is needed.</li>
          <li>On the Today page, add a skill you are learning and set a daily goal.</li>
          <li>Press Start beside it, say what you are working on, and get to work.</li>
          <li>Add a habit or two, and a to-do for today.</li>
          <li>Sign in later from Settings if you want your data on more than one device.</li>
        </ol>
      </section>
    </article>
  );
}
