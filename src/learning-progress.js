import { modules } from './lessons.js';

export function percentComplete(done, total) {
  return Math.round(done * 100 / total);
}

export function moduleProgress(module, completed, reviewed, last = {}) {
  const reviewerDone = reviewed.has(module.id);
  const pending = module.lessons.filter(({ id }) => !completed.has(id));
  const pendingQuiz = pending.find(({ id }) => id === last.quiz) ?? pending[0];
  const total = 1 + module.lessons.length;
  const done = module.lessons.length - pending.length + Number(reviewerDone);
  const next = !reviewerDone ? {
    title: 'Module reviewer',
    href: '#reviewer/' + module.id,
    action: last.reviewer === module.id ? 'Continue reviewer' : 'Read reviewer',
  } : pendingQuiz ? {
    title: pendingQuiz.title,
    href: '#lesson/' + pendingQuiz.id,
    action: 'Take quiz',
  } : null;
  return { module, reviewerDone, pending, total, done, next };
}

export function learningProgress(completed, reviewed, last) {
  const entries = modules.map((module) => moduleProgress(module, completed, reviewed, last));
  const recent = entries.find(({ module }) => module.id === last.reviewer
    || module.lessons.some(({ id }) => id === last.quiz));
  const current = recent?.next ? recent : entries.find(({ next }) => next);
  const total = entries.reduce((sum, entry) => sum + entry.total, 0);
  const done = entries.reduce((sum, entry) => sum + entry.done, 0);
  return { entries, current, total, done };
}

export function remainingLabel({ reviewerDone, pending }) {
  const quizzes = pending.length === 1 ? '1 quiz' : pending.length + ' quizzes';
  if (!reviewerDone) return pending.length ? 'Reviewer + ' + quizzes + ' left' : 'Reviewer left';
  return pending.length ? quizzes + ' left' : 'Module complete';
}
