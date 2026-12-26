# Tenk — 10,000 Hours Tracker

> **Track the hours you put into a skill on the way to 10,000, and the habits you keep every day.**

[![Deploy](https://github.com/himel7009/tenk-hours/actions/workflows/deploy.yml/badge.svg)](https://github.com/himel7009/tenk-hours/actions/workflows/deploy.yml)
[![Live Demo](https://img.shields.io/badge/demo-online-brightgreen.svg)](https://tenk-hours.netlify.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**[✨ Open Tenk ✨](https://tenk-hours.netlify.app/)**

Tenk is a web app and installable PWA for getting seriously good at things. Add a skill, put related skills in a group, keep daily habits, and time every session with a countdown timer. Each skill fills a grid of 10,000 squares hour by hour, every skill, habit and group can keep its own streak, and a weekly routine sets which days you work on what. A Library keeps your place in the books and courses you are working through, and the ones you want to take up next. Books, courses and to-dos can carry an optional deadline with a countdown, and the whole app can switch to a frosted glass style.

Tenk works without an account, storing everything in your browser. Sign in with Google or an email and password and your data syncs across your devices.

---

## 📸 Screenshots

### Today

Today's goals, each with a Start button, then your to-dos and what you worked on, beside your week, countdowns and how much of the day and year is left.

![Tenk's Today page](docs/screenshots/dashboard.png)

### Skill page

The 10,000-hour grid, today's goal, a countdown timer, its own to-dos, manual logging, streaks, pace and a projected finish date.

![Skill page](docs/screenshots/skill-detail.png)

### Library

Books and courses in progress with the percent done, what is left, the lesson or chapter up next, a bookmark of where you are, and the ones saved for later.

![Library](docs/screenshots/library.png)

### Money

Budgets per section, spending written as "130 bus", and a report of where it went.

![Money report](docs/screenshots/money.png)

### Report

How a week or month went, against the one before, with a day-by-day chart and a trend of recent weeks or months.

![Weekly report](docs/screenshots/report.png)

### Mobile and dark theme

<p align="center">
  <img src="docs/screenshots/mobile-view.png" alt="Tenk on a phone in dark theme" width="360" />
</p>

---

## ⚡ Features

### Tracking

- **🎯 Skills and habits**: Long-term skills count towards 10,000 hours; habits are about showing up every day. Each gets its own emoji and colour automatically, never one already in use; pick from about 1,850 emoji, twelve colours or any colour of your own.
- **🛠️ Projects**: Time the work you do on a project, with no target, just the hours you put in and a daily streak. Every project is in the Projects tab, whichever group it is in. Switch any skill to a project or back.
- **🚫 Bad habits**: Habits you want to quit, with a daily yes or no check-in, a streak of clean days and your clean rate over the last 30 days, optionally hidden behind a PIN. Each has its own page with a calendar, its weak spots (riskiest weekday, usual gap between slips, the trend) and a month-by-month report.
- **🧭 Groups**: Optionally put related skills and projects in a group, such as AI holding machine learning and deep learning. Make a group and choose or add its skills in one go, or pick a group when you add or edit a skill. A group shows the combined hours of everything in it, a daily plan made of its skills' daily goals with today's progress against it, and a streak of its own.
- **🟩 Activity calendar**: A GitHub-style year of squares, one per day, shaded by the time you put in. For everything together, for each group and for each skill, habit and project, with past years a click away.
- **⭐ Do first**: Star up to three to-dos to lead today's list. The choice lasts for the day.
- **📍 When and where**: Tie a skill, habit or project to a moment and a place; Today shows it until the goal is met.
- **📝 Weekly review**: Two questions and one focus for the week after, in the week report. The focus stays on Today all week.
- **⏳ Countdowns**: Days to count down to, such as an exam or a thesis defence, nearest first, with the days left in big figures.
- **🗓️ Hours calendar**: A month calendar where each day glows brighter the more hours you put in across everything (fixed two-hour steps, 10h+ glows), or shows an emoji per step, with the month's total and your best day.
- **💸 Money**: Budgets per section (personal, meal, fund, your own), expenses written as "130 bus", money moved between sections, what is left and a fair daily amount, a report by day, week or month with spending by kind, debts you owe or are owed with deadlines and part payments, and import from a monthly expense sheet.
- **☀️ Today and to-dos**: The Today page has to-dos grouped by skill (an unfinished one moves on to that skill's next working day, with a history of what got done, and a search, place filter, deadline grouping and folding groups for long days), under the goals planned for today, each with a Start button. The page of each skill, habit and project lists its own to-dos too, today's and those waiting for its next routine day.
- **🗓 Weekly routine**: Plan which days you work on each skill, habit and project (or a whole group at once), so you can go deep on a few things a day instead of a little of everything. Days off never break a streak. Change a single day without touching the routine: add something to today, or skip something, and the streak is kept.
- **🔥 Optional streaks**: Keep a streak on what you do every day and switch it off where it only adds pressure. Projects can keep one too.
- **📊 Weekly and monthly report**: Total time against the same point last week or month, daily average, days you showed up, goals reached, a day-by-day chart, a trend of recent weeks or months, and a breakdown by skill, project and group, and where each book and course stands.
- **⏱ Countdown timer**: Pick 25m, 50m, 1h, 2h or your own length down to the second, and pause it when you step away. Turn on rounds to split long stretches Pomodoro style (25 + 5 or 50 + 10); only focus time is saved, never the breaks. The session saves itself when the time is up, with a chime and a notification. There is a stopwatch and manual logging too, and every session can be edited afterwards.
- **🔥 Streaks with daily goals**: Every skill, habit and group can keep its own streak. A day only counts once its daily goal is reached (one hour by default), and planned days off never break it.

### Seeing progress

- **📈 Progress page**: A 7-day chart split by skill and compared with the week before, the hours calendar, the year of activity and the week and month report.
- **📅 Day and year progress**: How much of today and of the year has passed, and how much is left.
- **⬛ 10,000-hour grid**: One square per hour on every skill page.
- **🏁 Milestones and projections**: Hour milestones for skills, streak milestones for habits, a 26-week activity calendar and a projected date for reaching your target.

### Library

- **📚 Books and courses**: Progress in chapters, pages or lessons with the percent done and what is left, the one to start on next, a free-text bookmark ("Video 12 at 34:10"), notes and a link to the course or playlist.
- **🔖 Saved for later**: Keep courses and books you have found but not started. Start one with a click when you are ready.

### Mind maps

- **🌳 Mind maps**: Separate maps for separate ideas. Put one in the middle (Travel), grow branches from it (India, Germany) and branches from those (Mumbai, Berlin), as deep as you like. Tick off what you have explored, keep a note on any branch, fold branches away, and see how much of each branch is done. Drawn as a tree of boxes joined by curved arrows, with zoom, fit, full screen and drag to move around; delete any branch with Undo.

### Your data

- **☁️ Optional cloud sync**: Sign in with Google or email to keep every device in step. Works offline and catches up when the connection returns.
- **🔒 Private by default**: No account needed. Synced data is protected by per-user row level security. One-click JSON backup and restore.
- **📱 Installable PWA**: Add it to your phone or desktop home screen.
- **📄 Privacy page and guide**: In-app pages on how your data is handled (`#/privacy`) and what you can do with Tenk, with examples (`#/guide`).

---

## 🚀 Getting started

### Prerequisites

- Node.js 22 or newer
- npm

### Local development

```sh
git clone https://github.com/himel7009/tenk-hours.git
cd tenk-hours
npm install
npm run dev
```

The app runs on-device only until you add Supabase settings; see [Cloud sync](#️-cloud-sync).

### Scripts

| Command           | What it does                       |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Start the Vite dev server          |
| `npm test`        | Run unit tests with Vitest         |
| `npm run lint`    | Lint code with ESLint              |
| `npm run format`  | Format codebase with Prettier      |
| `npm run build`   | Type-check and build to `dist/`    |
| `npm run preview` | Serve the production build locally |

---

## 🏗 Architecture

**Stack**: React 19, TypeScript, Vite, Zustand, CSS Modules, Vitest, Supabase (Postgres and Auth), GitHub Actions and GitHub Pages.

```
src/
  app/        App shell, router and theme wiring
  components/ Shared UI primitives (Button, Dialog, Field, Toast)
  data/       Backup export and import with validation
  domain/     Pure logic: dates, streaks, stats, domains, dashboard, time progress, library
  features/   Feature modules: dashboard, domains, skills, sessions, timer, progress, library, account, settings
  store/      Zustand stores; trackerStore is persisted to localStorage
  styles/     Design tokens and global styles
  sync/       Supabase client, auth and the sync engine
supabase/
  migrations/ Database schema and row level security policies
  tests/      SQL tests for the access rules
```

- **Logic apart from UI**: `domain/` is plain TypeScript with unit tests and no React or storage. Components never compute streaks or totals themselves.
- **Local-first state**: every change is written to the device first and queued for sync, so the app is fully usable offline and without an account.
- **Versioned storage**: the persisted state carries a version and migration steps, so upgrades never lose a user's data.
- **Hash routing**: deep links work on GitHub Pages without server rewrites.

---

## ☁️ Cloud sync

Accounts and sync run on [Supabase](https://supabase.com). The app stays a static site; the browser talks to the database directly, and every access rule is enforced by Postgres.

- **Sync engine**: pushes the local queue, then pulls rows changed since the device's last cursor. Each synced table keeps its own cursor.
- **Conflicts**: last write wins per row. Deletes are soft so they reach every device.
- **Security**: row level security limits each user to their own rows, check constraints bound what can be stored, and only the publishable key ships to the browser.
- **Optional**: without the two `VITE_SUPABASE_*` variables the build has no account features.

Setup takes about 15 minutes: see [`docs/cloud-setup.md`](docs/cloud-setup.md).

---

## 🌐 Deployment

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) lints, tests and builds every push and pull request. On every push to `main`, Netlify builds and publishes the site (settings in [`netlify.toml`](netlify.toml)), and the workflow still deploys a copy to GitHub Pages at https://himel7009.github.io/tenk-hours/. Database migrations in `supabase/migrations/` are applied to the Supabase project before the code that needs them is pushed.

Live: **[https://tenk-hours.netlify.app/](https://tenk-hours.netlify.app/)**

---

## 📱 Install as an app

- **Android**: open the site in Chrome and tap **Add to Home screen**.
- **iOS**: open it in Safari, tap the share icon and choose **Add to Home Screen**.
- **Desktop**: click the install icon in the browser's address bar.

---

## 🗒 Changelog

See [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

## 📄 License

[MIT](LICENSE)
