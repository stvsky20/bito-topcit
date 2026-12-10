import { escapeHtml } from '../join-example.js';
import { playSound } from '../audio.js';
import { assessmentItem } from '../practice/assessment-content.js';
import { boards, labs } from './checkpoints.js';
import { createLabRun, matchesLabOutput } from './runtime.js';

const umlState = new WeakMap();

function feedback(node, message, outcome) {
  node.hidden = !message;
  node.textContent = message;
  if (outcome) node.dataset.outcome = outcome;
  else delete node.dataset.outcome;
  if (outcome) playSound(outcome === 'correct' ? 'confirm' : 'failure');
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
  if (!umlState.has(board)) {
    const placed = new Map([...board.querySelectorAll('[data-uml-slot][data-filled="true"]')]
      .map(({ dataset }) => [dataset.umlSlot, dataset.placedTile]));
    umlState.set(board, { selected: '', placed });
  }
  return umlState.get(board);
}

function boardFor(board) {
  return boards[board.dataset.uml] ?? assessmentItem(board.dataset.uml).board;
}

function labFor(panel) {
  return labs[panel.dataset.lab] ?? assessmentItem(panel.dataset.lab).lab;
}

function reportExerciseChange(panel) {
  if (panel.hasAttribute('data-assessment-exercise')) panel.dispatchEvent(new Event('assessment:change', { bubbles: true }));
}

function updateBoard(board) {
  const { tiles, slots } = boardFor(board);
  const { selected, placed } = stateFor(board);
  for (const tileButton of board.querySelectorAll('[data-uml-tile]')) {
    tileButton.setAttribute('aria-pressed', String(tileButton.dataset.umlTile === selected));
    tileButton.dataset.placed = String([...placed.values()].includes(tileButton.dataset.umlTile));
  }
  for (const slotButton of board.querySelectorAll('[data-uml-slot]')) {
    const slot = slots.find(({ id }) => id === slotButton.dataset.umlSlot);
    const tile = tiles.find(({ id }) => id === placed.get(slot.id));
    slotButton.dataset.filled = String(Boolean(tile));
    slotButton.dataset.placedTile = tile?.id ?? '';
    slotButton.querySelector('strong').textContent = tile?.label ?? 'Place a tile';
    delete slotButton.dataset.outcome;
  }
  feedback(board.querySelector('[data-uml-status]'), '');
}

function placeTile(board, slot, id) {
  if (!boardFor(board).tiles.some((tile) => tile.id === id)) return;
  const state = stateFor(board);
  for (const [location, tile] of state.placed) {
    if (tile === id) state.placed.delete(location);
  }
  state.placed.set(slot.dataset.umlSlot, id);
  playSound('select');
  state.selected = '';
  updateBoard(board);
  feedback(board.querySelector('[data-uml-status]'), slot.querySelector('strong').textContent + ' placed.');
  reportExerciseChange(board);
}

