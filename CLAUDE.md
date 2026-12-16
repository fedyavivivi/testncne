# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**New chat? Read `docs/HANDOFF.md` first:** current state, pending tasks, how the owner works, deploy and backup steps, Windows quirks.

Protocol75 (formerly MedAccred) is a site that helps 3rd-year medical students prepare for the НЦНЭ exam. The README, CHANGELOG, code comments and UI text are all in Russian. Keep new comments and changelog entries in Russian to match. The UI has three locales: `ru`, `kk` (Kazakh) and `en`.

**Deployment model:** the site is a static Vite build that the user deploys with `npm run build && cd dist && surge`. All data and auth live in **Firebase** (Authentication + Firestore). There is no server of ours in production. Security comes only from `firestore.rules`, so anything enforced only in the browser can be bypassed.

## Commands

```bash
npm install
npm run dev            # Vite dev server on :5173 (talks to the real Firebase project from src/firebase.config.ts)
npm run build          # tsc -b && vite build -> dist/ (what gets uploaded to surge)
npm test               # vitest, client tests in tests/
npx vitest run tests/examRules.test.ts   # one test file (add -t "<name>" to run one test)
npm run verify         # static checks (scripts/verify.mjs)
npm run lint           # eslint
npm run typecheck      # tsc -b --noEmit
npm run test:rules     # firestore.rules tests (tests-rules/) on the Firestore emulator; needs Java 21+
VITE_FIREBASE_EMULATOR=1 npm run dev   # use local Firebase emulators (auth :9099, firestore :8080) instead
```

Notes on `npm run test:rules`:
- It runs `scripts/test-rules.mjs` → `firebase emulators:exec` with project `demo-protocol75`, so it never touches the real Firebase project.
- The script puts Java's temp dir on an ASCII path. Without that, the emulator crashes on Windows when the user folder name is Cyrillic.
- `npm test` excludes `tests-rules/` (see `vitest.config.ts`).
- Run it after every `firestore.rules` change.

Firebase setup for a new project is in `FIREBASE.md`. That covers creating the project, enabling email/password auth, creating the 3 bootstrap admins in the console, pasting `firestore.rules` and filling `src/firebase.config.ts`. Until `firebaseConfig` is filled, the site shows a "Firebase не настроен" notice.

## Architecture

