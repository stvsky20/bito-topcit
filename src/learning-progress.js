import { flashcardLink, reviewedCardCount, topicFlashcardDecks } from './flashcards.js';
import { modules } from './lessons.js';
import { mockExamComplete, mockExamLink, mockExams } from './practice/mock-exams.js';
import { assessmentQuestions } from './practice/assessment-content.js';

export function percentComplete(done, total) {
  return Math.round(done * 100 / total);
}

function topicProgress(module, lesson, completed, reviewed, last) {
  const quizDone = completed.has(lesson.id);
  const reviewerDone = quizDone || reviewed.has(lesson.id) || reviewed.has(module.id);
  const deck = topicFlashcardDecks.get(lesson.id);
  const rated = reviewedCardCount(deck);
  const cardsDone = quizDone || rated === deck.cards.length;

  return [
    { kind: 'reviewer', title: lesson.title, action: last.reviewer === lesson.id ? 'Continue reviewer' : 'Read reviewer',
      href: '#reviewer/' + lesson.id, done: reviewerDone, detail: 'Read the topic and try its checkpoints',
      lockedDetail: 'Finish the previous topic’s quiz to unlock.' },
    { kind: 'flashcards', title: lesson.title, action: last.flashcards === lesson.id ? 'Continue flashcards' : 'Study flashcards',
      href: flashcardLink(deck), done: cardsDone, lockedDetail: 'Finish this reviewer to unlock.',
      detail: rated + ' of ' + deck.cards.length + ' cards reviewed' },
    { kind: 'quiz', title: lesson.title, action: 'Take quiz', href: '#lesson/' + lesson.id, done: quizDone,
      lockedDetail: 'Review all flashcards for this topic to unlock.',
      detail: assessmentQuestions(lesson).length + ' questions' },
  ];
}

function moduleProgress(module, completed, reviewed, last, unlocked, lockedDetail) {
  const topics = module.lessons.map((lesson) => ({ lesson, steps: topicProgress(module, lesson, completed, reviewed, last) }));
  const steps = topics.flatMap((topic) => topic.steps);
  let canOpen = unlocked;
  for (const { steps: topicSteps } of topics) {
    const topicUnlocked = canOpen;
    for (const step of topicSteps) {
      step.unlocked = canOpen;
      if (!unlocked) step.lockedDetail = lockedDetail;
      else if (!topicUnlocked) step.lockedDetail = 'Finish the previous topic’s quiz to unlock.';
      canOpen = canOpen && step.done;
    }
  }
  const next = steps.find((step) => step.unlocked && !step.done);
  const done = steps.filter((step) => step.done).length;
  const started = done > 0 || topics.some(({ lesson }) => lesson.id === last.reviewer);
  return { module, topics, unlocked, lockedDetail, total: steps.length, done, started, next };
}

export function learningProgress(completed, reviewed, last = {}) {
  const examsByStop = new Map(mockExams.map((exam) => [exam.modules.at(-1).id, exam]));
  const entries = [];
  let unlocked = true;
  let lockedDetail = '';
  for (const module of modules) {
    const entry = moduleProgress(module, completed, reviewed, last, unlocked, lockedDetail);
    entries.push(entry);
    unlocked = entry.unlocked && entry.done === entry.total;
    lockedDetail = `Finish Module ${module.number} to unlock.`;

    const exam = examsByStop.get(module.id);
    if (!exam) continue;
    const done = Number(mockExamComplete(exam));
    const next = unlocked && !done ? { title: exam.title, href: mockExamLink(exam), action: 'Open mock test' } : null;
    entries.push({ exam, unlocked, lockedDetail, total: 1, done, next });
    unlocked = unlocked && Boolean(done);
    lockedDetail = `Submit ${exam.title} to unlock.`;
  }
  const current = entries.find(({ next }) => next);
  const total = entries.reduce((sum, entry) => sum + entry.total, 0);
  const done = entries.reduce((sum, entry) => sum + entry.done, 0);
  return { entries, current, total, done };
}

export function remainingLabel({ total, done }) {
  const remaining = total - done;
  return remaining === 0 ? 'Module complete' : remaining + (remaining === 1 ? ' step left' : ' steps left');
}
