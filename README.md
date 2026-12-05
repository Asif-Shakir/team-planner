# Team Planner

A small task planner with two workspaces, **Personal** and **Team**. It is built with Next.js,
React, TypeScript and Tailwind CSS, and works on phones, tablets and desktops.

There is no backend. Tasks are kept in the browser's `localStorage`, behind a fake API that is
slow (1 second) and fails one request in five, so the loading, error and retry states are real.

## What it does

- **Two workspaces** (`/personal` and `/team`) with a switcher. Their tasks never mix: each
  workspace has its own storage key and every data call carries the workspace id.
- **Tasks**: add, edit, complete (toggle) and delete. A task has a title, a due date and a
  status: To do, Doing or Done. A filter shows one status at a time. A title can only be used
  once in a workspace (capital letters and extra spaces are ignored), but Personal and Team may
  each have a task with the same title. The due date is chosen in a calendar built for the app
  (keyboard friendly, opens on today for a new task) and cannot be a day that has already gone;
  a task that is already overdue can still be edited and completed. The chosen filter (and the
  role in Team) is remembered per workspace: it is still there after visiting the other
  workspace, and after a refresh.
- **Header and theme.** A header runs across every page with the app name on the left and, on
  the right, a light/dark switch and who is signed in (name and email). The theme follows the
  system setting until you choose one, and then your choice is remembered. It is applied before
  the page is drawn, so there is no flash of the wrong theme.
- **Motion.** The page fades in, task rows slide in one after another, the capacity meter fills
  segment by segment, the status icon pops when a task changes status, loading rows shimmer, the
  theme switch cross-fades the whole page, and buttons, dialogs, the calendar and tooltips ease in.
  Everything is switched off for visitors who ask their system to reduce motion.
- **Roles, Team workspace only.** A role selector sits at the top of Team.

  | Role   | View | Add | Edit | Complete | Delete |
  | ------ | :--: | :-: | :--: | :------: | :----: |
  | Owner  | Yes  | Yes | Yes  |   Yes    |  Yes   |
  | Member | Yes  | Yes | Yes  |   Yes    |   No   |
  | Guest  | Yes  | No  |  No  |    No    |   No   |

  Personal has no roles: you always have full access. Actions a role may not do are not shown at
  all, and the task service checks the permission again before every change.

- **Limit of 5 tasks per workspace.** Trying to add a sixth opens an Upgrade dialog instead of the
  form. Upgrading is simulated: there is no payment and no account.
- **Fake API**: every request waits 1 second and fails 20% of the time. Loading shows a skeleton,
  a failed load shows an error with **Retry**, a failed save keeps the form open with what you
  typed and offers **Try again**, and an empty workspace shows an empty state.
- **Persistence**: tasks and the selected role survive a refresh.

## Stack

| Area       | Choice                                                                 |
| ---------- | ---------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Turbopack), React 19                           |
| Language   | TypeScript, strict                                                     |
| Styling    | Tailwind CSS 4, theme tokens in `src/app/globals.css`                  |
| Validation | Zod 4, one schema shared by the form and the task service              |
| Icons      | lucide-react                                                           |
| Tests      | Vitest, React Testing Library, user-event, jsdom                       |
| Tooling    | ESLint, Prettier (with the Tailwind class sorter), pdfkit (source PDF) |

The visual design follows the Claude design canvas supplied with the brief.

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000, redirects to /personal
```

| Command                | What it does                                                  |
| ---------------------- | ------------------------------------------------------------- |
| `npm run dev`          | Development server                                            |
| `npm run build`        | Production build                                              |
| `npm start`            | Serve the production build                                    |
| `npm test`             | Run all tests once                                            |
| `npm run test:watch`   | Run tests again on every change                               |
| `npm run typecheck`    | TypeScript, no output files                                   |
| `npm run lint`         | ESLint                                                        |
| `npm run format:check` | Check formatting (`npm run format` fixes it)                  |
| `npm run pdf`          | Write `team-planner-source.pdf`: every source file in one PDF |

## How it is organised

Four layers. Each one only knows about the ones below it.

```
 components/ui        Button, Dialog, Toast ...     looks only, no task knowledge
        ▲
 features/tasks       screens, hooks, task service  what the user does
 features/shell       header, theme, sidebar, mobile nav, page frame
        │ uses
        ▼
 data                 fake API ──wraps──▶ localStorage store
        │ uses
        ▼
 domain               Task, validation, permissions, limit, errors   the rules
