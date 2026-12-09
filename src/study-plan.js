import { subjects } from './lessons.js';
import { getMockExam } from './practice/mock-exams.js';
import { readProgressValue as read, writeProgressValue as write } from './progress-storage.js';

export const studyKeys = {
  plan: 'bito.topcit.study-plan',
  days: 'bito.topcit.study-days',
  resume: 'bito.topcit.resume-lesson',
  reviews: 'bito.topcit.completed-reviewers',
};
const subjectIds = new Set(subjects.map(({ id }) => id));
const reviewerIds = new Set(subjects.flatMap(({ id, lessons }) => [id, ...lessons.map((lesson) => lesson.id)]));
export const mockTestKind = 'mock-test';

export function isMockTest(session) {
  return session.kind === mockTestKind;
}

export function dayKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
}

export function dateFor(key) {
  return new Date(key + 'T12:00:00');
}

export function offsetDay(date, offset) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12);
}

function validDay(key) {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && dayKey(dateFor(key)) === key;
}

function validTime(time) {
  return typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

export function upcoming(sessions, now = new Date()) {
  const minute = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
  const threshold = dayKey(now) + 'T' + minute;
  return sessions.filter(({ date, time }) => date + 'T' + time >= threshold)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export function readStudyPlan(now = new Date()) {
  const saved = read(studyKeys.plan);
  if (Array.isArray(saved)) {
    return {
      starter: false,
      sessions: saved.filter((session) => session && typeof session.id === 'string' && /^[\w-]{1,100}$/.test(session.id)
        && (isMockTest(session) ? (!session.examId || getMockExam(session.examId)) : (!session.kind && subjectIds.has(session.subject)))
        && validDay(session.date) && validTime(session.time)),
    };
  }

  return {
    starter: true,
    sessions: [
      { id: 'starter-software', subject: 'software-development', date: dayKey(offsetDay(now, 1)), time: '19:00' },
      { id: 'starter-data', subject: 'data-management', date: dayKey(offsetDay(now, 3)), time: '19:00' },
      { id: 'starter-review', subject: 'software-development', date: dayKey(offsetDay(now, 5)), time: '10:00' },
    ],
  };
}

export function saveStudyPlan(sessions) {
  write(studyKeys.plan, sessions);
}

export function completeScheduledMockTest(id) {
  const { sessions } = readStudyPlan();
  const remaining = sessions.filter((session) => !isMockTest(session) || session.id !== id);
  if (remaining.length !== sessions.length) saveStudyPlan(remaining);
}

export function completedReviewers() {
  const saved = read(studyKeys.reviews);
  return new Set(Array.isArray(saved) ? saved.filter((id) => reviewerIds.has(id)) : []);
}

export function completeReviewer(id) {
  if (!reviewerIds.has(id)) return;
  const reviewed = completedReviewers();
  reviewed.add(id);
  write(studyKeys.reviews, [...reviewed]);
}

export function rememberLesson(id) {
  write(studyKeys.resume, id);
}

export function rememberReviewer(id) {
  write(studyKeys.resume, { reviewer: id });
}

export function rememberFlashcards(id) {
  write(studyKeys.resume, { flashcards: id });
}

export function lastLearningActivity() {
  const saved = read(studyKeys.resume);
  if (typeof saved === 'string') return { quiz: saved };
  return { reviewer: saved?.reviewer, flashcards: saved?.flashcards };
}

export function studyDays() {
  const saved = read(studyKeys.days);
  return new Set(Array.isArray(saved) ? saved.filter(validDay) : []);
}

export function recordStudyDay(now = new Date()) {
  const days = studyDays();
  days.add(dayKey(now));
  write(studyKeys.days, [...days]);
}

export function streakLength(days, now = new Date()) {
  let date = days.has(dayKey(now)) ? now : offsetDay(now, -1);
  let length = 0;
  while (days.has(dayKey(date))) {
    length += 1;
    date = offsetDay(date, -1);
  }
  return length;
}
