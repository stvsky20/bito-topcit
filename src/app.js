import './styles.css';
import './dashboard.css';
import './study-calendar.css';
import './flashcards.css';
import './practice/practice.css';
import './practice/mock-test.css';
import './practice/live-mock.css';
import './reviewer/styles.css';
import './activity-progress.css';
import './account.css';
import { connectAccount } from './account.js';
import { connectAudio, playSound, updateSoundControls } from './audio.js';
import { activityProgress, connectActivityProgress } from './activity-progress.js';
import { cartridge, illustration, navigationArrow } from './artwork.js';
import { dashboardMarkup } from './dashboard.js';
import { connectDashboardNavigation } from './dashboard-navigation.js';
import { connectStudyCalendar, initializeWeekScroll, resetStudyWeek } from './study-calendar.js';
import { completeReviewer, completedReviewers, lastLearningActivity, recordStudyDay, rememberFlashcards, rememberLesson, rememberReviewer } from './study-plan.js';
import { learningProgress, percentComplete, remainingLabel } from './learning-progress.js';
import { lockIcon, modulePathMarkup } from './learning-map.js';
import { renderJoinExample } from './join-example.js';
import { modules } from './lessons.js';
import { answerOptions, quizFeedbackMarkup, quizQuestionMarkup, quizResultMarkup } from './practice/quiz.js';
import { assessmentQuestions } from './practice/assessment-content.js';
import { correctResponse, gradedCode, readResponse, responseComplete } from './practice/assessment-answer.js';
import { showCurrentQuestionTile, updateQuestionNavigator } from './practice/question-nav.js';
import { connectMockTest } from './practice/mock-test.js';
import { connectLiveMock } from './practice/live-mock.js';
import { connectReviewer, jumpToReviewerSection } from './reviewer/interactions.js';
import { reviewerMarkup } from './reviewer/view.js';
import { topicReviewer } from './reviewer/topics.js';
import { createLabRun } from './reviewer/runtime.js';
import { flashcardDecks, flashcardLink, flashcardLock, markedFlashcards, reviewChoiceMarkup, reviewMarkup, reviewResultMarkup, storeFlashcardRating, topicFlashcardDecks, tossFlashcard } from './flashcards.js';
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
let quizRun;
let review;
let disconnectActivityProgress;
let dashboardNavigation;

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

function courseProgress() {
  return learningProgress(completed, completedReviewers(), lastLearningActivity());
}

function moduleEntry(course, module) {
  return course.entries.find((entry) => entry.module === module);
}

function topicSteps(entry, lesson) {
  return entry.topics.find((topic) => topic.lesson === lesson).steps;
}

function reviewerTarget(id) {
  const target = lessonById.get(id);
  return target?.lesson.questions ? target : { module: moduleById.get(id) };
}

