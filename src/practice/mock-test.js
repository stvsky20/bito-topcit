import { updateActivityProgress } from '../activity-progress.js';
import { shuffleCards } from '../flashcard-session.js';
import { modules } from '../lessons.js';
import { completeScheduledMockTest, isMockTest, readStudyPlan, recordStudyDay } from '../study-plan.js';
import { answerReviewView, checklistView, questionView, restartView, resultsView, setupView } from './mock-test-view.js';
import { updateQuestionNavigator } from './question-nav.js';

export const mockTestKey = 'bito.topcit.mock-test';
const bank = new Map(modules.flatMap((module) =>
  module.lessons.flatMap((quiz) => quiz.questions.map((item) => [item.id, { module, item }]))));
const total = bank.size;
let inMemory;

function readAttempt() {
  if (inMemory) return inMemory;
  try {
    const saved = JSON.parse(localStorage.getItem(mockTestKey));
    if (!saved || typeof saved.revision !== 'string'
      || !Array.isArray(saved.order) || saved.order.length !== total || new Set(saved.order).size !== total
      || !saved.order.every((id) => bank.has(id))
      || !Array.isArray(saved.answers) || saved.answers.length !== total
      || !saved.answers.every((answer, index) => answer === null ||
        (Number.isInteger(answer) && Object.hasOwn(bank.get(saved.order[index]).item.choices, answer)))
      || !Number.isInteger(saved.index) || saved.index < 0 || saved.index >= total) return null;

    return { ...saved, flags: Array.from({ length: total }, (_, index) => saved.flags?.[index] === true) };
  } catch {
    return null;
  }
}

function saveAttempt(draft) {
  const revision = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  const saved = { ...draft, revision };
  try {
    localStorage.setItem(mockTestKey, JSON.stringify(saved));
    inMemory = undefined;
  } catch {
    inMemory = saved;
  }
  return saved;
}

function scoresFor({ order, answers }) {
  const rows = new Map(modules.map((module) => [module.id, { module, total: 0, correct: 0 }]));
  order.forEach((id, index) => {
    const { module, item } = bank.get(id);
    const row = rows.get(module.id);
    row.total += 1;
    if (answers[index] === item.correct) row.correct += 1;
  });
  return [...rows.values()];
}

export function connectMockTest(main, show) {
  let phase;
  let attempt;
  let scheduled;
  let reviewIndex;
  let notice;

  function render(focus = true) {
    const screen = phase === 'setup' ? setupView({ total, moduleCount: modules.length, attempt, scheduled, notice })
      : phase === 'restart' ? restartView()
      : phase === 'question' ? questionView(bank.get(attempt.order[attempt.index]).item, attempt.index, attempt.answers, attempt.flags)
      : phase === 'checklist' ? checklistView(attempt.answers, attempt.flags, attempt.index)
      : phase === 'results' ? resultsView(scoresFor(attempt), attempt.answers)
      : answerReviewView(bank.get(attempt.order[reviewIndex]), reviewIndex, attempt.answers);
    show(screen, { focus, setup: phase === 'setup' });
  }

  function persist(next) {
    const latest = readAttempt();
    if (latest?.revision !== attempt?.revision) {
      attempt = latest;
      notice = 'This mock test changed in another tab. Open the saved attempt to continue.';
      phase = 'setup';
      render();
      return false;
    }
    attempt = saveAttempt(next);
    return true;
  }

  function moveTo(index) {
    if (!Number.isInteger(index) || index < 0 || index >= total) return;
    if (index !== attempt.index && !persist({ ...attempt, index })) return;
    phase = 'question';
    render();
  }

  function start() {
    const order = shuffleCards([...bank.keys()]);
    if (!persist({ order, answers: Array(total).fill(null), flags: Array(total).fill(false), index: 0, scheduleId: scheduled?.id ?? null, submitted: false })) return;
    phase = 'question';
    render();
  }

  function submit() {
    if (attempt.submitted || !persist({ ...attempt, submitted: true })) return;
    if (attempt.answers.some((answer) => answer !== null)) recordStudyDay();
    if (attempt.scheduleId) completeScheduledMockTest(attempt.scheduleId);
    phase = 'results';
    render();
  }

  main.addEventListener('change', ({ target }) => {
    if (target.name !== 'mock-answer' || phase !== 'question') return;
    const item = bank.get(attempt.order[attempt.index]).item;
    const answer = Number(target.value);
    if (!Object.hasOwn(item.choices, answer)) return;
    const answers = [...attempt.answers];
    answers[attempt.index] = answer;
    if (!persist({ ...attempt, answers })) return;
    const count = answers.filter((entry) => entry !== null).length;
    updateActivityProgress(main.querySelector('.activity-progress'), count, `${count} / ${total} answered`);
    updateQuestionNavigator(main, attempt.answers, attempt.flags, attempt.index);
  });

  main.addEventListener('submit', (event) => {
    if (event.target.id !== 'mock-answer-form' || phase !== 'question') return;
    event.preventDefault();
    if (attempt.index < total - 1) {
      moveTo(attempt.index + 1);
    } else {
      phase = 'checklist';
      render();
    }
  });

  main.addEventListener('click', ({ target }) => {
    const jump = target.closest('.mock-page [data-question-jump]');
    if (jump && (phase === 'question' || phase === 'checklist')) {
      moveTo(Number(jump.dataset.questionJump));
      return;
    }
    if (phase === 'question' && target.closest('.mock-question [data-question-flag]')) {
      const flags = [...attempt.flags];
      flags[attempt.index] = !flags[attempt.index];
      if (persist({ ...attempt, flags })) updateQuestionNavigator(main, attempt.answers, flags, attempt.index);
      return;
    }
    const action = target.closest('[data-mock-action]')?.dataset.mockAction;
    switch (action) {
      case 'start': start(); return;
      case 'submit': submit(); return;
      case 'previous': moveTo(attempt.index - 1); return;
      case 'continue':
        attempt = readAttempt();
        phase = attempt && !attempt.submitted ? 'question' : 'setup';
        break;
      case 'restart': phase = 'restart'; break;
      case 'checklist': phase = 'checklist'; break;
      case 'results': phase = 'results'; break;
      case 'review': phase = 'review'; reviewIndex = 0; break;
      case 'review-previous': reviewIndex -= 1; break;
      case 'review-next': reviewIndex += 1; break;
      default: return;
    }
    render();
  });

  return {
    open(id, focus) {
      scheduled = id ? readStudyPlan().sessions.find((entry) => isMockTest(entry) && entry.id === id) : undefined;
      attempt = readAttempt();
      phase = 'setup';
      notice = scheduled && attempt && !attempt.submitted && attempt.scheduleId !== scheduled.id
        ? 'The saved attempt is separate from this booking. Start a new test to use this scheduled slot.'
        : undefined;
      render(focus);
    },
    isWorking: () => phase !== 'setup',
  };
}
