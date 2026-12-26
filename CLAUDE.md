# Tenk

A 10,000-hours skill tracker with daily habits. React 19 + TypeScript + Vite, Zustand for state,
CSS Modules for styling, Vitest for tests. Deployed to GitHub Pages at
https://himel7009.github.io/tenk-hours/ by `.github/workflows/deploy.yml` on
every push to `main`, and to Netlify at https://tenk-hours.netlify.app/
(settings in `netlify.toml`, Supabase variables in the Netlify project). The
relative `base` and hash routing let one build work on both. Optional
accounts and sync run on Supabase.

## Commands

- `npm run dev` starts the dev server
- `npm test` runs the unit tests
- `npm run lint` runs ESLint
- `npm run build` type-checks and builds to `dist/`
- `npm run format` formats with Prettier

Run lint, test and build before every commit. CI runs the same three and a
failure blocks the deploy.

## Layout and rules

- `src/domain/` is pure logic (dates, streaks, stats, milestones). No React, no
  storage. New measures go here first, with tests.
- `src/store/trackerStore.ts` is the single source of truth, persisted to
  localStorage. If its persisted shape changes, bump `STORAGE_VERSION` and add
  a `migrate` step so existing users keep their data.
- `src/sync/` holds the Supabase client, auth and the sync engine. Every store
  action that changes a skill or session must call `markPending`, or the
  change will never reach the server.
- `src/features/<name>/` holds one feature's components. Components never
  compute streaks or totals themselves; they use hooks in `features/progress/`.
- `supabase/migrations/` is the database schema. Never edit an applied
  migration; add a new file. Any new table needs row level security policies
  and a case in `supabase/tests/rls_test.sql`.
- Styling uses the tokens in `src/styles/tokens.css`. No new colours, fonts or
  UI libraries without asking. (Item colours are the exception, below.)
