import { escapeHtml, renderTable } from '../join-example.js';
import { renderFigure } from './figures.js';

function codeBlock({ title, text }) {
  return `<div class="query-block practice-code"><p>${escapeHtml(title)}</p><pre tabindex="0" aria-label="${escapeHtml(title)}"><code>${escapeHtml(text)}</code></pre></div>`;
}

function renderMaterial(figure, code, tables) {
  return `
    ${figure ? renderFigure(figure) : ''}
    ${code ? codeBlock(code) : ''}
    ${tables ? `<div class="practice-tables">${tables.map((table) =>
      `<div class="practice-table-scroll" tabindex="0" role="group" aria-label="${escapeHtml(table.name)} table">${renderTable(table, false)}</div>`).join('')}</div>` : ''}`;
}

export function promptMaterial({ figure, code, tables }) {
  return renderMaterial(figure, code, tables);
}

export function solutionMaterial({ solutionFigure, solutionCode, solutionTables }) {
  return renderMaterial(solutionFigure, solutionCode, solutionTables);
}
