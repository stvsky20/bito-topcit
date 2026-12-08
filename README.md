# Bito

Bito is a responsive web prototype for students reviewing for TOPCIT. The dashboard shows the next lesson, a rolling seven-day study schedule, upcoming sessions, a study streak, and progress in Knowledge zone.

- **Software Development** includes a boundary-values exercise and an unlockable regression-testing follow-up.
- **Data Management** includes a SQL LEFT JOIN exercise with campus booking tables and a worked query result.
- **Systems Architecture & Information Security** and **IT Business** appear in Knowledge zone and are available as scheduling subjects. Their lessons are planned.

Quizzes offer an optional Bito hint, answer-specific feedback, and a retry path. Software Development and Data Management each have five flashcards. Reveal a card, mark it as known or for more practice, and review marked cards again at the end of the deck. An unfinished pass keeps its card order, current card, and reveal state. Reopen it to continue, start over, or shuffle and start a new pass. Lesson completion, the last opened lesson, flashcard ratings, study days, and schedule edits are saved in the current browser. The dashboard uses a labeled starter plan until the first edit. Completing a quiz or reviewing a deck counts as a study day on the device’s local calendar.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Run `npm run build` to create the production bundle and `npm run preview` to preview it locally.

## Design

The [Bito TOPCIT Practice Flow](https://www.figma.com/design/eN1ONVmoRzFHskF2S5Lu6k) defines the lesson layouts. The dashboard adapts the raised navigation, rounded progress meter, and circular day markers from the [Duolingo Community Components kit](https://www.figma.com/design/IDIdZHg1u0uLr5wTu5eOol/DuoLingo-Design-System--Community---Copy-?node-id=0-1). It uses the kit’s streak icon with Bito’s own purple branding and module cartridges.

`src/bito-theme.css` is the active Bito theme and exposes its values to Tailwind v4. `DESIGN.md`, `theme.css`, `variables.css`, and `tokens.json` preserve the original Refero exports for reference.


## Builds and versions

`npm run build` advances the patch version after a successful Vite build, updates both npm manifests, and bundles that version into the navbar. Commit the updated manifests with the iteration. `npm run build:ci` builds the current version without changing it. Vercel uses that command so rebuilding the same commit keeps the same version.
