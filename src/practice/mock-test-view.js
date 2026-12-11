import { activityProgress, progressRing } from '../activity-progress.js';
import { mockTestIcon, navigationArrow } from '../artwork.js';
import { escapeHtml } from '../join-example.js';
import { dateFor } from '../study-plan.js';
import { questionContent, responseMarkup } from './quiz.js';
import { answerDisplay, correctAnswerText, correctResponse, responseText } from './assessment-answer.js';
import { solutionMaterial } from './material.js';
import { mockExamLink } from './mock-exams.js';
import { lockIcon } from '../learning-map.js';
import { questionGrid, questionNavigator } from './question-nav.js';
import { liveMockIcon } from './live-mock-view.js';

const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' });
const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

const lastModule = (exam) => exam.modules.at(-1);

function lockRequirement(exam) {
  const { number, title } = lastModule(exam);
  return `<p class="mock-lock-note">${lockIcon}<span>Locked · Finish Module ${number} (${title}) to unlock.</span></p>`;
}

function testHeading(title, extra = '') {
  return `<div class="mock-heading">
    <span class="mock-icon">${mockTestIcon}</span>
    <div><h1 id="screen-heading" tabindex="-1">${title}</h1>${extra}</div>
  </div>`;
}

function actions(markup) {
  return `<div class="mode-actions mock-actions">${markup}</div>`;
}

function button(action, label, variant = 'secondary') {
  return `<button type="button" class="button ${variant}" data-mock-action="${action}">${label}</button>`;
}

export function setupView({ exam, attempt, scheduled, notice, course, entry }) {
  const total = exam.bank.size;
  const active = attempt && !attempt.submitted;
  const answered = active ? attempt.answers.filter((answer) => answer !== null).length : 0;
  const started = active ? button('continue', 'Continue mock test', 'primary') + button('restart', 'Start a new test')
    : button('start', 'Start mock test', 'primary') + (attempt ? button('results', 'View last result') : '');
  const when = scheduled ? `<p class="mock-booking">Scheduled for ${dateLabel.format(dateFor(scheduled.date))}, ${timeLabel.format(new Date(scheduled.date + 'T' + scheduled.time))}</p>` : '';

  return `<section class="mock-page mock-landing" aria-labelledby="screen-heading">
    <a class="back-link" href="#mock-test">${navigationArrow('left')} All mock tests</a>
    <div class="mock-intro">
      <div class="mock-intro-copy">
        <p class="eyebrow">Single-player</p>
        <h1 id="screen-heading" tabindex="-1">${exam.title}</h1>
        <p class="mock-facts">${exam.coverage} · ${total} questions · Untimed</p>
        ${entry.unlocked ? '<p>Skip and revisit questions as you go. See your score and explanations after you submit.</p>'
          : lockRequirement(exam)}
        ${when}
        ${active ? `<div class="activity-summary" data-tone="exam">
          ${progressRing(answered, total)}
          <p>Saved attempt · ${answered} of ${total} answered</p>
        </div>` : ''}
        ${notice ? `<p class="review-notice" role="status">${notice}</p>` : ''}
        ${actions(entry.unlocked ? started : `<a class="button primary" href="${course.current?.next?.href ?? '#knowledge-zone'}">Continue course</a>`)}
      </div>
      <div class="mock-hero-art">${mockTestIcon}</div>
    </div>
  </section>`;
}

export function mockHubView(course, attempts) {
  return `<section class="mock-page mock-landing mock-hub" aria-labelledby="screen-heading">
    ${testHeading('Mock tests', '<p>Choose a solo test from your course roadmap or join a live round with friends.</p>')}
    <div class="mock-mode-grid">
      <section class="dash-panel mock-solo" aria-labelledby="mock-solo-heading">
        <div class="mock-solo-heading">
          <div><h2 id="mock-solo-heading">Single-player</h2><p>Untimed · Unlocks as you complete the course</p></div>
          <a class="back-link" href="#knowledge-zone">View roadmap ${navigationArrow()}</a>
        </div>
        <ol class="mock-roadmap-tests" role="list">
          ${course.entries.map(({ exam, unlocked, done }, index) => {
            if (!exam) return '';
            const following = course.entries[index + 1]?.module;
            const placement = following ? `After Module ${lastModule(exam).number}, before Module ${following.number}` : 'End of the course, after Module ' + lastModule(exam).number;
            const saved = attempts.get(exam.id);
            const testStatus = saved && !saved.submitted ? '<p class="mock-course-done">Saved attempt</p>'
              : done ? '<p class="mock-course-done">✓ Completed</p>' : '';
            return `<li class="mock-roadmap-test">
              <div class="mock-roadmap-copy">
                <h3>${exam.title}</h3>
                <p class="mock-facts">${exam.coverage} · ${exam.bank.size} questions</p>
                <p>${placement}</p>
                ${unlocked ? testStatus : lockRequirement(exam)}
              </div>
              ${unlocked ? `<a class="button secondary" href="${mockExamLink(exam)}" aria-label="Open ${exam.title}">Open test</a>` : ''}
            </li>`;
          }).join('')}
        </ol>
      </section>
      <section class="dash-panel mock-multiplayer" aria-labelledby="mock-live-heading">
      ${liveMockIcon}
      <div><h2 id="mock-live-heading">Multiplayer</h2><p class="mock-facts">12 questions · 15 minutes · 2–8 players</p></div>
      <p>Create or join a live room at any point. Course checkpoints are completed in single-player.</p>
      <a class="button primary" href="#live-mock">Play with friends ${navigationArrow()}</a>
      </section>
    </div>
  </section>`;
}

