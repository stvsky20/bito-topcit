# Bito

Bito is a responsive web prototype for students reviewing for TOPCIT. The dashboard shows the next lesson, a rolling seven-day study schedule, upcoming sessions, a study streak, and progress in Knowledge zone.

The learning path covers eight modules, including Critical Thinking. Within each topic, the reviewer unlocks the flashcards, and the flashcards unlock the quiz. Finish each topic in order to unlock the next module. Checkpoint mock tests cover Modules 1–3 and 4–6 and must be submitted before the next module opens. The final mock test opens after Module 8 and covers all eight modules. Each test can be scheduled and keeps a separate saved attempt.

- **Software Development** includes a boundary-values exercise and an unlockable regression-testing follow-up.
- **Data Management** includes a SQL LEFT JOIN exercise with campus booking tables and a worked query result.
- **Systems Architecture & Information Security** and **IT Business** appear in Knowledge zone and are available as scheduling subjects. Their lessons are planned.

Quizzes offer an optional Bito hint, answer-specific feedback, and a retry path. Software Development and Data Management each have five flashcards. Reveal a card, mark it as known or for more practice, and review marked cards again at the end of the deck. An unfinished pass keeps its card order, current card, and reveal state. Reopen it to continue, start over, or shuffle and start a new pass. Lesson completion, the last opened lesson, flashcard ratings, study days, and schedule edits are saved in the current browser. The study schedule starts empty and shows sessions the learner adds. Completing a quiz or reviewing a deck counts as a study day on the device’s local calendar.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Run `npm run build` to create the production bundle and `npm run preview` to preview it locally.

## Google sign-in and cloud progress

1. Create a Supabase Free project and apply the files in `supabase/migrations/` in order using its SQL Editor or the Supabase CLI.
2. Follow the [Supabase Google sign-in guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) to create a Google OAuth web client. Register the callback URL displayed by Supabase in the Google client, then put the client ID and secret in the Supabase Google provider settings.
3. In Supabase Authentication URL Configuration, set the Site URL to the deployed Bito URL. Allow that URL and `http://localhost:5173/` if testing locally.
4. Copy `.env.example` to `.env.local` and enter the Supabase project URL and publishable key. Set the same two variables in the Vercel project and redeploy so Vite picks them up. Keep the Google client secret and Supabase server keys out of Vite variables.

Students sign in with Google before opening the study app. The Profile dialog shows the signed-in Google account and sync status. Students can also import existing browser progress from an earlier version of Bito. The import fills empty records in the account. Bito syncs completed reviewers and quizzes, flashcard ratings and drafts, mock test progress, study plans and streak dates. Pending saves retry on reconnect or from Profile. Completions and study dates merge across devices. For other records, the last successful sync wins when two devices edit the same record.

Profile also offers **Reset progress**, which clears the account’s course progress and saved activities after confirmation. **Dev Mode** highlights correct answers in quizzes and mock tests for the current browser tab.

### Live mock tests

Apply `supabase/migrations/20261210000000_live_mock.sql` to enable **Mock test → Play with friends**. Two to eight signed-in learners share one 12-question, 15-minute round. Supabase sets the deadline, saves each player’s answers, and releases results after everyone submits or time runs out. Live rounds are separate from solo course progress. Realtime updates the room, with polling as a fallback.

## Design

The [Bito TOPCIT Practice Flow](https://www.figma.com/design/eN1ONVmoRzFHskF2S5Lu6k) defines the lesson layouts. The dashboard adapts the raised navigation, rounded progress meter, and circular day markers from the [Duolingo Community Components kit](https://www.figma.com/design/IDIdZHg1u0uLr5wTu5eOol/DuoLingo-Design-System--Community---Copy-?node-id=0-1). It uses the kit’s streak icon with Bito’s own purple branding and module cartridges.

`src/bito-theme.css` is the active Bito theme and exposes its values to Tailwind v4. `DESIGN.md`, `theme.css`, `variables.css`, and `tokens.json` preserve the original Refero exports for reference.


## Builds and versions

`npm run build` advances the patch version after a successful Vite build, updates both npm manifests, and bundles that version into the navbar. Commit the updated manifests with the iteration. `npm run build:ci` builds the current version without changing it. Vercel uses that command so rebuilding the same commit keeps the same version.