```

- **domain** is plain TypeScript with no React and no browser. It answers "is this task valid?",
  "may this role delete?" and "is the workspace full?".
- **data** stores tasks. `TaskRepository` is the contract (list, create, update, remove).
  `LocalStorageTaskStore` implements it and `FakeTaskApi` wraps any repository to add the delay
  and the failures. `createTaskRepository()` is the one place that picks them, so a real backend
  would be one new class that fits the same contract.
- **task service** (`features/tasks/task-service.ts`) is the single door for every change. It
  checks permission, then validation, then makes one repository call. The 5-task limit and the
  unique-title rule are enforced where the data is saved, so two browser tabs cannot push a
  workspace past 5 or save the same title twice. The form checks the titles already on screen
  too, so the message appears as you type.
- **hooks** hold the screen state: the list, loading, the load error and which task is saving.
  Actions never throw; they return a result the screen turns into a toast, an inline message or
  the Upgrade dialog.
- **components** render and report clicks. They read the permission table to decide what to show.

### One action from click to storage: Add task

1. **Add task** is clicked. If the workspace already has 5 tasks, the Upgrade dialog opens and
   nothing else happens. Otherwise the form opens.
2. Save validates with the shared Zod schema and shows field messages if something is wrong.
3. The hook calls the task service, which checks the role, validates again and calls the
   repository.
4. `FakeTaskApi` waits 1 second, then fails (20%) or passes the call on.
5. `LocalStorageTaskStore` reads that workspace's key, adds the task and writes it back.
6. On success the list updates, the form closes and a toast confirms. On failure nothing was
   saved, the form stays open with the typed values and **Try again** repeats step 3.

### Where the data lives

| Key                               | Holds                          |
| --------------------------------- | ------------------------------ |
| `team-planner:v1:tasks:personal`  | The Personal workspace's tasks |
| `team-planner:v1:tasks:team`      | The Team workspace's tasks     |
| `team-planner:v1:role`            | The role chosen in Team        |
| `team-planner:v1:filter:personal` | The status filter in Personal  |
| `team-planner:v1:filter:team`     | The status filter in Team      |
| `team-planner:v1:theme`           | `light` or `dark`              |

Data read from storage is checked with Zod. Corrupt or missing data, or storage that is blocked,
never crashes the app: it starts empty and logs a warning. To reset the app, clear these keys in
the browser's developer tools.

The delay and the failure rate are constants at the top of `src/data/fake-task-api.ts`
(`FAKE_API_DELAY_MS`, `FAKE_API_FAILURE_RATE`). Tests pass their own values, so they run fast and
never fail by chance.

## Project structure

```
src/
  app/                 routes: / (redirects), /personal, /team, error and not-found pages,
                       providers, global styles and design tokens
  domain/              task, due dates, schema, permissions, limit, errors, workspaces
  data/                repository contract, localStorage store, fake API, remembered settings
  features/
    tasks/             task service, hooks, providers, and the task screens
    shell/             app frame: header, theme, sidebar, mobile nav, skip link
  components/ui/       generic building blocks
  test/                shared test helpers (fixtures, render helper, in-memory planner)
scripts/
  generate-source-pdf.mjs   builds the one-file source PDF
  source-files.mjs          which files go in it, in what order, and line wrapping
```

Tests sit next to the file they test (`*.test.ts` and `*.test.tsx`).

The source files carry no code comments: names, small functions and the tests say what the code does, and this README explains how the pieces fit together.

## Responsive layout and accessibility

- One page structure, adapted with CSS breakpoints: a header on every size, then a sidebar on desktop
  (1024px and up, with the plan card and Upgrade button at the bottom), an icon rail on tablet
  and a workspace switch under the header on phones, with the plan and its Upgrade button just below it. On tablet and desktop the
  title, role panel, filters and list share one card. On phones they stack on the page
  background and each task is its own card, and dialogs become bottom sheets. Checked from 320px to 1280px with no horizontal
  scroll.
- Dialogs use the native `<dialog>` element, so focus is trapped and Escape closes them. Focus
  returns to the control that opened the dialog, or to the same task's controls when that
  control was replaced while saving.
- Status is never shown by colour alone, errors are announced to screen readers, and every
  control can be used with the keyboard. A "Skip to content" link is the first Tab stop.

## Testing

```bash
npm test
```

Tests cover the rules (permissions for every role and action, the limit, validation), the data
layer (workspace isolation, persistence across store instances, corrupt data, failed writes), the
task service and hooks (including retry after a failure), the UI components, and the full
workspace screen for each role. The PDF script has its own tests for file selection and ordering.

## Source PDF

```bash
npm run pdf                       # writes team-planner-source.pdf
npm run pdf -- path/to/other.pdf  # or somewhere else
```

One PDF with a clickable contents page, then every source file, each starting with its path, with
line numbers and page numbers. The list comes from Git, so new files are included before they
are committed and ignored files never are. Left out: `package-lock.json` (generated), `AGENTS.md`
(written by the Next.js tooling) and binary files such as the icon.

## Deploying to Vercel (not done yet)

This is a standard Next.js app with no environment variables and no server-side secrets. When
you are ready:

1. Push the repository to GitHub, GitLab or Bitbucket.
2. In Vercel choose **Add New, Project** and import the repository. The Next.js preset is
   detected; leave the build command, output directory and install command at their defaults.
3. Choose **Deploy**. Every later push to the main branch deploys again, and other branches get
   preview URLs.
4. Open the deployed URL and repeat the checks under "Verifying a build" below on it.

## Verifying a build

```bash
npm run typecheck && npm run lint && npm run format:check && npm test && npm run build
```

Then by hand, at about 375, 768 and 1280px wide: add, edit, complete and delete in Personal and
in Team as Owner; check that Member has no delete and Guest has no add, edit, complete or delete;
check that tasks never appear in the other workspace; add a sixth task and look for the Upgrade
dialog; reload and check that tasks and role remain; keep trying until a request fails, then use
Retry.

## Known limitations

- **No accounts or backend.** The "signed-in user" is a fixed profile, roles are a selector rather
  than real permissions, and data exists only in one browser. Anyone can change the role, and
  anyone can edit `localStorage`. The permission checks are there to keep the app consistent,
  not to secure it.
- **Upgrading is simulated.** The Upgrade dialog explains the limit but there is no plan to buy.
- **Two tabs.** Changes made in one tab show in another after it reloads, not live. The 5-task
  limit still holds, and the second tab shows the Upgrade dialog if it was filled meanwhile.
- **Input borders are light** (`#CDD2DA` on white, about 1.5:1), as in the design canvas. All text
  meets WCAG AA contrast, but the borders alone are below the 3:1 that WCAG 1.4.11 asks for.
  Darkening one token in `globals.css` fixes it if the design allows.