- Panels use `background: var(--surface)`, `backdrop-filter:
var(--glass-filter, none)`, `border: 1px solid var(--panel-border,
var(--line))` and `box-shadow: var(--glass-edge, none)`. Filled surfaces
  go by role, never raw ink: `--fill`/`--on-fill` (selected tabs, segments,
  days), `--accent-fill`/`--on-accent` (primary actions), `--hero-fill`/
  `--on-hero` (the one big card on a page, which also resets `--on-ink`).
  In the solid style all of these resolve to the old values. The Glass
  style ("Liquid glass", after Apple's: `surface` in the store, per device, `<html
data-surface>`, `styles/glass.css`, plus `:global(:root[data-surface='glass'])`
  rules in Button, AppLayout and the hero cards) restyles each role.
  Glass adds `--glass-edge` (the lit rim and sheen), `--fill-edge` (on
  anything filled with `--fill`) and `--hero-edge` (heroes, which are
  tinted glass with their own blur); all are unset in solid. A new
  panel or filled control should follow the same tokens. Glass is skipped
  where blur is unsupported or the system asks for reduced transparency.
- UI copy is plain sentence case. Buttons say what they do ("Save changes").
- Design rules from a polish pass guided by unslop (Damir Sokolovsky,
  github.com/heydamir/unslop, CC BY 4.0), applied 2026-11-30 to the Solid
  style and shared parts at the user's choice; the Glass style and the
  items' own emojis are the user's and stay. Weights 400 to 600, never 700+
  (hierarchy from size and colour). One thing leads in each chart: the year
  card lights only the month under way, the 7-day chart shows only today's
  bar in full colour. Counts are quiet figures, not pills, unless something
  is waiting. No emoji as UI decoration (the link mark is `LinkIcon`). No
  hover scaling or looping motion. Glows only in Glass.
- Names wrap (`overflow-wrap: anywhere`); never cut user text off with an
  ellipsis. Cards keep the name off any row it shares with buttons: the
  skill and bad habit cards put the icon and the corner shortcuts on the top
  row and the name full width below (until 2026-12-07 a 6rem padding for the
  shortcuts left long names a one-word column). The running timer bar alone clamps to two lines. In a grid or
  flex row beside other columns, `anywhere` lets the name column shrink to
  one letter, so use `overflow-wrap: break-word` with a
  `minmax(min-content, 1fr)` column there (the Today card's goal rows).

## Security

- Only `VITE_SUPABASE_URL` and the publishable key (`sb_publishable_...`) may
  appear in client code, env files or CI variables. Never use or ask for the
  Supabase secret key or the database password in this repo.
- Never commit `.env.local`.
- Access control lives in Postgres policies, not in the client.

## Skills and habits

A row in `skills` (type `Skill`) is a skill, a habit or a project, told apart
by `kind`. All three share sessions, timers and sync. A project adds up time
with no target; its unused `targetHours` is kept so it can switch back to a
skill. Skills and projects can join a domain; habits cannot (`canJoinDomain`).
The name `Skill` is historical; do not rename the table or type without a data
migration plan.

- `keepStreak` makes the streak optional per tracker. Skills and habits always
  have a daily goal (`hasDailyGoal(skill)`); a project has one only while it
  keeps a streak. With the streak off, nothing shows or counts a streak
  (`keepsStreak`), but hours, goals and the activity map stay.
- `routineDays` (weekdays, 0 = Sunday, empty = every day, `domain/routine.ts`)
  plans the week. Every skill, habit and project has its own (`routineOf`),
  in a domain or not. Until v16 a skill in a domain followed the domain's
  days; the v16 storage step and the matching migration copied them over
  (`inheritDomainRoutines`). A day off the routine neither counts nor breaks
  a streak (`computeStreak`'s `isDayOff`); time put in on a day off counts.
  Today's goals, a domain's daily plan and the report's goal days include only
  planned days. Changing a routine reinterprets past days too.
- Single days can differ from the routine (`addedDays`, `skippedDays`, columns
  `added_days`, `skipped_days`), stored on each tracker (`planOf`,
  `routineOf`, `changeDay`). `isPlannedOn`
  (routine plus added, less skipped) decides what Today, the week card and
  the to-do list show; `isRequiredOn` (routine less skipped) decides what a
  missed goal costs, so skipping never breaks a streak and an added day is a
  bonus. The lists are kept for good, since past streaks read them. Changed
  from the Change a day dialog (`ChangeDayDialog`, `buildDayPlan`) on the
  Today page's week card.
- Domains have no days of their own. A domain is on whenever one of its
  trackers is (`isDomainPlannedOn`); its streak skips days when none of its
  streak-keeping skills is required. The routine grid (`RoutineDialog`) lists
  trackers under their domain, whose row sets a day for all of them
  (`setWeekday`). Start over edits a blank draft (no days means none picked
  yet) and saves it all at once; anything left without days becomes every
  day. It opens as a wide dialog (`Dialog` `size="wide"`). View routine
  (`RoutineView`, `buildRoutineView`) shows the weekly routine read-only,
  without day changes: one day in full, today first, or the whole week as one
  row per tracker (`tenk.routineView`, per browser). Until 2026-12-26 it was
  seven small cards that each scrolled, which the user found tight; nothing
  in it should scroll on its own. `domains.routine_days`, `added_days` and `skipped_days` are
  kept in the table but no longer read; `domainPlan` stands in for a domain
  where old to-dos still point at one.
- Streaks are per tracker, never app-wide. A day counts only when that
  day's minutes reach the item's `dailyGoalMinutes` (default 60).
- Timers are countdowns by default (`ActiveTimer.durationSeconds`), saved
  automatically when they end; `null` means an open-ended stopwatch. Timers
  can be paused (`pausedAt`, `pausedMs`); paused time never counts. All timer
  maths lives in `domain/timer.ts`. Sessions are stored in whole minutes.
- Every timer asks "What are you working on?" before it starts
  (`SessionNoteField`, required by `TimerSetup` and the card's quick start,
  offering today's open to-dos for that tracker). It is kept on
  `ActiveTimer.note` (optional, so timers from before it still load),
  shown in the running bar and panel, and saved as the session's note
  (`cleanSessionNote`, 140 characters like the column). Today's sessions
  with their notes are the Today page's log (`TodayLog`, `buildDayLog`);
  a tracker's session list scrolls inside its section.
- Pomodoro (`ActiveTimer.pomodoro`, `domain/pomodoro.ts`) splits a countdown's
  focus time into rounds with breaks (`buildSchedule`). A break is the timer
  paused at the exact end of the round, so breaks never count; after a break
  the session waits in `ready` until the user starts the next round. The
  schedule is derived from `durationSeconds` and the plan, never stored. The
  per-browser choice of plan is `usePomodoroPlan`. Stopwatches never get
  rounds.

## Groups (domains in the code)

What the app calls a group is a `Domain` in the code and the database (table
`domains`). It was "domain" on screen too until 2026-12-24, when the user
found the separate step of adding one unnecessary. UI copy says "group";
the type, table and storage keep the old name so nothing had to be migrated.

- Groups are optional and there are two ways to make one. The skill form's
  Group field (`SkillFormDialog`) offers No group, an existing one, or New
  group with a name; `joinDomain` reuses a group of the same name (ignoring
  case) and otherwise makes one with a look of its own. The New group button
  on the Skills and Groups tabs (`DomainFormDialog`, since 2026-12-25: the
  user wanted to start from "Football" and could not find how) names a group,
  ticks existing skills and projects into it and adds new skills by name.
  Edit group is the same form. Never make a group a required step.
- `changeDomainSkills` moves skills in and out and creates the new ones with
  the usual goal and target. The form passes only what was ticked or unticked,
  so a change synced while it is open is kept.
- The Groups tab (`/skills?tab=groups`, `?tab=domains` still works) shows only
  once a group exists.
- One group per skill, not several labels: with several, the same hour would
  count in more than one total.

A `Domain` groups skills, for example AI holding machine
learning and deep learning. A skill has at most one domain (`Skill.domainId`,
nullable); habits never have one.

- A domain stores no progress. `summarizeDomain` derives its hours (the sum
  of its skills and projects) and its streak (a day counts when any one of
  its skills reached that skill's own daily goal; projects never count).
- A domain's daily plan (`DomainProgress.plan`) is the sum of its skills'
  daily goals. Today's covered time counts each skill only up to its own goal.
- Deleting a domain keeps its skills and sets their `domainId` to null.
- Push order matters: domains, then skills, then sessions.

## Bad habits

`BadHabit` (table `bad_habits`) is something to stay away from, tracked by a
daily `CheckIn` (table `bad_habit_checkins`): `clean` or `slipped`, at most one
per habit per day. Logic lives in `domain/badHabits.ts`.

- A check-in's id is derived from habit and day (`checkInId`), so two devices
  answering the same day write the same row and the later answer wins. Never
  give a check-in a random id.
- The streak is clean days in a row; a slip or a day with no answer ends it.
- Both tables share one sync cursor (`sync.badHabitCursor`).
- An optional PIN (`badHabitLock`, `domain/pin.ts`) hides them per device. It
  is stored only as a salted PBKDF2 hash, never synced, and cleared on sign
  out. Unlocked state lives in memory (`lockSession.ts`) and is dropped on
  leaving the tab or page, on the app going to the background, and on reload.
  It is a privacy screen, not encryption: backups and storage still hold the
  data.
- Each has a page (`/bad-habits/:id`, `BadHabitPage`), linked from the card's
  name and hidden by the lock. Its figures come from `buildBadHabitReport`
  (weekday slip rates, `riskiestWeekday` from two slips up, average gap,
  last 30 against the 30 before, months, `statusOn` for the calendar),
  derived from check-ins and never stored. Tracking starts at the habit's
  creation or its earliest answer; today only counts as unanswered once over.

## Pages and navigation

Reworked 2026-12-24 after the user's faculty member tried Tenk and found it
"too complex to navigate": the trackers and to-dos sat under two screens of
charts, in a second row of tabs. The rule since: what to do comes first, looking
back has its own page, and nothing is reachable only by scrolling past charts.

- Three everyday pages: **Today** (`/`, `features/dashboard/`), **Skills &
  habits** (`/skills`, `features/trackers/`) and **Progress** (`/report`,
  `features/report/ProgressPage`). Money, Library and Mind maps are extra tools.
  The lists live in `app/navigation.tsx`: the header shows all of them in groups;
  up to 60rem wide a bottom bar takes over, with `/more` (`MorePage`) for what
  does not fit. A new page goes in `HEADER_GROUPS`, `MorePage` and `MORE.also`.
- Today: the Today card (each goal links to its page and has a Start button that
  opens the timer in a dialog), First steps, the bad habits nudge, to-dos and
  today's log on the left; the week, countdowns, day and year on the right.
  Below 62rem the right side follows the left. Do not add charts of the past here.
- `FirstSteps` shows three basics until all are done or it is hidden
  (`tenk.firstStepsHidden`, per browser). With nothing tracked, Today is the
  welcome: three choices, each saying what it is for.
- Skills & habits: one tab per kind (`TrackerTabs`), the open one kept in
  `tenk.trackersTab` and in the address (`/skills?tab=bad`). The Skills tab lists
  every skill, tagged with its group (until 2026-12-24 only those outside one,
  which read as missing skills). Leaving the bad habits tab or page locks them.
- Progress: Overview (7-day chart, hours calendar, year activity map) and the
  week and month report (`ReportView`).
- A new page opens at its top (`AppLayout`); Back keeps the browser's place.
- New trackers, projects included, start with `keepStreak` on.

## Activity calendar

`ActivityCalendar` (`features/progress/`, logic in `domain/activity.ts`) is the
GitHub-style year of days: week columns, Sunday on top, five shades. With a
daily goal the shades are fixed fractions of it; without one they are
quartiles of the days shown. It is on the Progress page (all trackers combined
with `combineByDay`), on each domain (`DomainProgress.byDay`) and on each
tracker's page. It is separate from the 10,000-hour grid (`HourField`).

## To-dos

`Todo` (table `todos`, `domain/todos.ts`) belongs to a domain (`domainId`), a
tracker (`skillId`) or neither (General), never both, and is planned for a
`day`. It has its own sync cursor (`sync.todoCursor`) and is in backups.

- New to-dos are offered General and every skill, habit and project
  (`todoTargets`), not domains; a to-do already under a domain keeps it.
  The picker lists the projects, skills (domain ones included) and habits
  planned for the chosen day first, grouped by kind, then every other one
  under "Not on this day's routine" (`groupTodoTargets`, `offRoutine`; an
  empty routine means every day). Anything can be picked on any day: a
  to-do shows on the day it is given whatever the routine says. Domains are
  listed only as an old to-do's own place. (Until 2026-11-25 off-routine
  items were hidden; users found that read as missing skills.)
- An undone to-do whose day has passed shows on the next working day of its
  domain or skill (`planTodo`, `nextPlannedDay` from the routine); General
  moves to the next day. Only the first planned day is stored: where it shows
  now and how often it moved are worked out, never written back.
- The list shows today only: new to-dos are for today (the add form has no
  day field), and there is no Coming up list; tomorrow takes care of itself
  through the routine. A place's to-dos stay together under its name
  (`TodoBoard.today`, headed by `PlaceTag`, linked to its page, labelled
  Skill, Habit or Project by `targetKindName`). Within a place: least time
  to the deadline first, no deadline last, ties in the order added; places
  are ordered by their most pressing to-do the same way (`todayItems` is
  the same order flattened). Each to-do shows the day it was added. The user
  asked not to see day counts or how often a to-do moved on ("it gives me
  pressure"); `age` and `moved` are still computed for the history.
- Under today's list, one quiet line names what today's routine holds with
  nothing on the list (`unplannedToday`: no open to-do showing today, none
  done today). Each name picks that place in the add form and focuses it.
- With a deadline, a to-do shows on every routine day of its place until
  done, and counts `workingDaysLeft` (planned days from today to the
  deadline, both included; null for General or an every-day routine). The
  label is calendar days first, then the routine count: "13 days left (8 on
  your routine), due Thu, Dec 10"; the count is left off from tomorrow on.
  (A bare "8 working days left" read as a miscount.)
- An optional `deadline` (column `deadline`, null for none) is separate from
  `day`, which moves on by itself. `PlannedTodo.daysLeft` and
  `describeDeadline` give the countdown (soon from two days out, overdue
  after). A deadline never pulls a to-do onto a day off its place's
  routine: today's list is exactly what the routine brings to today
  (`due <= today`). Until 2026-11-27 an overdue to-do showed every day;
  the user found off-routine skills on the list confusing.
- A place with an open to-do past its deadline takes no new to-do until
  that one is ticked off or deleted (`overdueBlocks`, from `todayItems` and
  `upcoming`, since an overdue to-do may be off today's routine; deadline
  today is not past). The add form turns Add off and says why,
  the picker marks it "overdue to-do", and the edit dialog will not move a
  to-do into it. General is never blocked. Enforced in the UI only. The
  message has an "Open it" button for the blocking to-do, since it may be
  off today's list.
- The edit dialog has no Day field (since 2026-11-29): someone extending a
  deadline set the day instead, and the to-do vanished into the future
  while still blocking its skill. Saving keeps the first day, moves a
  to-do with a new place to today, and brings a General one left in the
  future back to today.
- An optional `url` (column `url`, '' for none) links a video or page.
  `cleanTodoUrl` adds https:// when missing and turns away anything else;
  the store, sync and backups keep only `isWebUrl` links. It renders as a
  link beside the edit button (never inside it), opening in a new tab.
- Today's list scrolls inside its card (`todayList`, about eight rows) so a
  long day does not push the rest of the page down.
- Finding a to-do (since 2026-12-07, `domain/todoFind.ts`, `TodayView` in
  `TodoList`): with more than four open to-dos, a search (every word must
  appear in the title, place name or link site, accents ignored), chips to
  show one place, and By place / By deadline (`groupByDeadline`: past its
  deadline, today, soon, later, none). Sections fold (`tenk.todoFolded`,
  per browser) and the view is `tenk.todoView`. Searching opens every
  section and also lists matching open to-dos waiting for a later routine
  day ("On a later routine day", with that day); this is the only place on
  Today where `upcoming` is shown, so it is a way to find a to-do, not a Coming up list.
- Each tracker's page has its own list (`SkillTodos`, `buildPlaceTodos`, since
  2026-12-26 at the user's ask): the same to-dos as Today, plus those waiting
  for a later routine day, headed by that day, then the done ones. Here
  `upcoming` ones are meant to be seen; Today still shows today only. Adding
  here on a day off stores the next routine day (`defaultTodoDay`), while the
  form on Today always means today. `TodoAddForm` and `TodoItem` are shared.
- An open to-do of a tracker stored for a future day shows on the next routine
  day counted from today, not on the stored one, so it moves when the routine
  or a single day changes. General ones keep their stored day.
- The history (`buildTodoHistory`) reads `doneAt` and those planned days: what
  was done each day and what was planned but moved on. Done to-dos are kept,
  not cleared. A to-do whose domain or skill is deleted becomes General.

## Do first, when and where, weekly review

Three small additions (2026-12-24) that live inside existing pages; the user's
faculty member found Tenk too complex, so none has a page or tab of its own.

- Do first: `Todo.focusDay` (column `focus_day`) is the day it was starred for,
  so a star means something on that day only and is never cleared. At most
  `FOCUS_MAX` (3) open ones a day (`canAddFocus`), enforced in the UI.
  `TodayView` lists them first, in both groupings, and not again below.
- When and where: `Skill.cue` (column `cue`, one line, 120 characters), set by
  `CueLine` on the tracker's page (`setCue`), not in the tracker form. The
  Today card shows it while the tracker is planned and its goal unmet.
- Weekly review: `WeeklyReview` (table `weekly_reviews`,
  `domain/weeklyReview.ts`), one per week, keyed by its Monday. The id comes
  from the week (`weeklyReviewId`), the same in every account, so the primary
  key is (`user_id`, `id`) and its upsert conflicts on both. Emptying a review
  deletes it. `WeekReviewCard` is in the week report only;
  `/report?view=report&week=<day>` opens a week with the form ready.
  `focusForWeek` puts last week's focus on the Today card. `weekToReview`
  offers a review on Sunday and Monday only, if that week has time logged.
- Storage v19 moves the skill and to-do cursors back to `V19_RELEASED`, so a
  device that pulled rows before it knew the new columns pulls them again
  instead of blanking them on its next edit. Do the same for any later column
  added to an existing table.

## Countdowns

`Countdown` (table `countdowns`, `domain/countdowns.ts`) is a day to count
down to (an exam, a thesis defence, a trip) with a title, icon and colour
(appearance kind `countdown`). Only the day is stored; `describeCountdown`
works out calendar days left from today, with weeks or months spelled out
for longer waits, "Tomorrow", "Today" and "N days ago". `listCountdowns`
puts the nearest first and keeps passed ones on the card for a week
(`COUNTDOWN_KEEP_DAYS`); older ones stay stored until deleted.
`CountdownCard` sits on the Today page; a row opens
`CountdownDialog` to edit or delete. Own sync cursor
(`sync.countdownCursor`, added in storage v17), in backups and live updates.

## Money

`features/money/` is the Money page (`/money`), logic in `domain/money.ts`.
`MoneySection` (table `money_sections`) is a pot with its own budget;
`MoneyEntry` (table `money_entries`) is one line: `spend`, `add` (into the
budget) or `move` (to `toSectionId`, not spending). Amounts are positive whole
paisa (100 to a taka); `formatTaka` shows them. Both tables share one sync
cursor (`sync.moneyCursor`) and are in backups and live updates.

- A section's month (`summarizeMoneyMonth`): budget is what was carried in
  (only with `carryOver`) plus adds and moves in, less moves out; remaining is
  budget less spending. Nothing about balances is stored.
- Tags (transport, groceries...) come from words in the note (`tagOf`) and are
  never stored, so improving the word lists improves every past report.
- `domain/moneyImport.ts` reads a monthly expense sheet saved as CSV. Imported
  lines get stable ids (`stableUuid`), so importing a month again replaces it.
  Never commit a real sheet: tests use made-up data.
- Debts (`domain/debts.ts`, tables `money_debts` and `money_debt_payments`,
  same cursor): `borrowed` (you owe) or `lent` (owed to you), with an optional
  `dueDay`. Payments settle them in part or whole. A debt's `sectionId` and
  each payment's say which section the money went through. By default that is
  only a record: borrowed money is usually already in the budget written
  down, and counting it again doubled it. Only a debt with `inBudget` on (and
  its payments) feeds `debtFlows` into section balances (borrowed and paid
  back to you add, repaid and lent take away), never into spending. Debts
  stored before v15 became records. Deleting a section keeps its debts and
  clears their `sectionId`.
- The calculator (`Calculator.tsx`, maths in `domain/calc.ts`) parses sums
  itself and never evaluates text as code. Percent follows phone calculators
  (500 + 10% is 550). Its result reaches the expense line by remounting
  `QuickAdd` with `initialText`.
- The bad habits PIN (`badHabitLock`) also hides money (`usePrivacyLocked`).
  Deleting a section deletes its entries and any moves into it.

## Colours and icons

Skills, habits, projects, domains, bad habits and money sections each have an
`icon` (one emoji) and a `color`, and they share one pool
(`domain/appearance.ts`).

- `color` is one of the twelve `SKILL_COLORS` (light and dark values in
  `tokens.css`) or a custom lowercase `#rrggbb`. `isSkillColor` and the
  database checks accept exactly that; anything else becomes cobalt in a
  backup. Custom colours get their `[data-color]` rule from
  `CustomColorStyles` at the app root (`customColorCss` writes only values
  that pass the check, so stored text cannot inject CSS).
- New items are filled in by `useLook`: `pickColor` (the least used named
  colour) and `suggestEmoji` (the best unused match for the name from
  `KEYWORDS`, then the kind's pool). The icon follows the name until picked
  by hand. Edited items keep their look. Repeats are allowed when chosen,
  but marked with who else uses them.
- `LookPicker` is the shared form field. Its full list is
  `src/data/emojiLibrary.json`, generated from emojibase-data by
  `npm run emoji` (Emoji 14 and older, so nothing shows as an empty box) and
  loaded only when opened.
- `fixRepeatedLooks` (Settings) gives items that repeat an older item's icon
  or colour a new one (`planLookFixes`).

## Report

`ReportView` in `features/report/` is the report on the Progress page (`/report`): a week (Monday to Sunday)
or calendar month, from `domain/report.ts`. `buildReport` derives everything
from sessions and check-ins; nothing is stored. While a period is still
running it is compared with the same number of days of the one before, so a
Thursday is set against last Thursday. Daily goals count only from the day a
tracker was created. Bad habits stay hidden while the PIN lock is on. The Library card
shows where each book and course stands now (`summarizeLibrary`), not
progress made in the period, since the library keeps no history.

## Library

`LibraryItem` (table `library_items`) is a book or course with progress in
chapters, pages or lessons, a free-text bookmark and notes. Its status is
`planned` (saved for later), `active`, `paused` or `done`. It is independent
of skills and sessions and has its own sync cursor (`sync.libraryCursor`), as
domains do (`sync.domainCursor`).

- An optional `deadline` (column `deadline`) to finish by. `libraryDeadline`
  gives the countdown (wording shared with to-dos in `domain/deadline.ts`)
  and, with a known total, the pace to finish on time; nothing once done.
  Lists sort by nearest deadline.
- `url` (here and on to-dos) is the only user-supplied value rendered as a
  link. It must pass `isWebUrl` (http or https only) wherever it enters the
  app: the form, backup import and rows pulled from the server, and the
  column checks the same. Keep `rel="noopener noreferrer"`.
- Adding another synced table means: a migration with RLS and a test case, a
  pending map and cursor in `SyncState`, entries in `PushBatch` and
  `RemoteChanges`, a storage `migrate` step, and live updates (the
  `supabase_realtime` publication and `LIVE_TABLES`).

## Mind maps

`features/mindMaps/` is the Mind maps page (`/mind-maps`, a card per map) and
each map's page (`/mind-maps/:mapId`), logic in `domain/mindMaps.ts`.
`MindMap` (table `mind_maps`) is the idea in the middle, with a title, icon
and colour (appearance kind `mindMap`). `MindNode` (table `mind_map_nodes`) is
one branch: `parentId` null grows from the centre, otherwise from another
branch of the same map (the composite foreign keys enforce it). `done` ticks
it off as explored, `position` orders siblings, `note` is free text.

- `buildMindTree` nests the flat list, counts `descendants` and
  `descendantsDone` per branch, and gives each main branch a colour of its own
  (never the map's), inherited below. Colours are derived, not stored.
- Deleting a branch deletes everything under it (`branchIds`); deleting a map
  deletes its branches. Branches left with no map or parent, from another
  device or a backup, are dropped by `pruneMindNodes`.
- Both tables share one sync cursor (`sync.mindMapCursor`, storage v18) and
  are in backups (v6) and live updates. Pushes send parents first
  (`sortParentsFirst`).
- Drawn as a tree, left to right on every screen (the panel scrolls
  sideways): nested lists lay out the boxes, and `MindTree` measures them
  after each render and on resize to draw curved arrows in one SVG behind
  them, from each box's right edge (`data-mind-out`, where the fold button
  sits) to its branches' left edges (`data-mind-in`). Folded branches draw
  no arrows. Until 2026-12-21 straight CSS lines joined them and phones got
  an indented outline; the user asked for NotebookLM-style curves instead.
  Above the tree a toolbar zooms (`ZOOMS`, the tree drawn at its own size
  and scaled with a transform inside a sizer of the scaled size), shows
  actual size, fits and goes full screen (fixed panel, Escape closes).
  Fit on the page fits the width only and never below 60% (`MIN_FIT`), so
  text stays readable and the panel scrolls; full screen fits both ways,
  down to 35%. Dragging empty space pans. Each box has + and a delete
  button (shown on hover or focus where a pointer can hover). Deleting a
  branch is immediate, with an Undo toast (`useDeleteBranch`;
  `deleteMindNode` returns what it removed and `restoreMindNodes` puts it
  back unless the map is gone). Branch titles wrap at 11rem
  (`overflow-wrap: break-word`, so words never split).
  Box shape (`SHAPES`: capsule by default, leaf, box) is chosen in the
  toolbar per browser (`tenk.mindShape`) and set as `data-shape` on the
  panel; the CSS for each shape only changes radii and padding.
  The add field stays open after Enter so siblings go in quickly. Folded
  branches are remembered per map and browser (`tenk.mindFolded.<id>`).

## Sync timing

A local change is pushed about a second after it is made (`PUSH_DEBOUNCE_MS`).
Other signed-in devices hear about it through Supabase Realtime
(`postgres_changes` on every synced table, filtered by `user_id`) and pull at
once; the notice carries no data the sync relies on. A 60-second poll and a
pull on focus or reconnect catch anything missed. A new synced table must be
added to the `supabase_realtime` publication and to `LIVE_TABLES` in
`useCloudSync.ts`.

New app versions: the service worker uses `registerType: 'autoUpdate'`, so a
new version installs and takes over by itself (skipWaiting, clientsClaim) even
on a phone that never closes its tab. Do not switch back to `'prompt'`: on
2026-11-18 that left phones on the first version, waiting for a click their
old code could not show. `useAppUpdates` checks every 30 minutes and on focus,
and once a new version has taken over (`onNeedReload`) shows a toast with a
Reload button rather than reloading the open page. Settings shows the build
(`__APP_VERSION__`) so a device's version can be checked.

## Deploying changes that touch the database

The live site talks to a real Supabase project with real user data. When a
change adds a migration, it must be applied to the Supabase project **before**
the code is pushed to `main`, either in the SQL editor or through the Supabase
connector. If the code goes first, sync
fails for signed-in users until the migration is applied (their data stays
safe on the device and syncs afterwards).

All twenty-three migrations in `supabase/migrations/` are applied to the live
project as of 2026-12-24 (the last, `focus_cue_review`, on that day).

## Releases

Add a short entry to `CHANGELOG.md` for every change users will notice, and
keep the README's feature list and screenshots in step with the app.

## Before opening sign-up to the public

- Configure a custom SMTP provider in Supabase (the built-in sender allows
  only a few emails an hour).
- Publish the Google OAuth consent screen (it starts in Testing mode).
