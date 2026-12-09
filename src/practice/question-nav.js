const flag = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 21V4m0 1c5-5 9 4 15-1v10c-6 5-10-4-15 1"/></svg>';
const check = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="m6 12 4 4 8-9"/></svg>';

function tileLabel(index, answered, flagged) {
  return `Question ${index + 1}, ${answered ? 'answered' : 'unanswered'}${flagged ? ', flagged' : ''}`;
}

export function questionGrid(answers, flags, current) {
  return `<div class="question-map">
    <div class="question-map-scroll">
    <ul class="question-map-grid" aria-label="Question numbers" role="list">
      ${answers.map((answer, index) => `<li>
        <button type="button" class="question-tile" data-question-jump="${index}" data-answered="${answer !== null}"
          data-flagged="${Boolean(flags[index])}" aria-label="${tileLabel(index, answer !== null, flags[index])}"${index === current ? ' aria-current="step"' : ''}>
          <span>${index + 1}</span><span class="question-check">${check}</span><span class="question-flag">${flag}</span>
        </button>
      </li>`).join('')}
    </ul>
    </div>
    <ul class="question-map-legend" role="list">
      <li><span class="legend-unanswered" aria-hidden="true"></span>Unanswered</li>
      <li><span class="legend-answered" aria-hidden="true">${check}</span>Answered</li>
      <li><span class="legend-flagged" aria-hidden="true">${flag}</span>Flagged</li>
      <li><span class="legend-current" aria-hidden="true"></span>Current</li>
    </ul>
  </div>`;
}

export function questionNavigator(answers, flags, current) {
  return `<div class="question-tools">
    <div class="question-tools-heading">
      <strong>Question map</strong>
      <button type="button" class="button secondary question-flag-button" data-question-flag aria-pressed="${Boolean(flags[current])}">
        ${flag} Flag question
      </button>
    </div>
    ${questionGrid(answers, flags, current)}
  </div>`;
}

export function showCurrentQuestionTile(root) {
  const scroller = root.querySelector('.question-dock .question-map-scroll');
  const current = scroller?.querySelector('[aria-current="step"]');
  if (!current) return;
  const offset = current.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom;
  if (offset > 0) scroller.scrollTop += offset + 4;
}

export function updateQuestionNavigator(root, answers, flags, current) {
  const tile = root.querySelector('[aria-current="step"][data-question-jump]');
  tile.dataset.answered = String(answers[current] !== null);
  tile.dataset.flagged = String(Boolean(flags[current]));
  tile.setAttribute('aria-label', tileLabel(current, answers[current] !== null, flags[current]));
  root.querySelector('[data-question-flag]').setAttribute('aria-pressed', String(Boolean(flags[current])));
}