function checkBoard(board) {
  const { slots, explanation } = boardFor(board);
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

export function connectReviewer(main, finish, getReview) {
  let active;
  let drag;
  let suppressTileClick = false;

  function clearDrag() {
    drag?.ghost?.remove();
    drag?.target?.removeAttribute('data-uml-drop');
    drag = undefined;
  }

  function resetRunControls(panel) {
    panel.querySelector('[data-run-lab]').disabled = false;
    panel.querySelector('[data-stop-lab]').hidden = true;
  }

  function stop(message) {
    if (!active) return;
    const { run, panel } = active;
    active = undefined;
    run.cancel();
    resetRunControls(panel);
    if (message) feedback(panel.querySelector('[data-lab-status]'), message);
  }

  async function runCode(panel) {
    stop('Run stopped.');
    const lab = labFor(panel);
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
    let run;
    try {
      run = createLabRun(lab, source);
      active = { run, panel };
      panel.querySelector('[data-run-lab]').disabled = true;
      panel.querySelector('[data-stop-lab]').hidden = false;
      const data = await run.result;
      if (active?.run !== run) return;
      if (data.error) {
        feedback(status, data.error, 'incorrect');
        return;
      }
      output.innerHTML = codeOutput(data);
      output.hidden = false;
      if (panel.hasAttribute('data-assessment-exercise')) feedback(status, 'Run complete.');
      else {
        const matches = matchesLabOutput(lab, data);
        feedback(status, matches ? 'Output matches the checkpoint.' : 'Run complete. Compare the output with the checkpoint.',
          matches ? 'correct' : undefined);
      }
    } catch (error) {
      if (error.name !== 'AbortError') feedback(status, 'The runtime could not load. Try again.', 'incorrect');
    } finally {
      if (active?.run === run) {
        active = undefined;
        resetRunControls(panel);
      }
    }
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
      if (target.closest('[data-run-lab]')) void runCode(panel);
      if (target.closest('[data-stop-lab]')) stop('Run stopped.');
      if (target.closest('[data-reset-lab]')) {
        if (active?.panel === panel) stop();
        panel.querySelector('textarea').value = labFor(panel).code;
        panel.querySelector('[data-lab-output]').hidden = true;
        feedback(panel.querySelector('[data-lab-status]'), '');
        panel.querySelector('textarea').focus();
        reportExerciseChange(panel);
      }
      return;
    }
    const board = target.closest('[data-uml]');
    if (!board || suppressTileClick) return;
    const tile = target.closest('[data-uml-tile]');
    const slot = target.closest('[data-uml-slot]');
    const state = stateFor(board);
    if (tile) {
      state.selected = state.selected === tile.dataset.umlTile ? '' : tile.dataset.umlTile;
      updateBoard(board);
    } else if (slot && state.selected) {
      placeTile(board, slot, state.selected);
    } else if (slot && state.placed.delete(slot.dataset.umlSlot)) {
      updateBoard(board);
      reportExerciseChange(board);
    } else if (target.closest('[data-check-uml]')) {
      checkBoard(board);
    } else if (target.closest('[data-reset-uml]')) {
      state.selected = '';
      state.placed.clear();
      updateBoard(board);
      reportExerciseChange(board);
    }
  });

  main.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-review-check]');
    if (!form) return;
    event.preventDefault();
    const index = form.dataset.reviewCheck;
    const review = getReview(form.closest('[data-reviewer]').dataset.reviewer);
    const item = review.checkpoints[index];
    const correct = new FormData(form).get('review-' + index) === String(item.answer);
    feedback(form.querySelector('[data-review-status]'), correct ? item.explanation : 'Try another answer.',
      correct ? 'correct' : 'incorrect');
  });

  main.addEventListener('pointerdown', (event) => {
    const tile = event.target.closest('[data-uml-tile]');
    if (!tile || !event.isPrimary || event.button !== 0) return;
    drag = { tile, board: tile.closest('[data-uml]'), id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  document.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const { clientX: x, clientY: y } = event;
    if (!drag.ghost) {
      if (Math.hypot(x - drag.x, y - drag.y) < 6) return;
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'uml-tile uml-drag-ghost';
      drag.ghost.innerHTML = drag.tile.innerHTML;
      drag.ghost.setAttribute('aria-hidden', 'true');
      document.body.append(drag.ghost);
    }
    event.preventDefault();
    const left = Math.min(x + 8, window.innerWidth - drag.ghost.offsetWidth - 3);
    const top = Math.min(y + 8, window.innerHeight - drag.ghost.offsetHeight - 3);
    drag.ghost.style.transform = `translate(${left}px, ${top}px)`;
    drag.target?.removeAttribute('data-uml-drop');
    const slot = document.elementFromPoint(x, y)?.closest('[data-uml-slot]');
    drag.target = slot && drag.board.contains(slot) ? slot : undefined;
    drag.target?.setAttribute('data-uml-drop', '');
  });

  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const { ghost, board, target, tile } = drag;
    clearDrag();
    if (!ghost) return;
    suppressTileClick = true;
    setTimeout(() => { suppressTileClick = false; }, 0);
    if (event.type === 'pointerup' && target && board.isConnected) placeTile(board, target, tile.dataset.umlTile);
  }

  document.addEventListener('pointerup', finishDrag);
  document.addEventListener('pointercancel', finishDrag);

  return () => {
    stop();
    clearDrag();
  };
}
