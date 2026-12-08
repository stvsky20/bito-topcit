import { activityProgress } from '../activity-progress.js';
import { cartridge } from '../artwork.js';
import { escapeHtml } from '../join-example.js';
import { renderFigure } from '../practice/figures.js';
import { reviewerArt, reviewerDiagram } from './art.js';
import { boards, labs } from './checkpoints.js';
import { reviewers } from './content.js';

function labMarkup(id) {
  const lab = labs[id];
  const name = { java: 'Java', python: 'Python', sql: 'SQLite' }[lab.language];
  return `<section class="reviewer-check reviewer-lab" data-lab="${id}">
    <div class="reviewer-title">${reviewerArt('terminal')}<h3>${lab.title}</h3></div>
    <p>${reviewInline(lab.task)}</p>
    <label class="reviewer-editor-label" for="code-${id}">${name} editor</label>
    <textarea id="code-${id}" spellcheck="false" autocomplete="off" autocapitalize="off"
      maxlength="8000" rows="${Math.min(13, lab.code.split('\n').length + 1)}">${escapeHtml(lab.code)}</textarea>
    <p class="reviewer-note">${lab.note}</p>
    <div class="mode-actions">
      <button type="button" class="button primary" data-run-lab>Run code</button>
      <button type="button" class="button secondary" data-stop-lab hidden>Stop</button>
      <button type="button" class="button secondary" data-reset-lab>Reset</button>
    </div>
    <p class="reviewer-feedback" data-lab-status role="status" hidden></p>
    <div class="reviewer-output" data-lab-output aria-label="Program output" hidden></div>
  </section>`;
}

function umlMarkup(id) {
  const board = boards[id];
  return `<section class="reviewer-check reviewer-uml" data-uml="${id}">
    <div class="reviewer-title">${reviewerArt('diagram')}<h3>${board.title}</h3></div>
    <p>${board.prompt}</p>
    <p class="reviewer-note">Drag a class into a slot, or select it and then choose a slot.</p>
    <div class="uml-bank" role="group" aria-label="Class cards">
      ${board.tiles.map((tile) => `<button type="button" class="uml-tile" data-uml-tile="${tile.id}"
        aria-pressed="false" draggable="true"><strong>${tile.label}</strong><span>${tile.note}</span></button>`).join('')}
    </div>
    <div class="uml-board" data-layout="${id}">
      ${board.slots.map((slot, index) => `
        ${id === 'software' && index === 1 ? '<span class="uml-branch" aria-hidden="true"><svg width="14" height="16" viewBox="0 0 14 16"><path d="m7 1 6 8H1Z"/><path d="M7 9v7"/></svg></span>' : ''}
        <button type="button" class="uml-slot" data-uml-slot="${slot.id}" data-filled="false">
          <span>${slot.label}</span><strong>Place a class</strong>
        </button>`).join('')}
    </div>
    <div class="mode-actions">
      <button type="button" class="button primary" data-check-uml>Check diagram</button>
      <button type="button" class="button secondary" data-reset-uml>Reset</button>
    </div>
    <p class="reviewer-feedback" data-uml-status role="status" hidden></p>
  </section>`;
}

function questionMarkup(item, index) {
  return `<form class="reviewer-check" data-review-check="${index}">
    <fieldset>
      <legend>${reviewInline(item.prompt)}</legend>
      ${item.choices.map((choice, option) => `<label class="answer">
        <input type="radio" name="review-${index}" value="${option}" required>
        <span>${escapeHtml(choice)}</span>
      </label>`).join('')}
    </fieldset>
    <button type="submit" class="button secondary">Check answer</button>
    <p class="reviewer-feedback" data-review-status role="status" hidden></p>
  </form>`;
}

function reviewInline(text) {
  return escapeHtml(text).replace(/`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g, (_, code, strong, emphasis) => {
    if (code) return `<code>${code}</code>`;
    if (strong) return `<strong>${strong}</strong>`;
    return `<em>${emphasis}</em>`;
  });
}

function reviewBlock(block) {
  if (typeof block === 'string') return `<p>${reviewInline(block)}</p>`;
  const tag = block.list === 'steps' ? 'ol' : 'ul';
  return `<${tag} class="reviewer-prose-list">${block.items.map((item) => `<li>${reviewInline(item)}</li>`).join('')}</${tag}>`;
}

export function reviewerMarkup(module, finished) {
  const review = reviewers[module.id];
  const outline = review.sections.map(({ art, title }, index) => {
    const id = 'section-' + (index + 1);
    return `<li><a href="#reviewer/${module.id}/${id}" data-reviewer-section="${id}">
      ${reviewerArt(art)}
      <span>${escapeHtml(title)}</span>
      <svg class="reviewer-chevron" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
    </a></li>`;
  }).join('');
  const sections = review.sections.map((section, index) => {
    const id = 'section-' + (index + 1);
    const checkpoints = review.checkpoints.map((item, step) => {
      if (item.after !== index) return '';
      return item.lab ? labMarkup(item.lab) : item.uml ? umlMarkup(item.uml) : questionMarkup(item, step);
    }).join('');
    return `<section class="reviewer-reading" aria-labelledby="${id}">
      <div class="reviewer-title">${reviewerArt(section.art)}<h2 id="${id}" tabindex="-1">${escapeHtml(section.title)}</h2></div>
      <div class="reviewer-prose">${section.paragraphs.map(reviewBlock).join('')}</div>
      ${section.figure ? renderFigure(section.figure) : ''}
      ${section.diagram ? reviewerDiagram(section.diagram) : ''}
      ${checkpoints ? `<div class="reviewer-practice">${checkpoints}</div>` : ''}
    </section>`;
  }).join('');

  return `<article class="reviewer-page" data-reviewer="${module.id}" aria-labelledby="screen-heading">
    <a class="back-link" href="#module/${module.id}"><span aria-hidden="true">←</span> Module overview</a>
    <div class="reviewer-dock">
      ${activityProgress({ label: 'Reviewer reading progress', value: 0, total: 100, status: '0% read', context: 'Reading progress' })}
      <button class="button secondary reviewer-top" type="button" aria-label="Back to top" data-reviewer-top hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
        <span>Back to top</span>
      </button>
    </div>
    <header class="reviewer-hero">
      <div>
        <p class="eyebrow">Module ${module.number} reviewer</p>
        <h1 id="screen-heading" tabindex="-1">${module.title}</h1>
        <p>${review.intro}</p>
        <p class="reviewer-time">5–10 minutes with checkpoints</p>
      </div>
      ${cartridge(module, 'available')}
    </header>
    <div class="reviewer-content">
      <nav class="reviewer-outline" aria-labelledby="reviewer-sections">
        <h2 id="reviewer-sections">Sections</h2>
        <ol role="list">${outline}</ol>
      </nav>
      ${sections}
      <div class="screen-action">
        <button type="button" class="button primary" data-finish-review="${module.id}">${finished ? 'Back to quizzes' : 'Finish review and see quizzes'}</button>
      </div>
    </div>
  </article>`;
}
