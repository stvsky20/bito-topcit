import { modules } from '../lessons.js';
import { readProgressValue, writeProgressValue } from '../progress-storage.js';
import { assessmentQuestions } from './assessment-content.js';
import { responseComplete, validResponse } from './assessment-answer.js';

const mockTestKey = 'bito.topcit.mock-test';

function createExam(id, title, included, coverage) {
  const bank = new Map(included.flatMap((module) =>
    module.lessons.flatMap((quiz) => assessmentQuestions(quiz).map((item) => [item.id, { module, item }]))));
  const legacySize = included.reduce((size, module) =>
    size + module.lessons.reduce((total, quiz) => total + quiz.questions.length, 0), 0);
  return { id, title, modules: included, coverage, bank, legacySize };
}

export const finalMockExam = createExam('final', 'Final mock test', modules, 'All ' + modules.length + ' modules');
export const mockExams = [
  createExam('checkpoint-1', 'Checkpoint mock test 1', modules.slice(0, 3), 'Modules 1–3'),
  createExam('checkpoint-2', 'Checkpoint mock test 2', modules.slice(3, 6), 'Modules 4–6'),
  finalMockExam,
];
const examsById = new Map(mockExams.map((exam) => [exam.id, exam]));

export function getMockExam(id) {
  return examsById.get(id);
}

export function mockExamLink(exam) {
  return exam === finalMockExam ? '#mock-test' : '#mock-test/' + exam.id;
}

function readMockProgress() {
  const saved = readProgressValue(mockTestKey);
  // Earlier versions kept the single full-course attempt at the root.
  if (saved?.attempts) return { attempts: saved.attempts, completed: saved.completed ?? {} };
  return { attempts: saved ? { final: saved } : {}, completed: {} };
}

export function readMockAttempt(exam) {
  const saved = readMockProgress().attempts[exam.id];
  const { bank } = exam;
  if (!saved || typeof saved.revision !== 'string'
    || !Array.isArray(saved.order) || saved.order.length === 0 || new Set(saved.order).size !== saved.order.length
    || !saved.order.every((id) => bank.has(id))
    || !Array.isArray(saved.answers) || saved.answers.length !== saved.order.length
    || !saved.answers.every((answer, index) => answer === null || responseComplete(bank.get(saved.order[index]).item, answer))
    || !Number.isInteger(saved.index) || saved.index < 0 || saved.index >= saved.order.length) return null;

  // Upgrade unfinished attempts without losing answers or changing existing question numbers.
  const seen = new Set(saved.order);
  const newQuestions = saved.submitted ? [] : [...bank.keys()].filter((id) => !seen.has(id));
  return {
    ...saved,
    order: [...saved.order, ...newQuestions],
    answers: [...saved.answers, ...newQuestions.map(() => null)],
    drafts: [...saved.order.map((id, index) => {
      const draft = saved.drafts?.[index] ?? null;
      return validResponse(bank.get(id).item, draft) ? draft : null;
    }), ...newQuestions.map(() => null)],
    flags: [...saved.order.map((_, index) => saved.flags?.[index] === true), ...newQuestions.map(() => false)],
  };
}

export function saveMockAttempt(exam, draft) {
  const { attempts, completed } = readMockProgress();
  const saved = { ...draft, revision: globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) };
  const finished = draft.submitted && draft.order.length === exam.bank.size && draft.answers.some((answer) => answer !== null);
  writeProgressValue(mockTestKey, {
    attempts: { ...attempts, [exam.id]: saved },
    completed: finished ? { ...completed, [exam.id]: exam.bank.size } : completed,
  });
  return saved;
}

export function mockExamComplete(exam) {
  const count = readMockProgress().completed[exam.id];
  return Number.isInteger(count) && count >= exam.legacySize && count <= exam.bank.size;
}
