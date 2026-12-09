import { escapeHtml } from '../join-example.js';
import { matchesLabOutput } from '../reviewer/runtime.js';

function filled(text) {
  return typeof text === 'string' && text.trim().length > 0;
}

export function readResponse(form, item, name) {
  if (item.type === 'diagram') {
    const slots = [...form.querySelectorAll('[data-uml-slot]')].map((slot) => slot.dataset.placedTile || null);
    return slots.some(Boolean) ? slots : null;
  }
  if (item.type === 'code') {
    const source = form.querySelector('textarea').value;
    return filled(source) && source.trim() !== item.lab.code.trim() ? { source } : null;
  }
  if (item.fields) {
    const values = [...form.querySelectorAll('[data-assessment-blank]')].map((input) => input.value.trim());
    return values.some(Boolean) ? values : null;
  }
  const value = new FormData(form).get(name);
  return value === null ? null : Number(value);
}

export function validResponse(item, value) {
  if (value === null) return true;
  if (item.type === 'diagram') {
    return Array.isArray(value) && value.length === item.board.slots.length
      && value.every((id) => id === null || item.board.tiles.some((tile) => tile.id === id))
      && new Set(value.filter(Boolean)).size === value.filter(Boolean).length;
  }
  if (item.type === 'code') {
    return filled(value?.source) && value.source.length <= 8000
      && (value.correct === undefined || typeof value.correct === 'boolean');
  }
  if (item.fields) {
    return Array.isArray(value) && value.length === item.fields.length
      && value.every((text) => typeof text === 'string' && text.length <= 160);
  }
  return Number.isInteger(value) && Object.hasOwn(item.choices, value);
}

export function responseComplete(item, value) {
  return value !== null && validResponse(item, value) && (!Array.isArray(value) || value.every(filled));
}

function normalized(text) {
  return text.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]$/, '');
}

export function correctResponse(item, value) {
  if (!responseComplete(item, value)) return false;
  if (item.type === 'code') return value.correct === true;
  if (item.type === 'diagram') return item.board.slots.every(({ answer }, index) => value[index] === answer);
  if (item.fields) {
    return item.fields.every(({ accepted }, index) => accepted.some((answer) => normalized(answer) === normalized(value[index])));
  }
  return value === item.correct;
}

export function gradedCode(item, value, result) {
  return { source: value.source, correct: matchesLabOutput(item.lab, result) };
}

function diagramText(item, values) {
  return item.board.slots.map(({ label }, index) =>
    `${label} → ${item.board.tiles.find(({ id }) => id === values[index])?.label ?? 'Empty'}`).join('\n');
}

export function correctAnswerText(item) {
  if (item.type === 'diagram') return diagramText(item, item.board.slots.map(({ answer }) => answer));
  if (item.type === 'code') return item.lab.solution;
  if (item.fields) return item.fields.map(({ accepted }) => accepted[0]).join(' · ');
  return item.choices[item.correct];
}

export function responseText(item, value) {
  if (value === null) return 'Unanswered';
  if (item.type === 'code') return value.source;
  if (item.type === 'diagram') return diagramText(item, value);
  if (item.fields) return value.join(' · ');
  return item.choices[value];
}

export function answerDisplay(item, text) {
  const formatted = escapeHtml(text);
  return item.type === 'code' || item.type === 'diagram'
    ? `<pre class="assessment-answer-display">${formatted}</pre>` : `<p>${formatted}</p>`;
}
