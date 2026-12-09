import { subjects } from './lessons.js';
import { getMockExam } from './practice/mock-exams.js';
import { readProgressValue as read, writeProgressValue as write } from './progress-storage.js';

export const studyKeys = {
  plan: 'bito.topcit.study-plan',
  days: 'bito.topcit.study-days',
  resume: 'bito.topcit.resume-lesson',
  reviews: 'bito.topcit.completed-reviewers',
};
const subjectById = new Map(subjects.map((module) => [module.id, module]));
const reviewerIds = new Set(subjects.flatMap(({ id, lessons }) => [id, ...lessons.map((lesson) => lesson.id)]));
export const mockTestKind = 'mock-test';

export function isMockTest(session) {
  return session.kind === mockTestKind;
}

export const studyStepLabels = { reviewer: 'Reviewer', flashcards: 'Flashcards', quiz: 'Quiz' };

function studySteps(module, keys) {
  return module.lessons.flatMap((lesson) => Object.entries(studyStepLabels)
    .map(([kind, label]) => ({ key: kind + '/' + lesson.id, title: lesson.title, label })))
    .filter(({ key }) => keys.includes(key));
}

export function describeStudySession(session) {
  if (isMockTest(session)) {
    const exam = getMockExam(session.examId ?? 'final');
    return { title: exam.title, exam, steps: [] };
  }
  const module = subjectById.get(session.subject);
  return { title: module.title, module, steps: studySteps(module, Array.isArray(session.steps) ? session.steps : []) };
}

const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

export function sessionTime({ date, time }) {
  return timeLabel.format(new Date(date + 'T' + time));
}

export function sessionSlot({ date, time }) {
  return date + 'T' + time;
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
  return sessions.filter((session) => sessionSlot(session) >= threshold)
    .sort((a, b) => sessionSlot(a).localeCompare(sessionSlot(b)));
}

export function canBookSession(session, now = new Date()) {
  return validDay(session.date) && validTime(session.time) && upcoming([session], now).length > 0;
}

export function readStudyPlan() {
  const saved = read(studyKeys.plan);
  return {
    sessions: Array.isArray(saved) ? saved.filter((session) => session && typeof session.id === 'string' && /^[\w-]{1,100}$/.test(session.id)
      && (isMockTest(session) ? (!session.examId || getMockExam(session.examId)) : (!session.kind && subjectById.has(session.subject)))
      && validDay(session.date) && validTime(session.time)) : [],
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
