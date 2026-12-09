import { activityProgress, progressRing } from './activity-progress.js';
import { cartridge, illustration, navigationArrow } from './artwork.js';
import { modules } from './lessons.js';
import { escapeHtml } from './join-example.js';
import { promptMaterial, solutionMaterial } from './practice/material.js';
import { loadReviewDraft } from './flashcard-session.js';
import { readProgressValue, writeProgressValue } from './progress-storage.js';

const archivedCardsBySubject = {
  'software-development': [
    {
      id: 'boundary-values',
      topic: 'Boundary values',
      prompt: 'A booking form accepts groups of 1 to 30. Which four sizes should you test at the limits?',
      answer: 'Test 0, 1, 30, and 31. The form should accept 1 and 30 and reject 0 and 31.',
    },
    {
      id: 'off-by-one',
      topic: 'Off-by-one errors',
      prompt: 'A group of exactly 30 is allowed. What bug could make the form reject 30?',
      answer: 'The condition may require a size below 30 instead of allowing 30. Testing exactly at the limit exposes the difference.',
    },
    {
      id: 'equivalence',
      topic: 'Equivalence partitions',
      prompt: 'Why can one group size sometimes represent many other sizes in a test?',
      answer: 'Inputs that should behave the same form a partition. For a 1–30 limit, test representatives of the below-range, valid-range, and above-range groups.',
    },
    {
      id: 'regression',
      topic: 'Regression testing',
      prompt: 'The limit grows from 30 to 40. Why keep the test that rejects a group of 0?',
      answer: 'It catches a regression. A change that adds valid capacity could accidentally bring back the old zero-person booking bug.',
    },
    {
      id: 'expected-result',
      topic: 'Expected results',
      prompt: 'What makes “I tried 41” an incomplete test record?',
      answer: 'Record the expected result and the actual result as well. If 41 should be rejected but the form accepts it, you can explain and reproduce the failure.',
    },
  ],
  'data-management': [
    {
      id: 'left-join',
      topic: 'LEFT JOIN',
      prompt: 'A student has no booking. Does a LEFT JOIN from students to bookings keep that student?',
      answer: 'Yes. A LEFT JOIN preserves all rows from students, the left table. Booking columns are NULL when no booking matches.',
    },
    {
      id: 'inner-join',
      topic: 'INNER JOIN',
      prompt: 'Which students appear if you change that LEFT JOIN to INNER JOIN?',
      answer: 'Only students with a matching booking appear. A student without a matching booking is dropped from the result.',
    },
    {
      id: 'null-check',
      topic: 'Missing values',
      prompt: 'Which SQL condition finds a missing booking ID: = NULL or IS NULL?',
      answer: 'Use booking_id IS NULL. A comparison such as booking_id = NULL evaluates to unknown, so it does not select missing values.',
    },
    {
      id: 'join-keys',
      topic: 'Keys',
      prompt: 'Why join students to bookings on student_id instead of on name?',
      answer: 'student_id identifies a student uniquely. Names can repeat or change, so joining on a name can pair a booking with the wrong person.',
    },
    {
      id: 'one-to-many',
      topic: 'One-to-many joins',
      prompt: 'A student has two matching bookings. How many result rows does a basic LEFT JOIN return for that student?',
      answer: 'Two rows, one per matching booking. A LEFT JOIN preserves the student but does not combine multiple matches into one row.',
    },
  ],
};

const previousDecksByModule = {
  'technical-communication': ['it-business'],
  'project-management': ['it-business'],
  'integrated-field': ['data-management', 'systems-architecture'],
};

export const flashcardDecks = modules.map((module) => ({
  module,
  cards: module.lessons.flatMap((quiz) => quiz.questions),
  archivedCards: archivedCardsBySubject[module.id] ?? [],
  previousDecks: previousDecksByModule[module.id] ?? [],
}));

export const topicFlashcardDecks = new Map(modules.flatMap((module) => module.lessons.map((lesson) => [lesson.id, {
  module, lesson, cards: lesson.questions, archivedCards: [], previousDecks: previousDecksByModule[module.id] ?? [],
}])));

export function flashcardLink(deck, mode = 'all', resume = false) {
  return '#flashcards/' + deck.module.id + (deck.lesson ? '/' + deck.lesson.id : '')
    + (mode === 'marked' ? '/marked' : '') + (resume ? '/resume' : '');
}

function deckBackLink(deck) {
  const href = deck.lesson ? '#module/' + deck.module.id : '#flashcards';
  return `<a class="back-link" href="${href}">${navigationArrow('left')} ${deck.lesson ? 'Module path' : 'All decks'}</a>`;
}

