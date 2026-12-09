import './styles.css';
import './dashboard.css';
import './flashcards.css';
import './practice/practice.css';
import './practice/mock-test.css';
import './reviewer/styles.css';
import './activity-progress.css';
import './account.css';
import { connectAccount } from './account.js';
import { activityProgress, connectActivityProgress } from './activity-progress.js';
import { cartridge, illustration, navigationArrow } from './artwork.js';
import { connectStudyPlanner, dashboardMarkup } from './dashboard.js';
import { connectStudyCalendar } from './study-calendar.js';
import { completeReviewer, lastLearningActivity, recordStudyDay, rememberLesson, rememberReviewer, reviewedModules } from './study-plan.js';
import { learningProgress, moduleProgress, percentComplete, remainingLabel } from './learning-progress.js';
import { renderJoinExample } from './join-example.js';
import { modules } from './lessons.js';
import { quizFeedbackMarkup, quizQuestionMarkup, quizResultMarkup } from './practice/quiz.js';
import { showCurrentQuestionTile, updateQuestionNavigator } from './practice/question-nav.js';
import { connectMockTest } from './practice/mock-test.js';
import { connectReviewer, jumpToReviewerSection } from './reviewer/interactions.js';
import { reviewerMarkup } from './reviewer/view.js';
import { flashcardDecks, flashcardsMarkup, markedFlashcards, reviewChoiceMarkup, reviewMarkup, reviewResultMarkup, storeFlashcardRating, tossFlashcard } from './flashcards.js';
import { loadReviewDraft, saveReviewDraft, shuffleCards } from './flashcard-session.js';
import { isCurrentProgressStorageKey, readProgressValue, writeProgressValue } from './progress-storage.js';

const main = document.querySelector('#main');
const signInScreen = document.querySelector('#sign-in-screen');
const skipLink = document.querySelector('.skip-link');
const headerContext = document.querySelector('#header-context');
const rail = document.querySelector('.dashboard-rail');
const siteHeader = document.querySelector('.site-header');
const dashboardLinks = rail.querySelectorAll('[data-dashboard-link]');
const progressKey = 'bito.topcit.completed-lessons';
const moduleById = new Map(modules.map((module) => [module.id, module]));
const lessonById = new Map(modules.flatMap((module) =>
  [...module.lessons, ...(module.legacyLessons ?? [])].map((lesson) => [lesson.id, { module, lesson }])));
let completed;
let attempt;
let review;
let disconnectActivityProgress;

function readProgress() {
  const saved = readProgressValue(progressKey);
  return new Set(Array.isArray(saved) ? saved.filter((id) => lessonById.has(id)) : []);
}

function recordCompletion(id) {
  recordStudyDay();
  completed = new Set([...readProgress(), ...completed, id]);
  writeProgressValue(progressKey, [...completed]);
}

function isUnlocked(module, lesson) {
  if (lesson.questions) return true;
  const index = module.legacyLessons.indexOf(lesson);
  return index === 0 || completed.has(module.legacyLessons[index - 1].id) || completed.has(lesson.id);
}

function moduleLink(module) {
  return '#module/' + module.id;
}

function lessonLink(lesson) {
  return '#lesson/' + lesson.id;
}

