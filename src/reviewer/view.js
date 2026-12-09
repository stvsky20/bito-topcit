import { activityProgress } from '../activity-progress.js';
import { cartridge, navigationArrow } from '../artwork.js';
import { escapeHtml } from '../join-example.js';
import { renderFigure } from '../practice/figures.js';
import { reviewerArt, reviewerDiagram } from './art.js';
import { boards, labs } from './checkpoints.js';
import { topicReviewer } from './topics.js';

export function labMarkup(id, { lab = labs[id], source = lab.code, assessment = false } = {}) {
  const name = { java: 'Java', python: 'Python', sql: 'SQLite' }[lab.language];
  return `<section class="reviewer-check reviewer-lab" data-lab="${id}"${assessment ? ' data-assessment-exercise' : ''}>
    <div class="reviewer-title">${reviewerArt('terminal')}<h3>${lab.title}</h3></div>
    ${lab.task ? `<p>${reviewInline(lab.task)}</p>` : ''}
    <label class="reviewer-editor-label" for="code-${id}">${name} editor</label>
    <textarea id="code-${id}" spellcheck="false" autocomplete="off" autocapitalize="off"
      maxlength="8000" rows="${Math.min(assessment ? 9 : 13, lab.code.split('\n').length + 1)}">${escapeHtml(source)}</textarea>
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

export function umlMarkup(id, { board = boards[id], placed = [], assessment = false } = {}) {
  const layout = board.layout ?? id;
  return `<section class="reviewer-check reviewer-uml" data-uml="${id}"${assessment ? ' data-assessment-exercise' : ''}>
    <div class="reviewer-title">${reviewerArt('diagram')}<h3>${board.title}</h3></div>
    ${board.prompt ? `<p>${board.prompt}</p>` : ''}
    <p class="reviewer-note">Drag a tile into a slot, or select a tile and then choose a slot.</p>
    <div class="uml-bank" role="group" aria-label="Diagram tiles">
      ${board.tiles.map((tile) => `<button type="button" class="uml-tile" data-uml-tile="${tile.id}"
        aria-pressed="false" data-placed="${placed.includes(tile.id)}"><strong>${tile.label}</strong><span>${tile.note}</span></button>`).join('')}
    </div>
    <div class="uml-board" data-layout="${layout}">
      ${board.slots.map((slot, index) => {
        const tile = board.tiles.find(({ id: tileId }) => tileId === placed[index]);
        return `
        ${layout === 'software' && index === 1 ? '<span class="uml-branch" aria-hidden="true"><svg width="14" height="16" viewBox="0 0 14 16"><path d="m7 1 6 8H1Z"/><path d="M7 9v7"/></svg></span>' : ''}
        <button type="button" class="uml-slot" data-uml-slot="${slot.id}" data-filled="${Boolean(tile)}" data-placed-tile="${tile?.id ?? ''}">
          <span>${slot.label}</span><strong>${tile?.label ?? 'Place a tile'}</strong>
        </button>`;
      }).join('')}
    </div>
    <div class="mode-actions">
      ${assessment ? '' : '<button type="button" class="button primary" data-check-uml>Check diagram</button>'}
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

export function reviewerMarkup(module, finished, lesson, finishLabel) {
  const review = topicReviewer(module, lesson);
  const reviewerId = lesson?.id ?? module.id;
  const outline = review.sections.map(({ art, title }, index) => {
    const id = 'section-' + (index + 1);
    return `<li><a href="#reviewer/${reviewerId}/${id}" data-reviewer-section="${id}">
      ${reviewerArt(art)}
      <span>${escapeHtml(title)}</span>
      ${navigationArrow()}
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

  return `<article class="reviewer-page" data-reviewer="${reviewerId}" aria-labelledby="screen-heading">
    <a class="back-link" href="#module/${module.id}">${navigationArrow('left')} Module path</a>
    <div class="reviewer-dock">
      ${activityProgress({ label: 'Reviewer reading progress', value: 0, total: 100, status: '0% read', context: 'Reading progress' })}
      <button class="button secondary reviewer-top" type="button" aria-label="Back to top" data-reviewer-top hidden>
        ${navigationArrow('up')}
        <span>Back to top</span>
      </button>
    </div>
    <header class="reviewer-hero">
      <div>
        <p class="eyebrow">${module.title} · Reviewer</p>
        <h1 id="screen-heading" tabindex="-1">${lesson?.title ?? module.title}</h1>
        <p>${review.intro}</p>
        <p class="reviewer-time">${lesson ? 'Reading and checkpoints' : '5–10 minutes with checkpoints'}</p>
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
        <button type="button" class="button primary" data-finish-review="${reviewerId}">${finished ? 'Back to module path' : finishLabel ?? 'Finish review'}</button>
      </div>
    </div>
  </article>`;
}
