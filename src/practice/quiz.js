import { activityProgress } from '../activity-progress.js';
import { cartridge, illustration, navigationArrow } from '../artwork.js';
import { escapeHtml } from '../join-example.js';
import { promptMaterial, solutionMaterial } from './material.js';
import { questionNavigator } from './question-nav.js';
import { labMarkup, umlMarkup } from '../reviewer/view.js';
import { answerDisplay, correctAnswerText, correctResponse, responseComplete, responseText } from './assessment-answer.js';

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

export function responseMarkup(item, { name = 'answer', selected = null, mock = false } = {}) {
  if (item.choices) {
    const instruction = item.type === 'true-false' ? 'Choose true or false.' : 'Select one answer.';
    return `<fieldset>
      <legend class="quiz-instructions">${instruction}${mock ? ' You can skip and return later.' : ''}</legend>
      ${answerOptions(item, { name, selected, required: !mock })}
    </fieldset>`;
  }
  const hint = `<details class="dev-answer-tag assessment-dev-answer"><summary>Correct answer</summary>
    ${answerDisplay(item, correctAnswerText(item))}
  </details>`;
  if (item.type === 'code') return labMarkup(item.id, { lab: item.lab, source: selected?.source, assessment: true }) + hint;
  if (item.type === 'diagram') return umlMarkup(item.id, { board: item.board, placed: selected ?? [], assessment: true }) + hint;
  const title = item.type === 'blanks' ? 'Fill in the blanks' : 'Identification';
  return `<fieldset class="assessment-fields">
    <legend class="quiz-instructions">${title}${mock ? ' · You can skip and return later' : ''}</legend>
    ${item.fields.map(({ label }, index) => `<label>
      <span>${escapeHtml(label)}</span>
      <input type="text" data-assessment-blank name="${name}-${index}" maxlength="160" autocomplete="off"
        autocapitalize="off" spellcheck="false" value="${escapeHtml(selected?.[index] ?? '')}">
    </label>`).join('')}
  </fieldset>${hint}`;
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
            ${responseMarkup(item, { selected })}
            <p class="reviewer-feedback" data-assessment-status role="status" hidden></p>
          </form>
        </div>
        <div class="screen-action">
          <button class="button primary" type="submit" form="answer-form" id="check-answer"${responseComplete(item, selected) ? '' : ' disabled'}>Check answer</button>
        </div>
      </div>
    </section>`;
}

export function quizFeedbackMarkup(attempt) {
  const { lesson, questionIndex, answers } = attempt;
  const item = lesson.questions[questionIndex];
  const selected = answers[questionIndex];
  const correct = correctResponse(item, selected);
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
          ${correct ? '' : `<div class="quiz-scenario"><strong>Your answer</strong> ${answerDisplay(item, responseText(item, selected))}</div>`}
          <div class="worked-answer feedback-panel" data-outcome="${correct ? 'correct' : 'incorrect'}">
            <h2>${item.type === 'code' ? 'Example solution' : 'Correct answer'}</h2>
            ${answerDisplay(item, correctAnswerText(item))}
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
  const correct = lesson.questions.filter((item, index) => correctResponse(item, answers[index])).length;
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
