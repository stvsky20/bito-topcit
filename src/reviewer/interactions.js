import { escapeHtml } from '../join-example.js';
import { boards, labs } from './checkpoints.js';
import { reviewers } from './content.js';

const umlState = new WeakMap();

function feedback(node, message, outcome) {
  node.hidden = !message;
  node.textContent = message;
  if (outcome) node.dataset.outcome = outcome;
  else delete node.dataset.outcome;
}

function codeOutput(payload) {
  if (payload.results) return payload.results.length ? payload.results.map(({ columns, rows, truncated }) => `
    <div class="practice-table-scroll" tabindex="0" aria-label="SQL result">
      <table class="lesson-table">
        <thead><tr>${columns.map((column) => `<th scope="col">${escapeHtml(column)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((value) => `<td>${value === null ? '<code class="sql-null">NULL</code>' : escapeHtml(value)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    ${rows.length ? '' : '<p>No rows.</p>'}${truncated ? '<p>Showing the first 50 rows.</p>' : ''}
  `).join('') : '<pre>Statement ran without returning rows.</pre>';
  return `<pre>${escapeHtml(payload.output?.trimEnd() || 'Program ran without printing anything.')}</pre>`;
}

function stateFor(board) {
  if (!umlState.has(board)) umlState.set(board, { selected: '', placed: new Map() });
  return umlState.get(board);
}

function updateBoard(board) {
  const { tiles, slots } = boards[board.dataset.uml];
  const { selected, placed } = stateFor(board);
  for (const tileButton of board.querySelectorAll('[data-uml-tile]')) {
    tileButton.setAttribute('aria-pressed', String(tileButton.dataset.umlTile === selected));
    tileButton.dataset.placed = String([...placed.values()].includes(tileButton.dataset.umlTile));
  }
  for (const slotButton of board.querySelectorAll('[data-uml-slot]')) {
    const slot = slots.find(({ id }) => id === slotButton.dataset.umlSlot);
    const tile = tiles.find(({ id }) => id === placed.get(slot.id));
    slotButton.dataset.filled = String(Boolean(tile));
    slotButton.querySelector('strong').textContent = tile?.label ?? 'Place a class';
    delete slotButton.dataset.outcome;
  }
  feedback(board.querySelector('[data-uml-status]'), '');
}

function placeTile(board, slot, id) {
  if (!boards[board.dataset.uml].tiles.some((tile) => tile.id === id)) return;
  const state = stateFor(board);
  for (const [location, tile] of state.placed) {
    if (tile === id) state.placed.delete(location);
  }
  state.placed.set(slot.dataset.umlSlot, id);
  state.selected = '';
  updateBoard(board);
  feedback(board.querySelector('[data-uml-status]'), slot.querySelector('strong').textContent + ' placed.');
}

function checkBoard(board) {
  const { slots, explanation } = boards[board.dataset.uml];
  const { placed } = stateFor(board);
  let correct = 0;
  for (const slot of board.querySelectorAll('[data-uml-slot]')) {
    const expected = slots.find(({ id }) => id === slot.dataset.umlSlot);
    const actual = placed.get(expected.id);
    if (actual === expected.answer) correct += 1;
    if (actual) slot.dataset.outcome = actual === expected.answer ? 'correct' : 'incorrect';
  }
  const correctAll = correct === slots.length;
  feedback(board.querySelector('[data-uml-status]'),
    correctAll ? 'Diagram complete. ' + explanation : correct + ' of ' + slots.length + ' classes are in the right place.',
    correctAll ? 'correct' : 'incorrect');
}

function reviewerScrollBehavior() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}

export function jumpToReviewerSection(main, id, behavior = 'instant') {
  const heading = document.getElementById(id);
  if (!heading?.matches('.reviewer-reading h2') || !main.contains(heading)) return;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: 'start', behavior });
}

