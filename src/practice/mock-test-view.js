import { mockTestIcon } from '../artwork.js';
import { escapeHtml } from '../join-example.js';
import { dateFor } from '../study-plan.js';
import { answerOptions, questionContent } from './quiz.js';
import { solutionMaterial } from './material.js';

const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' });
const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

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

export function setupView({ total, moduleCount, attempt, scheduled, notice }) {
  const active = attempt && !attempt.submitted;
  const started = active ? button('continue', 'Continue mock test', 'primary') + button('restart', 'Start a new test')
    : button('start', 'Start mock test', 'primary') + (attempt ? button('results', 'View last result') : '');
  const when = scheduled ? `<p class="mock-booking">Scheduled for ${dateLabel.format(dateFor(scheduled.date))}, ${timeLabel.format(new Date(scheduled.date + 'T' + scheduled.time))}</p>` : '';

  return `<section class="mock-page" aria-labelledby="screen-heading">
    <div class="mock-intro dash-panel">
      ${testHeading('TOPCIT mock test', '<p>Test your knowledge across the entire reviewer in one sitting.</p>')}
      <ul class="mock-facts" role="list">
        <li><strong>${total}</strong> questions</li>
        <li><strong>${moduleCount}</strong> modules</li>
        <li>Untimed</li>
      </ul>
      <p>Skip questions and come back to them before submitting. Your score and explanations appear after you submit.</p>
      ${when}
      ${active ? `<p class="mock-booking">Saved attempt · ${attempt.answers.filter((answer) => answer !== null).length} of ${total} answered</p>` : ''}
      ${notice ? `<p class="review-notice" role="status">${notice}</p>` : ''}
      ${actions(started + '<button class="button secondary" type="button" id="mock-plan-button" data-open-planner="mock-test">Schedule a mock test</button>')}
    </div>
  </section>`;
}

export function restartView() {
  return `<section class="mock-page" aria-labelledby="screen-heading">
    ${testHeading('Start a new mock test?', '<p>Starting over clears the answers from your current attempt.</p>')}
    ${actions(button('start', 'Start over', 'primary') + button('continue', 'Continue saved test'))}
  </section>`;
}

export function questionView(item, index, answers) {
  const total = answers.length;
  const count = answers.filter((answer) => answer !== null).length;
  const last = index + 1 === total;
  return `<section class="lesson-screen mock-page mock-question" aria-labelledby="screen-heading">
    <div class="mock-test-bar">
      <a class="back-link" href="#home"><span aria-hidden="true">←</span> Save and exit</a>
      ${button('checklist', 'Review &amp; submit')}
    </div>
    <div class="lesson-position">
      <p class="eyebrow">Mock test</p>
      <p>Question ${index + 1} of ${total}</p>
    </div>
    <div class="mock-progress">
      <progress id="mock-progress" class="question-progress" aria-label="Answered questions" value="${count}" max="${total}"></progress>
      <p id="mock-answered">${count} of ${total} answered</p>
    </div>
    <div class="question-body">
      ${questionContent(item)}
      <form id="mock-answer-form">
        <fieldset>
          <legend class="quiz-instructions">Select one answer, or skip and return later.</legend>
          ${answerOptions(item, { name: 'mock-answer', selected: answers[index], required: false })}
        </fieldset>
      </form>
    </div>
    ${actions(`
      ${index ? button('previous', 'Previous') : ''}
      <button class="button primary" type="submit" form="mock-answer-form">${last ? 'Review answers' : 'Next question'}</button>`)}
  </section>`;
}

export function checklistView(answers) {
  const total = answers.length;
  const answered = answers.filter((answer) => answer !== null).length;
  const unanswered = total - answered;
  const questions = answers.map((answer, index) => `<li>
    <button class="button secondary mock-question-number" type="button" data-mock-question="${index}"
      data-answered="${answer !== null}" aria-label="Question ${index + 1}, ${answer === null ? 'unanswered' : 'answered'}">${index + 1}</button>
  </li>`).join('');
  return `<section class="mock-page" aria-labelledby="screen-heading">
    ${testHeading('Review and submit', `<p>${answered} of ${total} answered. Select a question to revisit it.</p>`)}
    ${unanswered ? `<p class="review-notice">${unanswered === 1 ? '1 unanswered question counts' : unanswered + ' unanswered questions count'} as incorrect.</p>` : ''}
    <ul class="mock-question-grid" role="list" aria-label="Questions">${questions}</ul>
    ${actions(button('submit', 'Submit mock test', 'primary') + button('continue', 'Back to test'))}
  </section>`;
}

export function resultsView(rows, answers) {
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
    ${actions(button('review', 'Review answers', 'primary') + '<a class="button secondary" href="#home">Back to dashboard</a>')}
  </section>`;
}

export function answerReviewView({ item, module }, index, answers) {
  const selected = answers[index];
  const correct = selected === item.correct;
  const label = selected === null ? 'Unanswered' : correct ? 'Correct' : 'Incorrect';
  return `<section class="lesson-screen mock-page mock-answer-review" aria-labelledby="screen-heading">
    <div class="mock-test-bar">
      ${button('results', 'Back to results')}
      <p>Question ${index + 1} of ${answers.length}</p>
    </div>
    <p class="eyebrow">${module.title} · ${label}</p>
    <div class="question-body">${questionContent(item)}</div>
    <div class="worked-answer feedback-panel" data-outcome="${correct ? 'correct' : 'incorrect'}">
      <p>Your answer: ${selected === null ? 'Unanswered' : escapeHtml(item.choices[selected])}</p>
      <h2>Correct answer: ${escapeHtml(item.choices[item.correct])}</h2>
      <p>${escapeHtml(item.answer)}</p>
      ${solutionMaterial(item)}
    </div>
    ${actions(`
      ${index ? button('review-previous', 'Previous answer') : ''}
      ${index + 1 < answers.length ? button('review-next', 'Next answer', 'primary') : button('results', 'Back to results', 'primary')}`)}
  </section>`;
}