function renderScreen(markup, { focus = true, module, title } = {}) {
  stopReviewerLab();
  quizRun?.cancel();
  quizRun = undefined;
  disconnectActivityProgress?.();
  dashboardNavigation?.disconnect();
  dashboardNavigation = undefined;
  main.innerHTML = markup;
  updateSoundControls(main);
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

function selectDashboardLink(section, current = 'page') {
  for (const link of dashboardLinks) {
    if (link.dataset.dashboardLink === section) {
      link.setAttribute('aria-current', current);
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function renderDashboard(section, focus, scrollToSection) {
  if (!dashboardNavigation || !focus) {
    const progress = courseProgress();
    renderScreen(dashboardMarkup(progress), { focus: false });
    initializeWeekScroll(main);
    dashboardNavigation = connectDashboardNavigation(main.querySelector('.dashboard'), rail,
      (active) => selectDashboardLink(active, 'location'));
  }
  if (scrollToSection) {
    const heading = document.getElementById(section === 'home' ? 'screen-heading' : section);
    if (focus) heading.focus({ preventScroll: true });
    if (section === 'home') window.scrollTo(0, 0);
    else heading.scrollIntoView({ block: 'start' });
    dashboardNavigation.update();
  }
}

function openReview(deck, mode, { focus = true, notice, resume = false } = {}) {
  const draft = loadReviewDraft(deck, mode);
  const cards = mode === 'marked' ? markedFlashcards(deck) : deck.cards;

  if (cards.length === 0 && !draft) {
    history.replaceState(null, '', flashcardLink(deck));
    openReview(deck, 'all', { focus, notice });
    return;
  }

  if (resume && draft) {
    review = draft;
    if (deck.lesson) rememberFlashcards(deck.lesson.id);
  } else {
    review = { deck, mode, cards: cards.length ? cards : draft.cards, draft, setup: true, notice };
  }
  renderReview(focus);
}

function renderReview(focus = true) {
  const { deck } = review;
  const showResult = !review.setup && review.index === review.cards.length;
  const quizReady = showResult && deck.lesson
    && topicSteps(moduleEntry(courseProgress(), deck.module), deck.lesson)[2].unlocked;
  const markup = review.setup ? reviewChoiceMarkup(review)
    : showResult ? reviewResultMarkup(review, quizReady) : reviewMarkup(review);
  renderScreen(markup, { focus, title: 'Flashcards · ' + (deck.lesson?.title ?? deck.module.title) });
  selectDashboardLink('flashcards');
}

function saveCurrentReview() {
  if (saveReviewDraft(review)) return true;
  openReview(review.deck, review.mode, { notice: 'This review changed in another tab. Choose how to continue.' });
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
    if (review.deck.lesson) rememberFlashcards(review.deck.lesson.id);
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
  const move = (index, afterSave) => {
    const animate = pointer && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const outgoing = animate ? main.querySelector('.flashcard-stack > .flashcard:not(.flashcard-outgoing)') : null;
    review.index = index;
    review.revealed = review.rated.has(review.cards[index]?.id);
    if (!saveCurrentReview()) return;
    afterSave?.();
    renderReview();
    main.querySelector('#flash-prompt')?.focus({ preventScroll: true });
    tossFlashcard(main.querySelector('.flashcard-stack'), outgoing, action === 'previous');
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
  move(complete ? review.cards.length : nextIndex(), () => {
    storeFlashcardRating(review.deck, card, action);
    if (complete) recordStudyDay();
  });
}

function renderModule(progress, focus) {
  const { module } = progress;
  renderScreen(`
    <section class="path" aria-labelledby="screen-heading">
      <a class="back-link" href="#knowledge-zone">${navigationArrow('left')} All modules</a>
      ${renderHero('Module ' + module.number, module.title, module.intro)}
      <div class="module-detail-progress">
        <progress class="meter" aria-label="${module.title} progress" max="${progress.total}" value="${progress.done}"></progress>
        <p><strong>${percentComplete(progress.done, progress.total)}% complete</strong> · ${remainingLabel(progress)}</p>
      </div>
      ${modulePathMarkup(progress)}
    </section>`, { focus, module });
}

function renderCourseLock(title, reason, course, focus) {
  renderScreen(`<section class="course-lock dash-panel" aria-labelledby="screen-heading">
    <p class="eyebrow">${lockIcon} Locked</p>
    <h1 id="screen-heading" tabindex="-1">${title}</h1>
    <p>${reason}</p>
    <div class="mode-actions">
      <a class="button primary" href="${course.current?.next.href ?? '#knowledge-zone'}">Continue course</a>
      <a class="button secondary" href="#knowledge-zone">Course map</a>
    </div>
  </section>`, { focus, title });
  selectDashboardLink('knowledge-zone', 'location');
}

function lessonContext() {
  const { module, lesson } = attempt;
  return `<p class="eyebrow">${module.title} <span aria-hidden="true">/</span> ${lesson.title}</p>`;
}

function renderQuestion() {
  const { module, lesson, hintOpen } = attempt;
  const options = answerOptions({
    choices: lesson.choices.map(({ label }) => label),
    correct: lesson.choices.findIndex(({ correct }) => correct),
  });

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
    renderScreen(quizResultMarkup(attempt, courseProgress().current?.next), { module: attempt.module });
    return;
  }
  showQuizQuestion(unanswered);
}

function renderRoute(focus = true, scrollToSection = focus) {
  if (!completed) return;
  const [fragment, id, detail, mode, tail] = window.location.hash.slice(1).split('/');
  mockTest.leave();
  liveMock.leave();
  attempt = undefined;
  review = undefined;

  if (fragment === 'reviewer') {
    const { module, lesson } = reviewerTarget(id);
    if (module) {
      const course = courseProgress();
      const entry = moduleEntry(course, module);
      if (!entry.unlocked) return renderCourseLock(module.title, entry.lockedDetail, course, focus);
      if (!lesson) {
        history.replaceState(null, '', moduleLink(module));
        return renderModule(entry, focus);
      }
      const [reviewer, cards] = topicSteps(entry, lesson);
      const title = lesson.title + ' reviewer';
      if (!reviewer.unlocked) return renderCourseLock(title, reviewer.lockedDetail, course, focus);
      const finished = reviewer.done;
      if (!finished) rememberReviewer(id);
      const finishLabel = cards.done ? 'Finish review and take quiz' : 'Finish review and study flashcards';
      renderScreen(reviewerMarkup(module, finished, lesson, finishLabel), { focus, module, title });
      if (detail) jumpToReviewerSection(main, detail);
      return;
    }
  }

  if (fragment === 'mock-test') {
    mockTest.open(id, focus);
    return;
  }

  if (fragment === 'live-mock') {
    liveMock.open(id, focus);
    return;
  }

  if (fragment === 'flashcards' && id) {
    const topicDeck = topicFlashcardDecks.get(detail);
    const deck = topicDeck?.module.id === id ? topicDeck : flashcardDecks.find(({ module }) => module.id === id);
    if (deck) {
      const course = courseProgress();
      const lockedDetail = flashcardLock(moduleEntry(course, deck.module), deck);
      if (lockedDetail) return renderCourseLock((deck.lesson?.title ?? deck.module.title) + ' flashcards', lockedDetail, course, focus);
      const [choice, end] = deck.lesson ? [mode, tail] : [detail, mode];
      openReview(deck, choice === 'marked' ? 'marked' : 'all', { focus, resume: choice === 'resume' || end === 'resume' });
    } else {
      history.replaceState(null, '', '#flashcards');
      renderDashboard('flashcards', focus, scrollToSection);
    }
    return;
  }

  if (fragment === 'lesson') {
    const target = lessonById.get(id);
    if (target) {
      const course = courseProgress();
      const entry = moduleEntry(course, target.module);
      if (target.lesson.questions) {
        const quiz = topicSteps(entry, target.lesson)[2];
        if (!quiz.unlocked) return renderCourseLock(target.lesson.title + ' quiz', quiz.lockedDetail, course, focus);
      } else if (!entry.unlocked || entry.done < entry.total) {
        return renderCourseLock(target.lesson.title, entry.unlocked ? 'Finish this module to unlock this extra exercise.' : entry.lockedDetail, course, focus);
      }
      if (isUnlocked(target.module, target.lesson)) {
        const lesson = target.lesson.questions ? { ...target.lesson, questions: assessmentQuestions(target.lesson) } : target.lesson;
        attempt = { module: target.module, lesson, hintOpen: false };
        if (target.lesson.questions && !completed.has(id)) rememberLesson(id);
        if (target.lesson.questions) startQuiz(focus);
        else renderQuestion();
        return;
      }

      history.replaceState(null, '', moduleLink(target.module));
      renderModule(entry, focus);
      return;
    }
  }

  if (fragment === 'module' && moduleById.has(id)) {
    const course = courseProgress();
    const module = moduleById.get(id);
    const entry = moduleEntry(course, module);
    if (!entry.unlocked) return renderCourseLock(module.title, entry.lockedDetail, course, focus);
    renderModule(entry, focus);
    return;
  }

  if (id) history.replaceState(null, '', '#home');
  const section = ['study-plan', 'flashcards'].includes(fragment) ? fragment
    : ['knowledge-zone', 'learn'].includes(fragment) ? 'knowledge-zone' : 'home';
  renderDashboard(section, focus, scrollToSection);
}

function captureQuizSelection({ target }) {
  const form = target.closest('#answer-form');
  if (!attempt || !form || quizRun) return;
  const button = main.querySelector('#check-answer');
  if (!attempt.selections) {
    if (target.name === 'answer') button.disabled = false;
    return;
  }
  const item = attempt.lesson.questions[attempt.questionIndex];
  const selected = readResponse(form, item, 'answer');
  attempt.selections[attempt.questionIndex] = selected;
  button.disabled = !responseComplete(item, selected);
}

for (const type of ['input', 'change', 'assessment:change']) main.addEventListener(type, captureQuizSelection);

async function submitQuizResponse(form) {
  const { lesson, questionIndex, answers, module } = attempt;
  const item = lesson.questions[questionIndex];
  let selected = readResponse(form, item, 'answer');
  if (!responseComplete(item, selected) || answers[questionIndex] !== null || quizRun) return;
  if (item.type === 'code') {
    const button = main.querySelector('#check-answer');
    const editor = form.querySelector('textarea');
    const status = form.querySelector('[data-assessment-status]');
    status.hidden = false;
    status.textContent = 'Checking your code…';
    button.disabled = true;
    editor.readOnly = true;
    let run;
    try {
      run = createLabRun(item.lab, selected.source);
      quizRun = run;
      const result = await run.result;
      if (quizRun !== run) return;
      selected = gradedCode(item, selected, result);
    } catch (error) {
      if (error.name !== 'AbortError') {
        status.textContent = 'The code engine could not load. Try again.';
        button.disabled = false;
        editor.readOnly = false;
      }
      return;
    } finally {
      if (quizRun === run) quizRun = undefined;
    }
  }
  answers[questionIndex] = selected;
  playSound(correctResponse(item, selected) ? 'confirm' : 'failure');
  renderScreen(quizFeedbackMarkup(attempt), { module });
}

main.addEventListener('submit', (event) => {
  if (event.target.id !== 'answer-form' || !attempt) return;
  event.preventDefault();
  if (attempt.lesson.questions) {
    void submitQuizResponse(event.target);
    return;
  }
  const answer = new FormData(event.target).get('answer');
  if (answer === null) return;
  const selected = Number(answer);
  const choice = attempt.lesson.choices[selected];
  if (!choice) return;
  playSound(choice.correct ? 'confirm' : 'failure');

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
  if (section === '#reviewer' || section === '#live-mock' || (section === '#mock-test' && mockTest.isWorking())) return;
  if (!attempt && (!review || review.setup)) renderRoute(false);
}

window.addEventListener('hashchange', () => renderRoute());
window.addEventListener('storage', ({ key }) => {
  if (isCurrentProgressStorageKey(key)) refreshProgress();
});

document.querySelector('#app-version').textContent = 'v' + __BITO_VERSION__;
connectAudio();
connectStudyCalendar(courseProgress, () => renderRoute(false));
const mockTest = connectMockTest(main, (markup, { focus, setup, title }) => {
  renderScreen(markup, { focus, title, module: setup ? undefined : { title } });
  selectDashboardLink('mock-test');
}, courseProgress);
const liveMock = connectLiveMock(main, (markup, {focus, fullscreen}) => {
  const title = 'Live mock test';
  renderScreen(markup, {focus, title, module: fullscreen ? {title} : undefined});
  selectDashboardLink('mock-test');
});
const stopReviewerLab = connectReviewer(main, (id) => {
  const { module, lesson } = reviewerTarget(id);
  if (!lesson) return;
  const [reviewer, cards, quiz] = topicSteps(moduleEntry(courseProgress(), module), lesson);
  if (!reviewer.unlocked) return;
  playSound(reviewer.done ? 'tap' : 'confirm');
  if (!reviewer.done) completeReviewer(id);
  window.location.hash = reviewer.done ? moduleLink(module) : (cards.done ? quiz.href : cards.href);
}, (id) => {
  const { module, lesson } = reviewerTarget(id);
  return topicReviewer(module, lesson);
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
  quizRun?.cancel();
  quizRun = undefined;
  mockTest.leave(false);
  liveMock.leave(true);
  stopReviewerLab();
  disconnectActivityProgress?.();
  dashboardNavigation?.disconnect();
  dashboardNavigation = undefined;
  document.querySelector('#planner').close();
  resetStudyWeek();
  document.querySelector('#account-dialog').close();
  main.replaceChildren();
  rail.hidden = siteHeader.hidden = true;
  document.body.classList.remove('on-dashboard');
  document.title = 'Sign in · Bito';
  if (accountChanged) {
    history.replaceState(null, '', location.pathname);
    signInScreen.querySelector('h1').focus();
  }
}, refreshProgress, () => {
  if (!completed) return;
  completed = readProgress();
  document.querySelector('#planner').close();
  resetStudyWeek();
  history.replaceState(null, '', '#home');
  renderRoute();
});