export function connectReviewer(main, finish) {
  let active;

  function stop(message) {
    if (!active) return;
    const { worker, panel, timeout } = active;
    active = undefined;
    clearTimeout(timeout);
    worker.terminate();
    panel.querySelector('[data-run-lab]').disabled = false;
    panel.querySelector('[data-stop-lab]').hidden = true;
    if (message) feedback(panel.querySelector('[data-lab-status]'), message);
  }

  function run(panel) {
    stop('Run stopped.');
    const lab = labs[panel.dataset.lab];
    const status = panel.querySelector('[data-lab-status]');
    const output = panel.querySelector('[data-lab-output]');
    const source = panel.querySelector('textarea').value;
    if (!source.trim()) {
      feedback(status, 'Enter some code first.', 'incorrect');
      return;
    }
    output.replaceChildren();
    output.hidden = true;
    feedback(status, 'Running…');
    const worker = new Worker(new URL('./lab-worker.js', import.meta.url), { type: 'module' });
    const timeout = setTimeout(() => stop('The run timed out. Check the loop or try again.'), 15000);
    active = { worker, panel, timeout };
    panel.querySelector('[data-run-lab]').disabled = true;
    panel.querySelector('[data-stop-lab]').hidden = false;
    worker.addEventListener('message', ({ data }) => {
      if (active?.worker !== worker) return;
      stop();
      if (data.error) {
        feedback(status, data.error, 'incorrect');
        return;
      }
      output.innerHTML = codeOutput(data);
      output.hidden = false;
      const matches = data.results ? JSON.stringify(data.results.at(-1)?.rows) === JSON.stringify(lab.expected)
        : data.output?.trim().replaceAll('\r\n', '\n') === lab.expected;
      feedback(status, matches ? 'Output matches the checkpoint.' : 'Run complete. Compare the output with the checkpoint.',
        matches ? 'correct' : undefined);
    }, { once: true });
    worker.addEventListener('error', () => {
      if (active?.worker === worker) stop('The runtime could not load. Try again.');
    }, { once: true });
    worker.postMessage({ source, language: lab.language, seed: lab.seed });
  }

  main.addEventListener('click', (event) => {
    const { target } = event;
    const section = target.closest('[data-reviewer-section]');
    if (section && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      jumpToReviewerSection(main, section.dataset.reviewerSection, reviewerScrollBehavior());
      return;
    }
    if (target.closest('[data-reviewer-top]')) {
      main.querySelector('#screen-heading').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: reviewerScrollBehavior() });
      return;
    }
    const completion = target.closest('[data-finish-review]');
    if (completion) { finish(completion.dataset.finishReview); return; }
    const panel = target.closest('[data-lab]');
    if (panel) {
      if (target.closest('[data-run-lab]')) run(panel);
      if (target.closest('[data-stop-lab]')) stop('Run stopped.');
      if (target.closest('[data-reset-lab]')) {
        if (active?.panel === panel) stop();
        panel.querySelector('textarea').value = labs[panel.dataset.lab].code;
        panel.querySelector('[data-lab-output]').hidden = true;
        feedback(panel.querySelector('[data-lab-status]'), '');
        panel.querySelector('textarea').focus();
      }
      return;
    }
    const board = target.closest('[data-uml]');
    if (!board) return;
    const tile = target.closest('[data-uml-tile]');
    const slot = target.closest('[data-uml-slot]');
    const state = stateFor(board);
    if (tile) {
      state.selected = state.selected === tile.dataset.umlTile ? '' : tile.dataset.umlTile;
      updateBoard(board);
    } else if (slot && state.selected) {
      placeTile(board, slot, state.selected);
    } else if (target.closest('[data-check-uml]')) {
      checkBoard(board);
    } else if (target.closest('[data-reset-uml]')) {
      umlState.delete(board);
      updateBoard(board);
    }
  });

  main.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-review-check]');
    if (!form) return;
    event.preventDefault();
    const index = form.dataset.reviewCheck;
    const review = reviewers[form.closest('[data-reviewer]').dataset.reviewer];
    const item = review.checkpoints[index];
    const correct = new FormData(form).get('review-' + index) === String(item.answer);
    feedback(form.querySelector('[data-review-status]'), correct ? item.explanation : 'Try another answer.',
      correct ? 'correct' : 'incorrect');
  });

  main.addEventListener('dragstart', (event) => {
    const tile = event.target.closest('[data-uml-tile]');
    if (!tile || !event.dataTransfer) return;
    const board = tile.closest('[data-uml]');
    const state = stateFor(board);
    state.selected = tile.dataset.umlTile;
    event.dataTransfer.setData('text/plain', state.selected);
    event.dataTransfer.effectAllowed = 'move';
    updateBoard(board);
  });

  main.addEventListener('dragover', (event) => {
    const slot = event.target.closest('[data-uml-slot]');
    if (slot && stateFor(slot.closest('[data-uml]')).selected) event.preventDefault();
  });

  main.addEventListener('drop', (event) => {
    const slot = event.target.closest('[data-uml-slot]');
    if (!slot || !event.dataTransfer) return;
    const board = slot.closest('[data-uml]');
    const text = event.dataTransfer.getData('text/plain');
    if (text !== stateFor(board).selected) return;
    event.preventDefault();
    placeTile(board, slot, text);
  });

  return () => stop();
}
