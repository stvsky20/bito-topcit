import { updateActivityProgress } from '../activity-progress.js';
import { playSound } from '../audio.js';
import { shuffleCards } from '../flashcard-session.js';
import { completeScheduledMockTest, isMockTest, readStudyPlan, recordStudyDay } from '../study-plan.js';
import { finalMockExam, getMockExam, readMockAttempt, saveMockAttempt } from './mock-exams.js';
import { answerReviewView, checklistView, mockHubView, questionView, restartView, resultsView, setupView } from './mock-test-view.js';
import { updateQuestionNavigator } from './question-nav.js';
import { correctResponse, gradedCode, readResponse, responseComplete, validResponse } from './assessment-answer.js';
import { createLabRun } from '../reviewer/runtime.js';

function scoresFor({ modules, bank }, { order, answers }) {
  const rows = new Map(modules.map((module) => [module.id, { module, total: 0, correct: 0 }]));
  order.forEach((id, index) => {
    const { module, item } = bank.get(id);
    const row = rows.get(module.id);
    row.total += 1;
    if (correctResponse(item, answers[index])) row.correct += 1;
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
  let grading;

  function render(focus = true) {
    const { bank, title } = exam;
    const screen = phase === 'setup' ? setupView({ exam, attempt, scheduled, notice, course, entry })
      : phase === 'restart' ? restartView()
      : phase === 'question' ? questionView(bank.get(attempt.order[attempt.index]).item, attempt.index, attempt.answers, attempt.flags, attempt.drafts[attempt.index])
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
    if (!captureResponse()) return;
    if (index !== attempt.index && !persist({ ...attempt, index })) return;
    phase = 'question';
    render();
  }

  function start() {
    const order = shuffleCards([...exam.bank.keys()]);
    if (!persist({ order, answers: order.map(() => null), drafts: order.map(() => null), flags: order.map(() => false), index: 0, scheduleId: scheduled?.id ?? null, submitted: false })) return;
    phase = 'question';
    render();
  }

  async function submit() {
    if (grading || attempt.submitted || !attempt.answers.some((answer) => answer !== null)) return;
    const status = main.querySelector('[data-mock-grading]');
    const button = main.querySelector('[data-mock-action="submit"]');
    const current = { run: null };
    grading = current;
    const answers = [...attempt.answers];
    const code = attempt.order.flatMap((id, index) => {
      const { item } = exam.bank.get(id);
      return item.type === 'code' && answers[index] !== null ? [{ item, index }] : [];
    });
    try {
      button.disabled = true;
      for (const [i, { item, index }] of code.entries()) {
        status.hidden = false;
        status.textContent = `Checking code answer ${i + 1} of ${code.length}…`;
        current.run = createLabRun(item.lab, answers[index].source);
        const result = await current.run.result;
        if (grading !== current) return;
        answers[index] = gradedCode(item, answers[index], result);
      }
      if (!persist({ ...attempt, answers, submitted: true })) return;
      playSound('success');
      recordStudyDay();
      if (attempt.scheduleId) completeScheduledMockTest(attempt.scheduleId);
      phase = 'results';
      course = getCourseProgress();
      render();
    } catch (error) {
      if (grading === current && error.name !== 'AbortError') {
        status.hidden = false;
        status.textContent = 'The code engine could not load. Your answers are saved. Try submitting again.';
        button.disabled = false;
      }
    } finally {
      if (grading === current) grading = undefined;
    }
  }

  function captureResponse() {
    const form = main.querySelector('#mock-answer-form');
    if (phase !== 'question' || !form) return true;
    const item = exam.bank.get(attempt.order[attempt.index]).item;
    const answer = readResponse(form, item, 'mock-answer');
    if (!validResponse(item, answer)) return true;
    const previous = attempt.drafts[attempt.index] ?? attempt.answers[attempt.index];
    if (JSON.stringify(previous) === JSON.stringify(answer)) return true;
    const answers = [...attempt.answers];
    const drafts = [...attempt.drafts];
    const complete = responseComplete(item, answer);
    answers[attempt.index] = complete ? answer : null;
    drafts[attempt.index] = complete ? null : answer;
    if (!persist({ ...attempt, answers, drafts })) return false;
    const count = answers.filter((entry) => entry !== null).length;
    updateActivityProgress(main.querySelector('.activity-progress'), count, `${count} / ${answers.length} answered`);
    updateQuestionNavigator(main, attempt.answers, attempt.flags, attempt.index);
    return true;
  }

  for (const type of ['change', 'assessment:change']) {
    main.addEventListener(type, ({ target }) => {
      if (target.closest('#mock-answer-form')) captureResponse();
    });
  }
  window.addEventListener('pagehide', captureResponse);

  main.addEventListener('submit', (event) => {
    if (event.target.id !== 'mock-answer-form' || phase !== 'question') return;
    event.preventDefault();
    if (!captureResponse()) return;
    if (attempt.index < attempt.order.length - 1) {
      moveTo(attempt.index + 1);
    } else {
      phase = 'checklist';
      render();
    }
  });

  main.addEventListener('click', ({ target }) => {
    if (!entry?.unlocked || grading) return;
    const jump = target.closest('.mock-page [data-question-jump]');
    if (jump && (phase === 'question' || phase === 'checklist')) {
      moveTo(Number(jump.dataset.questionJump));
      return;
    }
    if (phase === 'question' && target.closest('.mock-question [data-question-flag]')) {
      if (!captureResponse()) return;
      const flags = [...attempt.flags];
      flags[attempt.index] = !flags[attempt.index];
      if (persist({ ...attempt, flags })) updateQuestionNavigator(main, attempt.answers, flags, attempt.index);
      return;
    }
    const action = target.closest('[data-mock-action]')?.dataset.mockAction;
    switch (action) {
      case 'start': start(); return;
      case 'submit': void submit(); return;
      case 'previous': moveTo(attempt.index - 1); return;
      case 'continue':
        attempt = readMockAttempt(exam);
        phase = attempt && !attempt.submitted ? 'question' : 'setup';
        break;
      case 'restart': phase = 'restart'; break;
      case 'checklist':
        if (!captureResponse()) return;
        phase = 'checklist';
        break;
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
      exam = scheduled ? getMockExam(scheduled.examId) ?? finalMockExam : getMockExam(id);
      course = getCourseProgress();
      if (!exam) {
        phase = 'hub';
        entry = attempt = undefined;
        const attempts = new Map(course.entries.filter(({ exam, unlocked }) => exam && unlocked)
          .map(({ exam }) => [exam.id, readMockAttempt(exam)]));
        show(mockHubView(course, attempts), {focus, setup: true, title: 'Mock tests'});
        return;
      }
      entry = course.entries.find((item) => item.exam === exam);
      attempt = entry.unlocked ? readMockAttempt(exam) : null;
      phase = 'setup';
      notice = scheduled && attempt && !attempt.submitted && attempt.scheduleId !== scheduled.id
        ? 'The saved attempt is separate from this booking. Start a new test to use this scheduled slot.'
        : undefined;
      render(focus);
    },
    leave(save = true) {
      if (save) captureResponse();
      const run = grading?.run;
      grading = undefined;
      run?.cancel();
      phase = undefined;
    },
    isWorking: () => Boolean(phase && phase !== 'setup' && phase !== 'hub'),
  };
}
