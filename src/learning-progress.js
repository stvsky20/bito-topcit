import { flashcardLink, reviewedCardCount, topicFlashcardDecks } from './flashcards.js';
import { modules } from './lessons.js';
import { mockExamComplete, mockExamLink, mockExams } from './practice/mock-exams.js';

export function percentComplete(done, total) {
  return Math.round(done * 100 / total);
}

export function topicProgress(module, lesson, completed, reviewed, last = {}) {
  const quizDone = completed.has(lesson.id);
  const reviewerDone = quizDone || reviewed.has(lesson.id) || reviewed.has(module.id);
  const deck = topicFlashcardDecks.get(lesson.id);
  const rated = reviewedCardCount(deck);
  const cardsDone = quizDone || rated === deck.cards.length;

  return [
    { kind: 'reviewer', title: lesson.title, action: last.reviewer === lesson.id ? 'Continue reviewer' : 'Read reviewer',
      href: '#reviewer/' + lesson.id, done: reviewerDone, detail: 'Read the topic and try its checkpoints' },
    { kind: 'flashcards', title: lesson.title, action: last.flashcards === lesson.id ? 'Continue flashcards' : 'Study flashcards',
      href: flashcardLink(deck), done: cardsDone, prerequisite: reviewerDone, lockedDetail: 'Finish this reviewer to unlock',
      detail: rated + ' of ' + deck.cards.length + ' cards reviewed' },
    { kind: 'quiz', title: lesson.title, action: 'Take quiz', href: '#lesson/' + lesson.id, done: quizDone,
      prerequisite: reviewerDone && cardsDone, lockedDetail: reviewerDone ? 'Review all cards to unlock' : 'Finish the reviewer and flashcards to unlock',
      detail: lesson.questions.length + ' questions' },
  ];
}

export function moduleProgress(module, completed, reviewed, last = {}) {
  const topics = module.lessons.map((lesson) => ({ lesson, steps: topicProgress(module, lesson, completed, reviewed, last) }));
  const steps = topics.flatMap((topic) => topic.steps);
  const recent = topics.find(({ lesson }) => [last.reviewer, last.flashcards, last.quiz].includes(lesson.id));
  const next = recent?.steps.find(({ done }) => !done) ?? steps.find(({ done }) => !done);
  return { module, topics, total: steps.length, done: steps.filter(({ done }) => done).length, next };
}

export function learningProgress(completed, reviewed, last) {
  const moduleEntries = modules.map((module) => moduleProgress(module, completed, reviewed, last));
  const examsByStop = new Map(mockExams.map((exam) => [exam.modules.at(-1).id, exam]));
  const entries = moduleEntries.flatMap((entry) => {
    const exam = examsByStop.get(entry.module.id);
    if (!exam) return [entry];
    const done = Number(mockExamComplete(exam));
    const next = done ? null : { title: exam.title, href: mockExamLink(exam), action: 'Open mock test' };
    return [entry, { exam, total: 1, done, next }];
  });
  const recent = moduleEntries.find(({ module }) => module.id === last.reviewer
    || module.lessons.some(({ id }) => [last.reviewer, last.flashcards, last.quiz].includes(id)));
  const current = recent?.next ? recent : entries.find(({ next }) => next);
  const total = entries.reduce((sum, entry) => sum + entry.total, 0);
  const done = entries.reduce((sum, entry) => sum + entry.done, 0);
  return { entries, current, total, done };
}

export function remainingLabel({ total, done }) {
  const remaining = total - done;
  return remaining === 0 ? 'Module complete' : remaining + (remaining === 1 ? ' step left' : ' steps left');
}
