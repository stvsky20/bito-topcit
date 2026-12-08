import { cartridge, illustration } from './artwork.js';
import { modules } from './lessons.js';

const cardsBySubject = {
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

export const flashcardDecks = modules
  .filter(({ id }) => Object.hasOwn(cardsBySubject, id))
  .map((module) => ({ module, cards: cardsBySubject[module.id] }));
export const flashcardKey = 'bito.topcit.flashcard-progress';
const inMemoryRatings = Object.create(null);

function savedRatings() {
  try {
    const value = JSON.parse(localStorage.getItem(flashcardKey));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function cardRatings(deck) {
  const id = deck.module.id;
  const saved = { ...savedRatings()[id], ...inMemoryRatings[id] };
  return new Map(deck.cards.flatMap(({ id: cardId }) =>
    ['known', 'again'].includes(saved[cardId]) ? [[cardId, saved[cardId]]] : []));
}

export function markedFlashcards(deck) {
  const ratings = cardRatings(deck);
  return deck.cards.filter(({ id }) => ratings.get(id) === 'again');
}

export function storeFlashcardRating(deck, card, rating) {
  const id = deck.module.id;
  const next = Object.fromEntries(cardRatings(deck));
  next[card.id] = rating;
  try {
    localStorage.setItem(flashcardKey, JSON.stringify({ ...savedRatings(), [id]: next }));
    delete inMemoryRatings[id];
  } catch {
    inMemoryRatings[id] = next;
  }
}

export function flashcardsMarkup() {
  const decks = flashcardDecks.map((deck) => {
    const { module, cards } = deck;
    const ratings = cardRatings(deck);
    const reviewed = ratings.size;
    const marked = [...ratings.values()].filter((rating) => rating === 'again').length;
    return `
      <li class="flash-deck-item">
        <a class="module-card flash-deck" href="#flashcards/${module.id}">
          ${cartridge(module, reviewed === cards.length ? 'completed' : 'available')}
          <div class="module-copy">
            <h2>${module.title}</h2>
            <p>${cards.length} cards</p>
            <span class="module-progress">${reviewed} of ${cards.length} reviewed</span>
          </div>
        </a>
        ${marked ? `<a class="flash-deck-review" href="#flashcards/${module.id}/marked">
          Study ${marked} marked ${marked === 1 ? 'card' : 'cards'}
        </a>` : ''}
      </li>`;
  }).join('');

  return `
    <section class="flashcards-page" aria-labelledby="screen-heading">
      <div class="flashcards-heading">
        <h1 id="screen-heading" tabindex="-1">Review flashcards</h1>
        <p>Recall each answer before you reveal it.</p>
      </div>
      <ul class="module-list">${decks}</ul>
    </section>`;
}

export function reviewMarkup({ deck, cards, index, revealed }) {
  const { module } = deck;
  const card = cards[index];
  return `
    <section class="flash-review" aria-labelledby="screen-heading">
      <a class="back-link" href="#flashcards"><span aria-hidden="true">←</span> All decks</a>
      <div class="flashcards-heading">
        <p class="eyebrow">Flashcards</p>
        <h1 id="screen-heading" tabindex="-1">${module.title}</h1>
      </div>
      <div class="flashcard-meter">
        <progress class="meter" aria-label="Cards reviewed this pass" value="${index}" max="${cards.length}"></progress>
        <p>Card ${index + 1} of ${cards.length}</p>
      </div>
      <article class="flashcard" aria-labelledby="flash-prompt">
        <p class="flashcard-topic">${card.topic}</p>
        <div class="flashcard-face">
          <h2 id="flash-prompt">${card.prompt}</h2>
          ${revealed ? `<section class="flashcard-answer feedback-panel" data-outcome="correct" aria-labelledby="flash-answer">
            <h3 id="flash-answer" tabindex="-1">Correct answer</h3>
            <p>${card.answer}</p>
          </section>` : ''}
        </div>
      </article>
      <div class="mode-actions flashcard-actions">
        ${revealed ? `
          <button type="button" class="button secondary" data-review="again" data-outcome="incorrect">Study again</button>
          <button type="button" class="button primary" data-review="known" data-outcome="correct">Got it</button>
        ` : '<button type="button" class="button primary" data-review="reveal">Reveal answer</button>'}
      </div>
    </section>`;
}

export function reviewResultMarkup({ deck, cards, again }) {
  const known = cards.length - again.length;
  const label = (count) => count === 1 ? '1 card' : count + ' cards';
  return `
    <section class="flash-review" aria-labelledby="screen-heading">
      <a class="back-link" href="#flashcards"><span aria-hidden="true">←</span> All decks</a>
      <div class="flash-summary">
        <div class="flashcards-heading">
          <p class="eyebrow">${deck.module.title}</p>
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
          ? '<button type="button" class="button primary" data-review="retry">Study marked cards</button>'
          : '<button type="button" class="button secondary" data-review="restart">Review entire deck</button>'}
        <a class="button ${again.length ? 'secondary' : 'primary'}" href="#module/${deck.module.id}">Go to quizzes</a>
      </div>
    </section>`;
}