### Firebase layer
- `src/firebase.config.ts`: the web config (public, not secret) and `BOOTSTRAP_ADMINS`, the 3 admin emails/usernames. The same email list is hardcoded in `firestore.rules`, so change both together.
- `src/app/backend.ts`: init (plus emulator switch), auth (login by email or admin username, register, logout, reset and change password), catalog, question loading, attempts, and `BackendError` with mapping from Firebase error codes.
- `src/features/admin/data.ts`: every admin write (VIP, roles, collections, questions, bundles, seed import) plus client-side question validation (`cleanQuestion`).
- Firestore layout:
  - `users/{uid}`: profile, role, `vipUntil` (ms), `sessionAuthTime`, counters, `mistakes`.
    - `mistakes` holds up to 300 `"<colId>/<qid>"` ids of wrongly answered questions, newest first. It drives «Повторить мои ошибки» (`src/shared/mistakes.ts`, `src/features/mistakes/`).
    - It is written in the same `updateDoc` as the attempt counters, so it costs no extra write.
    - The client already holds the profile, so reading the list costs nothing.
    - Starting the test reads only the questions not already in memory, at most 50.
  - `collections/{id}`: `isFree`, `inFreeBundle`, `questionCount` and `needsReview` counters maintained by the admin client.
  - `collections/{id}/questions/{qid}`.
  - `bundles/{id}`.
  - `attempts/{id}`.
  - `vipLog/{id}`.
  - `paymentRequests/{uid}`: «Я оплатил» requests, one per user (doc id = uid), with the `amount` paid by Kaspi QR. Payment is by a static Kaspi QR (`public/pay/kaspi-qr.png`); each account pays its own amount (`personalAmount()` in `src/shared/config.ts`: price − 1…99 ₸, the same range is hardcoded in the rules) so the admin can match the payment in Kaspi. Confirmation is manual: there is no server and Kaspi has no API. The user creates only their own, only `pending`, and may re-submit only after it was resolved; admins approve (VIP +30 days and `vipLog` in the same batch) or reject in Admin → Оплата.
  - `reminderPrefs/{uid}` (own settings: `emailOff`, `locale`, `push` subscription) and `reminderLog/{uid}` (written only by the mailer): reminders for VIP students with no tests for 3 days. Sent by `reminders/send.mjs`, a daily GitHub Actions job with its own `package.json`, not by the site. Setup: `docs/REMINDERS.md`. `IDLE_DAYS` is in both `reminders/logic.mjs` and `src/shared/adminUsers.ts` (a test compares them).
  - `groupRating/{gid}`: one row per group for the public (signed-in) group ranking, no member names. `rank` = week × 10⁷ + points per person × 10, so sorting by one field gives this week's ranking without a composite index. Any member's client recomputes it (`syncRating`); the rules re-sum the points from `groupStats`, so change `buildRating` and the rules together. Admin → Рейтинг групп hides a group (`hidden: true`, `rank: 0`); the rules then block member writes until an admin restores it.
  - `questionReports/{uid_day_n}`: question reports. The id encodes the UTC day and n = 1…10, so the rules cap reports at 10 per user per day without counters (an existing id can't be re-created). Admins mark them `resolved` in Admin → Жалобы.
  - `groups/{gid}` and `groupStats/{gid}`: group subscriptions (5 to 10 seats, chosen with a slider; the owner pays for everyone). See the header of `src/app/groups.ts`.
    - Anyone signed in with the link (`gid`) can read `groups/{gid}`; only members and admins can read the weekly table in `groupStats` (one doc per group, one read).
    - While `paidUntil` is in the future, the roster is frozen: otherwise one paid seat could give VIP to many people in turn. A late joiner sets their own `vipUntil` to the group's `paidUntil`, allowed only in the same batch as joining.
    - The price formula is hardcoded in the rules (`amountFits`) and must match `groupPrice()` in `src/shared/config.ts`.
  - Client `Question.id` is `"<colId>/<qid>"`.
  - **Mini-НЦНЭ sets hold 20 questions, DB collections hold 50.** `buildMiniSets()` (`src/shared/miniSets.ts`) cuts the catalog into sets of 20 on the client and packs the leftovers of neighbouring collections into new sets, so simulators (3 × 50) and the question ids in mistakes, bookmarks and notes stay valid.
    - Students see `state.miniSets`; `state.collections` are the DB collections (simulators, admin). The open set's questions are in `state.miniQuestions`.
    - **Subjects (2026-12-15)**: a collection with a `subject` key (`src/shared/subjects.ts`) belongs to the Mini-НЦНЭ subject view. One subject = one DB collection of any size (no 50 limit), plus `subj-<key>-free`, a separate first part of one subject. Subjects are always subscription-only: `isFree` is ignored for them in `fetchCatalog` and in the rules; only the two trial sets (`trialSets`, shown under «Все темы») are free. `src/shared/subjectSets.ts` cuts them into sets of 20 (`buildSubjectSets`), builds «Все темы» (`buildMixedSets`, ids `<anchor>~100001…`) and picks random questions for the custom test (`pickPlaces`, attempts saved as `<anchor>~900000`). While the DB has no subjects, students see the old sets; after that the old 50-question collections stay only for simulators, mistakes, bookmarks and notes (`state.oldSets` keeps titles of old attempts).
    - **Simulators are automatic** (`buildExamSets`, `src/shared/examSets.ts`): open subject questions are cut into exams of 150 on the client, ids `<anchor>~200001…`, questions read by `position` (`ExamBundle.places`, `state.examQuestions`). Seed bundles (`seed-exam-N`) are then hidden and kept in `state.oldBundles` for unfinished attempts; bundles an admin creates by hand stay visible. The remainder under 150 is not used.
    - Hiding: `hidden` on the collection hides a whole subject (enforced by the rules); `hiddenSets` (array of `from` offsets) hides single 20-question sets, in the client only. Hidden questions are left out of «Все темы» and the custom test; set numbers do not shift.
    - Subject questions are read by `position` range, so a set costs about 20 reads whatever the subject size.
    - Adding questions to the end of a subject keeps its existing sets, but reshuffles «Все темы».
    - A set's id is `"<colId>~<from>"`; `attempts.targetId` uses it and the rules check the part before `~`. Old attempts have a plain `colId`.
- **Email verification**: `register()` creates the account and profile, sends the verification email and signs out. `login()` and `initSession()` refuse unverified users (and resend the email). Bootstrap admins are exempt, because they're created in the console without verification. The rules' `activeSession()` also requires `email_verified` (bootstrap admins exempt).
- **One device per account**: login writes the token's `auth_time` to `users/{uid}.sessionAuthTime`. The rules' `activeSession()` only lets a token with that same `auth_time` read paid data or act as admin. The client also subscribes to its own user doc (`onSnapshot`) and signs out with a "replaced" message when the value changes. An admin's "log out everywhere" sets it to 0.
- **Access rules** (`firestore.rules`):
  - **Teachers**: `role == 'teacher'` with `teacherCols` (collection ids) on the profile. Admins create them in Admin → Преподаватели (`createTeacher` → `createAccountFor`, a second temporary Firebase app, so the admin stays signed in). The login maps to `<login>@teacher.protocol-75.surge.sh` (`src/shared/teachers.ts`), an address with no mailbox, so there is no password reset and `activeSession()` skips `email_verified` for this role. The rules' `teaches(colId)` opens only the listed collections; access is per DB collection, not per set of 20.
  - Free collections, and collections flagged `inFreeBundle`, can be read by anyone. Paid questions need VIP or admin.
  - Users may only touch whitelisted fields of their own profile and cannot change their own role or VIP.
  - Admin = `role == 'admin'` on the profile only (bootstrap emails just skip email verification). Any admin can promote or demote anyone else (`setRole` writes `role` + `adminRevoked`). Nobody can change their own role.
  - After any bundle change, `syncFreeBundleFlags()` recomputes `inFreeBundle`.
- **Never bundle `src/data/seed/seed.json` into the client.** It holds every paid question, and `dist/` is public. The admin uploads it through a file input (Admin → Сборники, shown only when the DB is empty).
- New collections for a non-empty DB go through Admin → Сборники → «Добавить сборники из файла» (`importCollectionsFile` in `src/features/admin/data.ts`). The file is `{ format: 'protocol75-collections', importId, title, collections: [{ questions }] }` with kk+ru in each question. It is built from Word files (parse the docx XML, match RU and KZ by order in the file — question numbers can repeat). Such files live in `src/data/seed/collections-*.json`, are gitignored and never bundled. `importId` blocks loading the same file twice. Subject files (`protocol75-subjects`, `src/data/seed/subjects-*.json`, also gitignored) go through the same form (`importSubjectsFile`): the collection doc is written after its questions, so an interrupted upload can be resumed with the same file. `append-*.json` (`protocol75-append`, gitignored, same form, `appendFile`) adds questions to the end of existing collections and skips ones already there. `bank-*.json` (`protocol75-bank`, gitignored) replaces the whole question bank through its own form (`replaceBank`): it downloads a backup first, and new question ids carry the `importId` prefix so old mistakes, bookmarks and notes do not attach to new questions. The same file also goes through «Обновить тексты и пояснения» (`updateBank`, diff in `src/shared/bankPatch.ts`): it edits existing questions in place by id, keeps ids and images, and never adds or deletes.

### Client (`src/`, Vite + TypeScript + Tailwind, no framework)
- `index.html` holds **every screen as static markup** (`<section id="screen-<id>" class="screen-view">`). Screens are shown and hidden by toggling `hidden`. Feature modules fill dynamic parts by element `id`.
- `src/app/store.ts`: a single mutable `state` object, with types for `Question`, `Collection`, `ExamBundle` and others. Of its fields only locale and theme are kept in `localStorage`.
- `src/app/session.ts`: `applyUser`, `refreshCatalog`, and lazy question loading per collection or bundle (built on `backend.ts`).
- **Pages**: `src/shared/pages.ts` is the single list of URL ↔ screen (`/collections/`, `/exam/`, `/login/` …).
  - The build (`sitePages()` in `vite.config.ts` + `src/shared/pageHtml.ts`) writes one HTML file per page from `index.html`, plus `404.html`, `sitemap.xml` and `robots.txt`. In dev every URL serves `index.html`.
  - In-site navigation uses the History API without a reload, so Firebase and the catalog are not re-read. `writeHistory`, `openPage` and `initHistory` in `router.ts` handle URLs, direct opens and Back/Forward.
  - Links to pages are `<a href="/…/" data-navigate="…">`, not buttons. A new page needs an entry in `PAGES`, a `pageTitle_<key>` string in 3 locales and a description in `pageHtml.ts`.
- `src/app/router.ts`: `navigateTo(screenId)` switches screens and **dynamically imports** `src/features/<screen>/index.ts` to call its `render*Screen()`. The dynamic import is deliberate: it lets features statically import `navigateTo` without a circular import at load time.
- `src/app/bootstrap.ts`:
  - **All event handling is delegated** from `document` through `data-navigate`, `data-action` and `data-locale` attributes. Never use inline `onclick` or `onsubmit`.
  - When you add a `data-action` to HTML, add its handler here; `npm run verify` fails otherwise.
  - It also starts the session (`initSession`) and reacts to `onSessionChange`: VIP or role changes and replaced sessions.
- `src/components/layout/shell.ts`: header, theme, `setLocale`, loader, info modal, `isAdminUser()`.
- `src/features/admin/index.ts`: the admin panel UI (users/VIP, collections and questions, exam simulators, own password). Its events are delegated on `#adminRoot` through `data-adm` and `data-adm-form`.
- `src/shared/i18n/translations.ts`: UI strings. Every key must exist in all three locales (checked by `verify` and `tests/i18n.test.ts`). Use `t(key)`. Question text is stored per locale in `Question.translations`.
- `src/shared/config.ts`: collection size in the DB (50), Mini-НЦНЭ set size (20), simulator parts (3 → 150 questions), exam time (180 min). `src/shared/examRules.ts` holds the logic built on these values.
- Seasonal look: `src/styles/newyear.css` applies only under `html.new-year`, set in `main.ts` from 1 December to 14 January (`src/shared/newYear.ts`). It overrides the colour tokens, so use tokens, not hex, in components.
  Garland (`garland.ts`) and snow (`snow.ts`) must stay cheap on weak phones: no `filter: blur`/`box-shadow` glow, no endless CSS animations, and respect `isLite()` from `src/components/layout/lite.ts`.
- Styling: Tailwind plus `src/styles/base.css`. Light and dark colour tokens are in `src/styles/theme.css`.

### Question bank pipeline
The starting bank is built offline from Word files: `pandoc` → `scripts/questions/parse_docx_md.py` → `scripts/questions/build_seed.py` → `src/data/seed/seed.json`. The exact commands are in the README. `seed.json` is about 1 MB; do not read it whole.

## Notes
- The old self-hosted Node/SQLite backend (`server/`) and the Android/Termux bundle were removed. Don't reintroduce a server: everything must work as static files plus Firebase.
- `public/CNAME` holds the surge domain (`protocol-75.surge.sh`; the old `testncne.surge.sh` is no longer used). Vite copies it into `dist/`, so `surge` deploys there without asking.
- `scripts/verify.mjs` checks that `index.html` ids are unique, that every `data-*` action has a handler, that i18n keys are complete, and that no TODO stubs are left. Run it after any HTML, handler or translation change.
- **Bundle splitting**: the entry chunk (`main.ts` → `bootstrap.ts`, router, shell, i18n) must not statically import `src/app/backend.ts`, `src/app/session.ts`, `src/app/stats.ts` or anything from `firebase/*`.
  - `bootstrap.ts` loads them with `loadServer()` (dynamic import) after the first render. Use `import type` for their types.
  - `vite.config.ts` puts the whole Firebase SDK into one `firebase` chunk. Don't split it into app/auth/firestore: the parts import each other in a cycle, and the production build crashes with "Cannot access … before initialization".
  - That crash is invisible in `npm run dev`. Check `npm run build` with `vite preview` (launch config `medaccred-preview`, port 4173).
- **Analytics**: `track(name, params)` from `src/app/track.ts` (no Firebase import, safe in the entry chunk) queues events; `src/app/analytics.ts` (loaded with Firebase) sends them via `firebase/analytics` when `measurementId` is set in `firebase.config.ts` and the host isn't localhost. The router sends a `page_view` per screen (`send_page_view: false`). Never put email, names or uid into events. Google Analytics hosts are whitelisted in the CSP in `vite.config.ts`.
- Firebase Spark free-tier quotas: 50k reads and 20k writes per day. Opening a Mini-НЦНЭ set costs 20-30 reads, a simulator about 150. Avoid patterns that read whole collections on every page view.
- Add user-visible changes to `CHANGELOG.md` (newest first, in Russian).

## UI & Design Constraints
- Before writing UI code for any new screen, output a 5-line design direction and wait for approval:
  1. Product & user (concrete, ban buzzwords like "modern", "clean", "sleek", "minimal").
  2. Real-world visual reference (e.g., Swiss print grid, editorial magazine, technical manual, industrial instrument).
  3. Typography (max 2 font families, explicit scale, body max 65ch).
  4. Color system (1 background family, 1 ink color, 1 non-cliché accent with hex values).
  5. One signature visual detail unique to this interface.
- Hard bans: no purple/indigo gradients, no background glow orbs, no centered badge+headline+2-buttons hero, no 3-column icon-card grids, no border+shadow combo on cards, no placeholder AI copy ("seamless", "unlock", "elevate").
- Keep spacing strictly on a 4px/8px grid. Animate only transform and opacity under 250ms.