function renderScreen(markup, { focus = true, module, title } = {}) {
  disconnectActivityProgress?.();
  main.innerHTML = markup;
  const onDashboard = !module;
  rail.hidden = !onDashboard;
  siteHeader.hidden = onDashboard;
  document.body.classList.toggle('on-dashboard', onDashboard);
  headerContext.textContent = module?.title ?? 'TOPCIT review';
  document.title = (title ?? attempt?.lesson.title ?? module?.title ?? 'Study dashboard') + ' · Bito';
  if (focus) {
    main.querySelector('h1').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  disconnectActivityProgress = connectActivityProgress(main, rail);
  showCurrentQuestionTile(main);
}

function renderHero(label, title, description) {
  return `
    <div class="hero">
      <div class="hero-copy">
        <p class="eyebrow">${label}</p>
        <h1 id="screen-heading" tabindex="-1">${title}</h1>
        <p>${description}</p>
      </div>
      ${illustration('welcome')}
    </div>`;
}

function selectDashboardLink(section) {
  for (const link of dashboardLinks) {
    if (link.dataset.dashboardLink === section) {
      link.setAttribute('aria-current', ['home', 'flashcards', 'mock-test'].includes(section) ? 'page' : 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function renderDashboard(section, focus, scrollToSection) {
  const progress = learningProgress(completed, reviewedModules(), lastLearningActivity());
  renderScreen(dashboardMarkup(progress), { focus: focus && section === 'home' });
  selectDashboardLink(section);
  if (section !== 'home' && scrollToSection) {
    const heading = document.getElementById(section);
    if (focus) heading.focus({ preventScroll: true });
    heading.scrollIntoView();
  }
}

function renderDecks(focus) {
  renderScreen(flashcardsMarkup(), { focus, title: 'Flashcards' });
  selectDashboardLink('flashcards');
}

function openReview(deck, mode, focus = true, notice) {
  const draft = loadReviewDraft(deck, mode);
  const cards = mode === 'marked' ? markedFlashcards(deck) : deck.cards;

  if (cards.length === 0 && !draft) {
    history.replaceState(null, '', '#flashcards/' + deck.module.id);
    openReview(deck, 'all', focus, notice);
    return;
  }

  review = { deck, mode, cards: cards.length ? cards : draft.cards, draft, setup: true, notice };
  renderReview(focus);
}

function renderReview(focus = true) {
  const markup = review.setup ? reviewChoiceMarkup(review)
    : review.index === review.cards.length ? reviewResultMarkup(review) : reviewMarkup(review);
  renderScreen(markup, { focus, title: 'Flashcards · ' + review.deck.module.title });
  selectDashboardLink('flashcards');
}

function saveCurrentReview() {
  if (saveReviewDraft(review)) return true;
  openReview(review.deck, review.mode, true, 'This review changed in another tab. Choose how to continue.');
  return false;
}

function handleReview(action, pointer) {
  if (review.setup) {
    if (action === 'continue' && review.draft) {
      review = review.draft;
    } else if (action === 'start' || action === 'shuffle') {
      const { deck, mode, cards } = review;
      const shuffled = action === 'shuffle';
      review = { deck, mode, cards: shuffled ? shuffleCards(cards) : cards, index: 0, revealed: false, shuffled, rated: new Set(), again: [] };
      saveReviewDraft(review, { replace: true });
    } else {
      return;
    }
    renderReview();
    return;
  }

  if (review.index === review.cards.length) {
    if (action === 'retry' || action === 'restart') {
      openReview(review.deck, action === 'retry' ? 'marked' : 'all');
    }
    return;
  }

  const card = review.cards[review.index];
  const nextIndex = () => {
    if (review.index + 1 < review.cards.length) return review.index + 1;
    const pending = review.cards.findIndex(({ id }) => id !== card.id && !review.rated.has(id));
    return pending === -1 ? 0 : pending;
  };
  const move = (index) => {
    const animate = pointer && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const outgoing = animate ? main.querySelector('.flashcard-stack > .flashcard:not(.flashcard-outgoing)') : null;
    review.index = index;
    review.revealed = review.rated.has(review.cards[index]?.id);
    if (!saveCurrentReview()) return false;
    renderReview();
    main.querySelector('#flash-prompt')?.focus({ preventScroll: true });
    tossFlashcard(main.querySelector('.flashcard-stack'), outgoing, action === 'previous');
    return true;
  };
  if (action === 'previous') {
    if (review.index > 0) move(review.index - 1);
    return;
  }
  if (action === 'skip' || action === 'next') {
    if (review.cards.length > 1) move(nextIndex());
    return;
  }
  if (action === 'reveal') {
    review.revealed = true;
    if (!saveCurrentReview()) return;
    renderReview(false);
    document.querySelector('#flash-answer').focus();
    return;
  }

  if (!review.revealed || !['known', 'again'].includes(action)) return;
  review.rated.add(card.id);
  review.again = review.again.filter(({ id }) => id !== card.id);
  if (action === 'again') review.again.push(card);
  const complete = review.rated.size === review.cards.length;
  if (move(complete ? review.cards.length : nextIndex())) {
    storeFlashcardRating(review.deck, card, action);
    if (complete) recordStudyDay();
  }
}

function renderModule(module, focus) {
  const { lessons } = module;
  const progress = moduleProgress(module, completed, reviewedModules(), lastLearningActivity());
  const finished = progress.reviewerDone;
  const cards = lessons.map((lesson) => {
    const done = completed.has(lesson.id);
    const state = done ? 'completed' : finished ? 'available' : 'locked';
    const count = lesson.questions.length;
    const current = progress.next?.href === lessonLink(lesson);
    const detail = (done ? 'Completed' : current ? 'Next quiz' : lesson.topic) + ' · ' + count + (count === 1 ? ' question' : ' questions');
    const content = `
      ${cartridge(module, state)}
      <span class="lesson-copy">
        <strong>${lesson.title}</strong>
        <span>${detail}</span>
      </span>`;
    return state === 'locked' ? `<li><div class="lesson-card" data-state="locked">${content}</div></li>`
      : `<li><a class="lesson-card" data-state="${state}"${current ? ' aria-current="step"' : ''} href="${lessonLink(lesson)}">${content}</a></li>`;
  }).join('');

  renderScreen(`
    <section class="path" aria-labelledby="screen-heading">
      <a class="back-link" href="#knowledge-zone">${navigationArrow('left')} All modules</a>
      ${renderHero('Module ' + module.number, module.title, module.intro)}
      <div class="module-detail-progress">
        <progress class="meter" aria-label="${module.title} progress" max="${progress.total}" value="${progress.done}"></progress>
        <p><strong>${percentComplete(progress.done, progress.total)}% complete</strong> · ${remainingLabel(progress)}</p>
      </div>
      <section class="module-reviewer" aria-labelledby="reviewer-heading">
        ${cartridge(module, finished ? 'completed' : 'available')}
        <div><h2 id="reviewer-heading">Module reviewer</h2><p>${finished ? 'Review complete' : '5–10 minutes with checkpoints'}</p></div>
        <a class="button ${finished ? 'secondary' : 'primary'}" href="#reviewer/${module.id}">${finished ? 'Read again' : progress.next.action}</a>
      </section>
      <section class="lesson-section" aria-labelledby="lessons-heading">
        <div class="section-heading">
          <h2 id="lessons-heading">Quizzes</h2>
          <p>${finished ? (lessons.length - progress.pending.length) + ' of ' + lessons.length + ' complete' : 'Finish the reviewer to unlock the quizzes.'}</p>
        </div>
        <ul class="lesson-list">${cards}</ul>
      </section>
      <div class="screen-action mode-actions">
        <a class="button secondary" href="#flashcards/${module.id}">Review flashcards</a>
      </div>
    </section>`, { focus, module });
}

function lessonContext() {
  const { module, lesson } = attempt;
  return `<p class="eyebrow">${module.title} <span aria-hidden="true">/</span> ${lesson.title}</p>`;
}

function renderQuestion() {
  const { module, lesson, hintOpen } = attempt;
  const options = lesson.choices.map(({ label }, index) => `
    <label class="answer">
      <input type="radio" name="answer" value="${index}" required>
      <span>${label}</span>
    </label>`).join('');

  renderScreen(`
    <section class="lesson-screen" aria-labelledby="screen-heading">
      ${lessonContext()}
      ${activityProgress({ label: 'Quiz progress', value: 0, total: 1, status: '0 / 1 answered', context: 'Question 1 of 1', sticky: true })}
      <div class="question-layout">
        <div class="question-body">
          <h1 id="screen-heading" tabindex="-1">${lesson.titleQuestion}</h1>
          <p id="question-scenario">${lesson.scenario} Select one answer.</p>
          ${lesson.join ? renderJoinExample(lesson.join) : ''}
          <form id="answer-form" aria-describedby="question-scenario">
            <fieldset>
              <legend class="sr-only">Choose the input set</legend>
              ${options}
            </fieldset>
          </form>
        </div>
        <aside class="hint" aria-label="Bito’s hint">
          <button class="button hint-toggle" type="button" data-action="hint"
            aria-expanded="${hintOpen}" aria-controls="hint-content">${hintOpen ? 'Hide' : 'Show'} Bito’s hint</button>
          <div class="hint-content" id="hint-content"${hintOpen ? '' : ' hidden'}>
            ${illustration('hint')}
            <div><strong>Bito’s hint</strong><p>${lesson.hint}</p></div>
          </div>
        </aside>
        <div class="screen-action">
          <button class="button primary" type="submit" form="answer-form" id="check-answer" disabled>Check answer</button>
        </div>
      </div>
    </section>`, { module });
}

function renderIncorrect(choice) {
  renderScreen(`
    <section class="lesson-screen feedback-screen" aria-labelledby="screen-heading">
      ${lessonContext()}
      ${activityProgress({ label: 'Quiz progress', value: 1, total: 1, status: '1 / 1 answered', context: 'Question 1 of 1', sticky: true })}
      <div class="feedback-layout">
        <div class="feedback-main" data-outcome="incorrect">
          <p class="outcome-label">Incorrect answer</p>
          <h1 id="screen-heading" tabindex="-1">${attempt.lesson.join ? 'Not quite. Try again.' : 'Not quite. Try another set.'}</h1>
          <div class="worked-answer incorrect feedback-panel">
            <h2>${attempt.lesson.join ? 'What did the query keep?' : 'What did your inputs miss?'}</h2>
            <p>${choice.feedback}</p>
          </div>
        </div>
        <aside class="encouragement">
          ${illustration('hint')}
          <p>${attempt.lesson.hint}</p>
        </aside>
        <div class="screen-action">
          <button class="button primary" type="button" data-action="retry">Try again</button>
        </div>
      </div>
    </section>`, { module: attempt.module });
}

function renderResult() {
  const { module, lesson } = attempt;
  const cases = lesson.cases?.map(({ input, accepted }) => `
    <li class="case-tile" data-accepted="${accepted}">
      <span>${accepted ? 'Accept' : 'Reject'}</span>
      <strong>${input}</strong>
    </li>`).join('');

  renderScreen(`
    <section class="lesson-screen result-screen" aria-labelledby="screen-heading">
      ${lessonContext()}
      <div class="result-layout">
        <div class="result-heading">
          <h1 id="screen-heading" tabindex="-1">Lesson complete</h1>
          <p class="score">1 of 1 correct</p>
        </div>
        <div class="worked-answer feedback-panel" data-outcome="correct">
          <h2>${lesson.explanationTitle ?? 'Why these inputs work'}</h2>
          <p>${lesson.explanation}</p>
          ${lesson.join
            ? renderJoinExample(lesson.join, { showResult: true })
            : `<ul class="case-list" aria-label="Expected outcomes">${cases}</ul>`}
        </div>
        <div class="result-companion">
          <div class="celebration-art">${illustration('celebrate')}</div>
          <div class="completion-card">
            ${cartridge(module, 'completed')}
            <div><strong>${lesson.title}</strong><p>Completed</p></div>
          </div>
        </div>
        <div class="screen-action mode-actions">
          <a class="button primary" href="${moduleLink(module)}">Back to lesson path</a>
          <a class="button secondary" href="#flashcards/${module.id}">Review flashcards</a>
        </div>
      </div>
    </section>`, { module });
}

function startQuiz(focus = true) {
  const total = attempt.lesson.questions.length;
  attempt.answers = Array(total).fill(null);
  attempt.selections = Array(total).fill(null);
  attempt.flags = Array(total).fill(false);
  showQuizQuestion(0, focus);
}

function showQuizQuestion(index, focus = true) {
  if (!Number.isInteger(index) || index < 0 || index >= attempt.answers.length) return;
  attempt.questionIndex = index;
  const view = attempt.answers[index] === null ? quizQuestionMarkup : quizFeedbackMarkup;
  renderScreen(view(attempt), { focus, module: attempt.module });
}

function advanceQuiz() {
  const next = attempt.answers.indexOf(null, attempt.questionIndex + 1);
  const unanswered = next === -1 ? attempt.answers.indexOf(null) : next;
  if (unanswered === -1) {
    recordCompletion(attempt.lesson.id);
    renderScreen(quizResultMarkup(attempt), { module: attempt.module });
    return;
  }
  showQuizQuestion(unanswered);
}

function renderRoute(focus = true, scrollToSection = focus) {
  if (!completed) return;
  const [fragment, id, mode] = window.location.hash.slice(1).split('/');
  stopReviewerLab();
  attempt = undefined;
  review = undefined;

  if (fragment === 'reviewer' && moduleById.has(id)) {
    const module = moduleById.get(id);
    const finished = reviewedModules().has(id);
    if (!finished) rememberReviewer(id);
    renderScreen(reviewerMarkup(module, finished), { focus, module, title: module.title + ' reviewer' });
    if (mode) jumpToReviewerSection(main, mode);
    return;
  }

  if (fragment === 'mock-test') {
    mockTest.open(id, focus);
    return;
  }

  if (fragment === 'flashcards') {
    const deck = flashcardDecks.find(({ module }) => module.id === id);
    if (deck) {
      openReview(deck, mode === 'marked' ? 'marked' : 'all', focus);
    } else {
      if (id) history.replaceState(null, '', '#flashcards');
      renderDecks(focus);
    }
    return;
  }

  if (fragment === 'lesson') {
    const target = lessonById.get(id);
    if (target) {
      if (target.lesson.questions && !completed.has(id) && !reviewedModules().has(target.module.id)) {
        history.replaceState(null, '', '#reviewer/' + target.module.id);
        renderRoute(focus);
        return;
      }
      if (isUnlocked(target.module, target.lesson)) {
        attempt = { module: target.module, lesson: target.lesson, hintOpen: false };
        if (target.lesson.questions && !completed.has(id)) rememberLesson(id);
        if (target.lesson.questions) startQuiz(focus);
        else renderQuestion();
        return;
      }

      history.replaceState(null, '', moduleLink(target.module));
      renderModule(target.module, focus);
      return;
    }
  }

  if (fragment === 'module' && moduleById.has(id)) {
    renderModule(moduleById.get(id), focus);
    return;
  }

  if (id) history.replaceState(null, '', '#home');
  const section = fragment === 'study-plan' ? 'study-plan'
    : ['knowledge-zone', 'learn'].includes(fragment) ? 'knowledge-zone' : 'home';
  renderDashboard(section, focus, scrollToSection);
}

main.addEventListener('change', ({ target }) => {
  if (target.name !== 'answer') return;
  main.querySelector('#check-answer').disabled = false;
  if (attempt?.selections) attempt.selections[attempt.questionIndex] = Number(target.value);
});

main.addEventListener('submit', (event) => {
  if (event.target.id !== 'answer-form' || !attempt) return;
  event.preventDefault();
  const answer = new FormData(event.target).get('answer');
  if (answer === null) return;
  const selected = Number(answer);
  if (attempt.lesson.questions) {
    const item = attempt.lesson.questions[attempt.questionIndex];
    if (!Object.hasOwn(item.choices, selected) || attempt.answers[attempt.questionIndex] !== null) return;
    attempt.answers[attempt.questionIndex] = selected;
    renderScreen(quizFeedbackMarkup(attempt), { module: attempt.module });
    return;
  }

  const choice = attempt.lesson.choices[selected];
  if (!choice) return;

  if (choice.correct) {
    recordCompletion(attempt.lesson.id);
    renderResult();
  } else {
    renderIncorrect(choice);
  }
});

main.addEventListener('click', ({ target, detail }) => {
  const quiz = target.closest('.quiz-question, .quiz-feedback');
  if (quiz && attempt?.flags) {
    const jump = target.closest('[data-question-jump]');
    if (jump) {
      showQuizQuestion(Number(jump.dataset.questionJump));
      return;
    }
    if (target.closest('[data-question-flag]')) {
      const { answers, flags, questionIndex } = attempt;
      flags[questionIndex] = !flags[questionIndex];
      updateQuestionNavigator(quiz, answers, flags, questionIndex);
      return;
    }
  }
  const reviewButton = target.closest('[data-review]');
  if (reviewButton && review) {
    handleReview(reviewButton.dataset.review, detail > 0);
    return;
  }
  const button = target.closest('button[data-action]');
  if (!button || !attempt) return;

  if (button.dataset.action === 'quiz-next') {
    advanceQuiz();
  } else if (button.dataset.action === 'quiz-restart') {
    startQuiz();
  } else if (button.dataset.action === 'hint') {
    attempt.hintOpen = !attempt.hintOpen;
    button.setAttribute('aria-expanded', String(attempt.hintOpen));
    button.textContent = (attempt.hintOpen ? 'Hide' : 'Show') + ' Bito’s hint';
    main.querySelector('#hint-content').hidden = !attempt.hintOpen;
  } else if (button.dataset.action === 'retry') {
    renderQuestion();
  }
});

skipLink.addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});

function refreshProgress() {
  if (!completed) return;
  completed = readProgress();
  const section = window.location.hash.split('/')[0];
  if (section === '#reviewer' || (section === '#mock-test' && mockTest.isWorking())) return;
  if (!attempt && (!review || review.setup)) renderRoute(false);
}

window.addEventListener('hashchange', () => renderRoute());
window.addEventListener('storage', ({ key }) => {
  if (isCurrentProgressStorageKey(key)) refreshProgress();
});

document.querySelector('#app-version').textContent = 'v' + __BITO_VERSION__;
connectStudyPlanner(() => renderRoute(false));
connectStudyCalendar();
const mockTest = connectMockTest(main, (markup, { focus, setup }) => {
  renderScreen(markup, { focus, title: 'Mock test', module: setup ? undefined : { title: 'TOPCIT mock test' } });
  selectDashboardLink('mock-test');
});
const stopReviewerLab = connectReviewer(main, (id) => {
  if (!moduleById.has(id)) return;
  completeReviewer(id);
  window.location.hash = '#module/' + id;
});
signInScreen.querySelector('.sign-in-art').innerHTML = illustration('welcome');
connectAccount((signedIn, accountChanged) => {
  main.hidden = skipLink.hidden = !signedIn;
  signInScreen.hidden = signedIn;
  if (signedIn) {
    completed = readProgress();
    renderRoute(true, true);
    return;
  }
  completed = attempt = review = undefined;
  stopReviewerLab();
  disconnectActivityProgress?.();
  document.querySelector('#planner').close();
  document.querySelector('#account-dialog').close();
  main.replaceChildren();
  rail.hidden = siteHeader.hidden = true;
  document.body.classList.remove('on-dashboard');
  document.title = 'Sign in · Bito';
  if (accountChanged) {
    history.replaceState(null, '', location.pathname);
    signInScreen.querySelector('h1').focus();
  }
}, refreshProgress);
