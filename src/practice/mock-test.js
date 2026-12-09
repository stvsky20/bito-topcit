import { updateActivityProgress } from '../activity-progress.js';
import { shuffleCards } from '../flashcard-session.js';
import { completeScheduledMockTest, isMockTest, readStudyPlan, recordStudyDay } from '../study-plan.js';
import { finalMockExam, getMockExam, readMockAttempt, saveMockAttempt } from './mock-exams.js';
import { answerReviewView, checklistView, questionView, restartView, resultsView, setupView } from './mock-test-view.js';
import { updateQuestionNavigator } from './question-nav.js';

function scoresFor({ modules, bank }, { order, answers }) {
  const rows = new Map(modules.map((module) => [module.id, { module, total: 0, correct: 0 }]));
  order.forEach((id, index) => {
    const { module, item } = bank.get(id);
    const row = rows.get(module.id);
    row.total += 1;
    if (answers[index] === item.correct) row.correct += 1;
  });
  return [...rows.values()].filter((row) => row.total > 0);
}

export function connectMockTest(main, show, getCourseProgress) {
  let exam;
  let course;
  let entry;
  let phase;
  let attempt;
  let scheduled;
  let reviewIndex;
  let notice;

  function render(focus = true) {
    const { bank, title } = exam;
    const screen = phase === 'setup' ? setupView({ exam, attempt, scheduled, notice, course, entry })
      : phase === 'restart' ? restartView()
      : phase === 'question' ? questionView(bank.get(attempt.order[attempt.index]).item, attempt.index, attempt.answers, attempt.flags)
      : phase === 'checklist' ? checklistView(attempt.answers, attempt.flags, attempt.index)
      : phase === 'results' ? resultsView(scoresFor(exam, attempt), attempt.answers, course.current?.next)
      : answerReviewView(bank.get(attempt.order[reviewIndex]), reviewIndex, attempt.answers);
    show(screen, { focus, setup: phase === 'setup', title });
  }

  function persist(next) {
    const latest = readMockAttempt(exam);
    if (latest?.revision !== attempt?.revision) {
      attempt = latest;
      notice = 'This mock test changed in another tab. Open the saved attempt to continue.';
      phase = 'setup';
      render();
      return false;
    }
    attempt = saveMockAttempt(exam, next);
    return true;
  }

  function moveTo(index) {
    if (!Number.isInteger(index) || index < 0 || index >= attempt.order.length) return;
    if (index !== attempt.index && !persist({ ...attempt, index })) return;
    phase = 'question';
    render();
  }

  function start() {
    const order = shuffleCards([...exam.bank.keys()]);
    if (!persist({ order, answers: order.map(() => null), flags: order.map(() => false), index: 0, scheduleId: scheduled?.id ?? null, submitted: false })) return;
    phase = 'question';
    render();
  }

  function submit() {
    if (attempt.submitted || !attempt.answers.some((answer) => answer !== null) || !persist({ ...attempt, submitted: true })) return;
    recordStudyDay();
    if (attempt.scheduleId) completeScheduledMockTest(attempt.scheduleId);
    phase = 'results';
    course = getCourseProgress();
    render();
  }

  main.addEventListener('change', ({ target }) => {
    if (target.name !== 'mock-answer' || phase !== 'question') return;
    const item = exam.bank.get(attempt.order[attempt.index]).item;
    const answer = Number(target.value);
    if (!Object.hasOwn(item.choices, answer)) return;
    const answers = [...attempt.answers];
    answers[attempt.index] = answer;
    if (!persist({ ...attempt, answers })) return;
    const count = answers.filter((entry) => entry !== null).length;
    updateActivityProgress(main.querySelector('.activity-progress'), count, `${count} / ${answers.length} answered`);
    updateQuestionNavigator(main, attempt.answers, attempt.flags, attempt.index);
  });

  main.addEventListener('submit', (event) => {
    if (event.target.id !== 'mock-answer-form' || phase !== 'question') return;
    event.preventDefault();
    if (attempt.index < attempt.order.length - 1) {
      moveTo(attempt.index + 1);
    } else {
      phase = 'checklist';
      render();
    }
  });

  main.addEventListener('click', ({ target }) => {
    if (!entry?.unlocked) return;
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
        attempt = readMockAttempt(exam);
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
      exam = getMockExam(scheduled ? scheduled.examId : id) ?? finalMockExam;
      course = getCourseProgress();
      entry = course.entries.find((item) => item.exam === exam);
      attempt = entry.unlocked ? readMockAttempt(exam) : null;
      phase = 'setup';
      notice = scheduled && attempt && !attempt.submitted && attempt.scheduleId !== scheduled.id
        ? 'The saved attempt is separate from this booking. Start a new test to use this scheduled slot.'
        : undefined;
      render(focus);
    },
    isWorking: () => phase !== 'setup',
  };
}