export function restartView() {
  return `<section class="mock-page" aria-labelledby="screen-heading">
    ${testHeading('Start a new mock test?', '<p>Starting over clears the answers from your current attempt.</p>')}
    ${actions(button('start', 'Start over', 'primary') + button('continue', 'Continue saved test'))}
  </section>`;
}

export function questionView(item, index, answers, flags, draft) {
  const total = answers.length;
  const count = answers.filter((answer) => answer !== null).length;
  const last = index + 1 === total;
  return `<section class="lesson-screen mock-page mock-question" aria-labelledby="screen-heading">
    <div class="mock-test-bar">
      <a class="back-link" href="#home">${navigationArrow('left')} Save and exit</a>
      ${button('checklist', 'Review &amp; submit')}
    </div>
    <div class="question-dock">
    ${activityProgress({
      label: 'Mock test progress', value: count, total, status: `${count} / ${total} answered`,
      context: `Question ${index + 1} of ${total}`, tone: 'exam',
    })}
    ${questionNavigator(answers, flags, index)}
    </div>
    <div class="question-body">
      <div class="practice-prompt">${questionContent(item)}</div>
      <form id="mock-answer-form">
        ${responseMarkup(item, { name: 'mock-answer', selected: draft ?? answers[index], mock: true })}
      </form>
    </div>
    ${actions(`
      ${index ? button('previous', 'Previous') : ''}
      <button class="button primary" type="submit" form="mock-answer-form">${last ? 'Review answers' : 'Next question'}</button>`)}
  </section>`;
}

export function checklistView(answers, flags, current) {
  const total = answers.length;
  const answered = answers.filter((answer) => answer !== null).length;
  const unanswered = total - answered;
  return `<section class="mock-page" aria-labelledby="screen-heading">
    ${testHeading('Review and submit', '<p>Select a question to revisit it.</p>')}
    <div class="activity-summary" data-tone="exam">
      ${progressRing(answered, total)}
      <p>${answered} of ${total} answered</p>
    </div>
    ${!answered ? '<p class="review-notice">Answer at least one question to submit.</p>'
      : unanswered ? `<p class="review-notice">${unanswered === 1 ? '1 unanswered question counts' : unanswered + ' unanswered questions count'} as incorrect.</p>` : ''}
    ${questionGrid(answers, flags, current)}
    <p class="reviewer-feedback" data-mock-grading role="status" hidden></p>
    ${actions(`<button type="button" class="button primary" data-mock-action="submit"${answered ? '' : ' disabled'}>Submit mock test</button>` + button('continue', 'Back to test'))}
  </section>`;
}

export function resultsView(rows, answers, next) {
  const total = answers.length;
  const correct = rows.reduce((count, row) => count + row.correct, 0);
  const unanswered = answers.filter((answer) => answer === null).length;
  return `<section class="mock-page" aria-labelledby="screen-heading">
    ${testHeading('Mock test results')}
    <div class="mock-score dash-panel">
      <p><strong>${Math.round(correct * 100 / total)}%</strong> Overall score</p>
      <p>${correct} of ${total} correct${unanswered ? ' · ' + unanswered + ' unanswered' : ''}</p>
    </div>
    <section class="mock-breakdown" aria-labelledby="mock-breakdown">
      <h2 id="mock-breakdown">Score by module</h2>
      <ul role="list">
        ${rows.map(({ module, correct, total }) => `<li>
          <div><span>${module.title}</span><strong>${correct} / ${total}</strong></div>
          <progress class="meter" aria-label="${module.title} score" value="${correct}" max="${total}"></progress>
        </li>`).join('')}
      </ul>
    </section>
    ${actions((next ? `<a class="button primary" href="${next.href}">Continue course</a>` : '')
      + button('review', 'Review answers', next ? 'secondary' : 'primary')
      + '<a class="button secondary" href="#knowledge-zone">Course map</a>')}
  </section>`;
}

export function answerReviewView({ item, module }, index, answers) {
  const selected = answers[index];
  const correct = correctResponse(item, selected);
  const label = selected === null ? 'Unanswered' : correct ? 'Correct' : 'Incorrect';
  return `<section class="lesson-screen mock-page mock-answer-review" aria-labelledby="screen-heading">
    <div class="mock-test-bar">
      ${button('results', 'Back to results')}
    </div>
    ${activityProgress({
      label: 'Answer review position', value: index + 1, total: answers.length, status: `${index + 1} / ${answers.length}`,
      context: 'Review answers', sticky: true, tone: 'exam',
    })}
    <p class="eyebrow">${module.title} · ${label}</p>
    <div class="question-body">${questionContent(item)}</div>
    <div class="worked-answer feedback-panel" data-outcome="${correct ? 'correct' : 'incorrect'}">
      <p><strong>Your answer</strong></p>
      ${answerDisplay(item, responseText(item, selected))}
      <h2>${item.type === 'code' ? 'Example solution' : 'Correct answer'}</h2>
      ${answerDisplay(item, correctAnswerText(item))}
      <p>${escapeHtml(item.answer)}</p>
      ${solutionMaterial(item)}
    </div>
    ${actions(`
      ${index ? button('review-previous', 'Previous answer') : ''}
      ${index + 1 < answers.length ? button('review-next', 'Next answer', 'primary') : button('results', 'Back to results', 'primary')}`)}
  </section>`;
}