const flashcardKey = 'bito.topcit.flashcard-progress';

function savedRatings() {
  const value = readProgressValue(flashcardKey);
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function deckRatings(deck) {
  const saved = savedRatings();
  const id = deck.module.id;
  return Object.assign({}, ...deck.previousDecks.map((previous) => saved[previous]), saved[id]);
}

export function reviewedCardCount(deck) {
  const saved = deckRatings(deck);
  return deck.cards.filter(({ id }) => ['known', 'again'].includes(saved[id])).length;
}

export function markedFlashcards(deck) {
  const ratings = deckRatings(deck);
  return [...deck.cards, ...deck.archivedCards].filter((card) => ratings[card.id] === 'again');
}

export function storeFlashcardRating(deck, card, rating) {
  const id = deck.module.id;
  const ratings = savedRatings();
  writeProgressValue(flashcardKey, { ...ratings, [id]: { ...ratings[id], [card.id]: rating } });
}

export function flashcardLock(entry, deck) {
  if (!entry.unlocked) return entry.lockedDetail;
  if (!deck.lesson) return entry.done === entry.total ? '' : 'Finish this module to unlock its full deck.';
  const step = entry.topics.find(({ lesson }) => lesson === deck.lesson).steps[1];
  return step.unlocked ? '' : step.lockedDetail;
}

export function flashcardsMarkup(entries) {
  const drafts = [];
  const decks = flashcardDecks.map((deck) => {
    const entry = entries.find(({ module }) => module === deck.module);
    const allowedTopics = entry.topics.map(({ lesson }) => topicFlashcardDecks.get(lesson.id))
      .filter((topicDeck) => !flashcardLock(entry, topicDeck));
    const fullDeckLock = flashcardLock(entry, deck);
    const practiceDeck = fullDeckLock ? allowedTopics.at(-1) : deck;
    for (const allowed of fullDeckLock ? allowedTopics : [deck, ...allowedTopics]) {
      for (const mode of ['all', 'marked']) {
        const draft = loadReviewDraft(allowed, mode);
        if (draft) drafts.push(draft);
      }
    }
    return {
      deck, practiceDeck, reviewed: reviewedCardCount(deck), marked: markedFlashcards(deck).length,
      lockedDetail: entry.unlocked ? 'Finish the first topic’s reviewer to unlock.' : entry.lockedDetail,
    };
  });
  const resume = drafts.sort((a, b) => b.savedAt - a.savedAt)[0];
  const total = decks.reduce((count, { deck }) => count + deck.cards.length, 0);
  const reviewedTotal = decks.reduce((count, { reviewed }) => count + reviewed, 0);
  const markedTotal = decks.reduce((count, { marked }) => count + marked, 0);

  const deckItems = decks.map(({ deck, practiceDeck, reviewed, lockedDetail }) => {
    const { module, cards } = deck;
    const done = reviewed === cards.length;
    const unfinished = drafts.find(({ deck: saved, mode }) => saved === practiceDeck && mode === 'all');
    const markedDraft = drafts.find(({ deck: saved, mode }) => saved === practiceDeck && mode === 'marked');
    const marked = practiceDeck ? markedFlashcards(practiceDeck).length : 0;
    const openLabel = unfinished ? 'Open saved review' : practiceDeck?.lesson ? 'Review topic' : done ? 'Study again' : 'Review deck';
    const markedLabel = markedDraft ? 'Open marked review' : `${marked} marked`;
    const markedSummary = marked === 1 ? '1 marked card' : `${marked} marked cards`;
    return `
      <li class="flash-deck" data-module="${module.id}"${practiceDeck ? '' : ' data-locked'}>
        <div class="flash-deck-heading">
          ${cartridge(module, done ? 'completed' : 'available')}
          <div>
            <p class="eyebrow">Module ${module.number}${practiceDeck ? '' : ' · Locked'}</p>
            <h3>${module.title}</h3>
          </div>
        </div>
        <div class="flash-deck-progress">
          <span>${reviewed} of ${cards.length} reviewed</span>
          ${unfinished ? `<span>Paused at card ${unfinished.index + 1}</span>` : ''}
          <progress class="meter" value="${reviewed}" max="${cards.length}" aria-label="${module.title} flashcards reviewed"></progress>
        </div>
        ${practiceDeck ? `<div class="flash-deck-actions">
          ${practiceDeck.lesson ? `<p class="flash-deck-scope">${practiceDeck.lesson.title}</p>` : ''}
          <a class="button secondary flash-deck-open" href="${flashcardLink(practiceDeck)}" aria-label="${openLabel} for ${practiceDeck.lesson?.title ?? module.title}">${openLabel}${navigationArrow()}</a>
          ${marked || markedDraft ? `<a class="flash-deck-marked" href="${flashcardLink(practiceDeck, 'marked')}" aria-label="${markedDraft ? 'Open marked review' : 'Study ' + markedSummary} for ${practiceDeck.lesson?.title ?? module.title}">${markedLabel}</a>` : ''}
        </div>` : `<p class="flash-deck-locked">${lockedDetail}</p>`}
      </li>`;
  }).join('');

  return `
    <section class="flashcards-section" aria-labelledby="flashcards">
      <div class="flashcards-overview">
        <div class="flashcards-heading">
          <h2 id="flashcards" tabindex="-1" data-dashboard-section="flashcards">Flashcards</h2>
          <p>Practice recall by module and revisit cards you’ve marked.</p>
        </div>
        <div class="flashcards-overview-progress activity-summary">
          ${progressRing(reviewedTotal, total)}
          <div><strong>${reviewedTotal} of ${total} cards reviewed</strong>${markedTotal ? `<p>${markedTotal} marked for review</p>` : ''}</div>
        </div>
      </div>
      ${resume ? `<section class="flashcards-pickup" data-module="${resume.deck.module.id}" aria-labelledby="flashcards-pickup-title">
        ${cartridge(resume.deck.module, 'available')}
        <div class="flashcards-pickup-copy">
          <p class="eyebrow">${resume.mode === 'marked' ? 'Paused marked review' : 'Paused review'}</p>
          <h3 id="flashcards-pickup-title">${resume.deck.lesson?.title ?? resume.deck.module.title}</h3>
          <p>Card ${resume.index + 1} of ${resume.cards.length}${resume.deck.lesson ? ' · ' + resume.deck.module.title : ''}</p>
        </div>
        <a class="button flash-resume-button" href="${flashcardLink(resume.deck, resume.mode, true)}">Resume review${navigationArrow()}</a>
      </section>` : ''}
      <ol class="flash-deck-list" role="list" aria-label="Module decks">${deckItems}</ol>
    </section>`;
}

export function reviewChoiceMarkup({ deck, mode, cards, draft, notice }) {
  const label = mode === 'marked' ? 'Marked flashcards' : 'Flashcards';
  const total = cards.length;
  const cardCount = total === 1 ? '1 card' : total + ' cards';

  return `
    <section class="flash-review" aria-labelledby="screen-heading">
      ${deckBackLink(deck)}
      <div class="flash-summary">
        <div class="flashcards-heading">
          <p class="eyebrow">${label}</p>
          <h1 id="screen-heading" tabindex="-1">${deck.lesson?.title ?? deck.module.title}</h1>
          ${draft
            ? '<p>You have an unfinished review. Continue where you left off or start a new pass.</p>'
            : `<p>${cardCount}. Try to recall each answer, then reveal it to check.</p>`}
        </div>
        ${illustration('welcome')}
      </div>
      ${notice ? `<p class="review-notice" role="status">${notice}</p>` : ''}
      ${draft ? `<div class="flash-resume-progress activity-summary">
        ${progressRing(draft.rated.size, draft.cards.length)}
        <p>${draft.rated.size} of ${draft.cards.length} reviewed · Resume at card ${draft.index + 1}${draft.shuffled ? ' · Shuffled' : ''}</p>
      </div>` : ''}
      <div class="mode-actions flashcard-actions resume-actions">
        ${draft ? '<button type="button" class="button primary" data-review="continue">Continue review</button>' : ''}
        <button type="button" class="button ${draft ? 'secondary' : 'primary'}" data-review="start">${draft ? 'Start over' : 'Start review'}</button>
        ${total > 1 ? `<button type="button" class="button secondary" data-review="shuffle">${draft ? 'Shuffle and start over' : 'Shuffle and start'}</button>` : ''}
      </div>
    </section>`;
}

export function reviewMarkup({ deck, mode, cards, index, revealed, shuffled, rated }) {
  const card = cards[index];
  const forward = rated.has(card.id) ? 'Next' : 'Skip';
  return `
    <section class="flash-review" aria-labelledby="screen-heading">
      ${deckBackLink(deck)}
      <div class="flashcards-heading">
        <p class="eyebrow">${mode === 'marked' ? 'Marked flashcards' : 'Flashcards'}${shuffled ? ' · Shuffled' : ''}</p>
        <h1 id="screen-heading" tabindex="-1">${deck.lesson?.title ?? deck.module.title}</h1>
      </div>
      ${activityProgress({
        label: 'Flashcard review progress', value: rated.size, total: cards.length, status: `${rated.size} / ${cards.length} reviewed`,
        context: `Card ${index + 1} of ${cards.length}`, sticky: true,
      })}
      <div class="flashcard-stack" data-depth="${Math.min(2, cards.length - 1)}">
      <article class="flashcard" aria-labelledby="flash-prompt">
        <p class="flashcard-topic">${card.topic}</p>
        <div class="flashcard-face">
          <h2 id="flash-prompt" tabindex="-1">${escapeHtml(card.flashPrompt ?? card.prompt)}</h2>
          ${card.scenario ? `<p class="quiz-scenario">${escapeHtml(card.scenario)}</p>` : ''}
          ${promptMaterial(card)}
          ${revealed ? `<section class="flashcard-answer feedback-panel" data-outcome="correct" aria-labelledby="flash-answer">
            <h3 id="flash-answer" tabindex="-1">Correct answer</h3>
            <p>${escapeHtml(card.answer)}</p>
            ${solutionMaterial(card)}
          </section>` : ''}
        </div>
      </article>
      </div>
      <div class="mode-actions flashcard-actions">
        ${revealed ? `
          <button type="button" class="button secondary" data-review="again" data-outcome="incorrect">Study again</button>
          <button type="button" class="button primary" data-review="known" data-outcome="correct">Got it</button>
        ` : '<button type="button" class="button primary" data-review="reveal">Reveal answer</button>'}
      </div>
      ${cards.length > 1 ? `<div class="mode-actions flashcard-navigation" role="group" aria-label="Browse cards">
        <button type="button" class="button secondary" data-review="previous"${index === 0 ? ' disabled' : ''}>${navigationArrow('left')} Previous</button>
        <button type="button" class="button secondary" data-review="${forward.toLowerCase()}">${forward} ${navigationArrow()}</button>
      </div>` : ''}
    </section>`;
}

export function tossFlashcard(stack, outgoing, previous) {
  if (!stack || !outgoing) return;
  const incoming = stack.querySelector('.flashcard');
  outgoing.inert = true;
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.removeAttribute('aria-labelledby');
  for (const node of outgoing.querySelectorAll('[id]')) node.removeAttribute('id');
  outgoing.classList.add('flashcard-outgoing');
  stack.append(outgoing);

  const easing = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const flight = outgoing.animate([
    { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
    {
      transform: previous ? 'translate(-4%, 16%) rotate(-4deg) scale(.94)' : 'translate(6%, -48%) rotate(9deg) scale(.91)',
      opacity: 0,
    },
  ], { duration: previous ? 160 : 220, easing });
  flight.finished.then(() => outgoing.remove(), () => outgoing.remove());

  incoming.animate([
    { transform: 'translate(2%, 9px) scale(.97)' },
    { transform: 'translate(0, 0) scale(1)' },
  ], { duration: 180, easing });
}

export function reviewResultMarkup({ deck, mode, cards, again }, quizReady) {
  const known = cards.length - again.length;
  const label = (count) => count === 1 ? '1 card' : count + ' cards';
  return `
    <section class="flash-review" aria-labelledby="screen-heading">
      ${deckBackLink(deck)}
      <div class="flash-summary">
        <div class="flashcards-heading">
          <p class="eyebrow">${deck.lesson?.title ?? deck.module.title}</p>
          <h1 id="screen-heading" tabindex="-1">Review complete</h1>
          <p>${label(cards.length)} reviewed in this pass.</p>
        </div>
        ${illustration('celebrate')}
      </div>
      <dl class="flash-results">
        <div class="feedback-panel" data-outcome="correct"><dt>Got it</dt><dd>${known}</dd></div>
        <div class="feedback-panel" data-outcome="incorrect"><dt>Study again</dt><dd>${again.length}</dd></div>
      </dl>
      <div class="mode-actions flashcard-actions">
        ${again.length
          ? mode === 'marked'
            ? '<button type="button" class="button primary" data-review="retry">Study marked cards</button>'
            : `<a class="button ${quizReady ? 'secondary' : 'primary'}" href="${flashcardLink(deck, 'marked')}">Study marked cards</a>`
          : mode === 'all'
            ? '<button type="button" class="button secondary" data-review="restart">Review entire deck</button>'
            : `<a class="button secondary" href="${flashcardLink(deck)}">Review entire deck</a>`}
        <a class="button ${!quizReady && again.length ? 'secondary' : 'primary'}" href="${quizReady ? '#lesson/' + deck.lesson.id : '#module/' + deck.module.id}">${quizReady ? 'Take quiz' : 'Back to module path'}</a>
      </div>
    </section>`;
}
