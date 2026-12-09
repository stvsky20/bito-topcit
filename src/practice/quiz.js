import { activityProgress } from '../activity-progress.js';
import { cartridge, illustration, navigationArrow } from '../artwork.js';
import { escapeHtml } from '../join-example.js';
import { promptMaterial, solutionMaterial } from './material.js';
import { questionNavigator } from './question-nav.js';

const networkArt = new URL('../assets/bito-network.webp', import.meta.url).href;

function quizPosition({ lesson, questionIndex, answers, flags }) {
  const value = answers.filter((answer) => answer !== null).length;
  const total = lesson.questions.length;
  return `
    <div class="question-dock">
    ${activityProgress({
      label: 'Quiz progress', value, total, status: `${value} / ${total} answered`,
      context: `Question ${questionIndex + 1} of ${total}`,
    })}
    ${questionNavigator(answers, flags, questionIndex)}
    </div>`;
}

function quizHeading({ module, lesson }, back = '') {
  return `<div class="practice-heading">
    ${back}
    <p class="eyebrow">${module.title} <span aria-hidden="true">/</span> ${lesson.title}</p>
  </div>`;
}

export function questionContent(item) {
  return `
    <h1 id="screen-heading" tabindex="-1">${escapeHtml(item.prompt)}</h1>
    ${item.scenario ? `<p class="quiz-scenario">${escapeHtml(item.scenario)}</p>` : ''}
    ${promptMaterial(item)}`;
}

export function answerOptions(item, { name = 'answer', selected = null, required = true } = {}) {
  return item.choices.map((label, index) => `
    <label class="answer"${index === item.correct ? ' data-dev-answer' : ''}>
      <input type="radio" name="${name}" value="${index}"${index === selected ? ' checked' : ''}${required ? ' required' : ''}>
      <span class="quiz-option-text">${escapeHtml(label)}</span>
      ${index === item.correct ? '<span class="dev-answer-tag">✓ Correct</span>' : ''}
    </label>`).join('');
}

export function quizQuestionMarkup(attempt) {
  const item = attempt.lesson.questions[attempt.questionIndex];
  const selected = attempt.selections[attempt.questionIndex];
  return `
    <section class="lesson-screen quiz-question" aria-labelledby="screen-heading">
      ${quizHeading(attempt, `<a class="back-link" href="#module/${attempt.module.id}">${navigationArrow('left')} Module path</a>`)}
      ${quizPosition(attempt)}
      <div class="question-layout">
        <div class="question-body">
          <div class="practice-prompt">
            ${questionContent(item)}
            ${item.illustration === 'network' ? `<img class="quiz-art" alt="" src="${networkArt}" width="540" height="360">` : ''}
          </div>
          <form id="answer-form">
            <fieldset>
              <legend class="quiz-instructions">Select one answer.</legend>
              ${answerOptions(item, { selected })}
            </fieldset>
          </form>
        </div>
        <div class="screen-action">
          <button class="button primary" type="submit" form="answer-form" id="check-answer"${selected === null ? ' disabled' : ''}>Check answer</button>
        </div>
      </div>
    </section>`;
}

export function quizFeedbackMarkup(attempt) {
  const { lesson, questionIndex, answers } = attempt;
  const item = lesson.questions[questionIndex];
  const selected = answers[questionIndex];
  const correct = selected === item.correct;
  const finished = !answers.includes(null);
  const nextLabel = finished ? 'See results' : questionIndex === lesson.questions.length - 1 ? 'Next unanswered question' : 'Next question';
  return `
    <section class="lesson-screen quiz-feedback" aria-labelledby="screen-heading">
      ${quizHeading(attempt)}
      ${quizPosition(attempt)}
      <div class="feedback-layout">
        <div class="feedback-main" data-outcome="${correct ? 'correct' : 'incorrect'}">
          <p class="outcome-label">${correct ? 'Correct answer' : 'Incorrect answer'}</p>
          <h1 id="screen-heading" tabindex="-1">${correct ? 'You got it!' : 'Here’s the correct answer'}</h1>
          ${correct ? '' : `<p class="quiz-scenario">Your answer was ${escapeHtml(item.choices[selected])}</p>`}
          <div class="worked-answer feedback-panel" data-outcome="${correct ? 'correct' : 'incorrect'}">
            <h2>${escapeHtml(item.choices[item.correct])}</h2>
            <p>${escapeHtml(item.answer)}</p>
            ${solutionMaterial(item)}
          </div>
        </div>
        <div class="screen-action">
          <button class="button primary" type="button" data-action="quiz-next">${nextLabel}</button>
        </div>
      </div>
    </section>`;
}

export function quizResultMarkup({ module, lesson, answers }, next) {
  const correct = lesson.questions.filter((item, index) => answers[index] === item.correct).length;
  const incorrect = lesson.questions.length - correct;
  return `
    <section class="lesson-screen result-screen quiz-result" aria-labelledby="screen-heading">
      <p class="eyebrow">${module.title} <span aria-hidden="true">/</span> ${lesson.title}</p>
      <div class="result-layout">
        <div class="result-heading">
          <h1 id="screen-heading" tabindex="-1">Quiz complete</h1>
          <p>${correct} of ${lesson.questions.length} correct</p>
        </div>
        <dl class="flash-results">
          <div class="feedback-panel" data-outcome="correct"><dt>Correct</dt><dd>${correct}</dd></div>
          <div class="feedback-panel" data-outcome="incorrect"><dt>Incorrect</dt><dd>${incorrect}</dd></div>
        </dl>
        <div class="result-companion">
          <div class="celebration-art">${illustration('celebrate')}</div>
          <div class="completion-card">
            ${cartridge(module, 'completed')}
            <div><strong>${lesson.title}</strong><p>Completed</p></div>
          </div>
        </div>
        <div class="screen-action mode-actions">
          <a class="button primary" href="${next?.href ?? '#module/' + module.id}">${next ? 'Continue course' : 'Back to module path'}</a>
          ${next ? `<a class="button secondary" href="#module/${module.id}">Module path</a>` : ''}
          <a class="button secondary" href="#flashcards/${module.id}/${lesson.id}">Review flashcards</a>
          <button class="button secondary" type="button" data-action="quiz-restart">Try again</button>
        </div>
      </div>
    </section>`;
}
