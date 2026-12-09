import { canBookSession, dayKey, describeStudySession, isMockTest, mockTestKind, sessionSlot, sessionTime, studyStepLabels, upcoming } from './study-plan.js';

export const blockMinutes = 30;

export function courseScheduleSteps({ entries }) {
  return entries.flatMap(({ module, exam, topics, done, unlocked }) => {
    if (exam) return [{ key: 'exam/' + exam.id, exam, done, unlocked, title: exam.title, kind: mockTestKind }];
    return topics.flatMap(({ lesson, steps }) => steps.map(({ kind, title, done, unlocked, href }) => ({
      key: kind + '/' + lesson.id, module, topicId: lesson.id, title, kind, label: studyStepLabels[kind], done, unlocked, href,
    })));
  });
}

export function bookingKeys(session) {
  return isMockTest(session) ? ['exam/' + (session.examId ?? 'final')]
    : describeStudySession(session).steps.map(({ key }) => key);
}

function bookingsByStep(plan) {
  const booked = new Map();
  for (const session of upcoming(plan)) {
    for (const key of bookingKeys(session)) if (!booked.has(key)) booked.set(key, session);
  }
  return booked;
}

export function nextStudyBlock(course, plan, requestedExamId) {
  const booked = bookingsByStep(plan);
  const requested = course.find(({ exam }) => exam && exam.id === requestedExamId);
  if (requested && booked.has(requested.key)) return { steps: [], message: 'This mock test is already on your calendar.' };
  if (requested?.done && requested.unlocked) return { steps: [requested] };

  const unfinished = course.filter((step) => !step.done);
  const start = unfinished.findIndex(({ key }) => !booked.has(key));
  if (start < 0) return { steps: [], message: unfinished.length ? 'Your remaining course activities are planned.' : 'Course complete!' };
  const future = unfinished.slice(start);
  const next = future[0];
  const limit = future.findIndex(({ key, module }) => booked.has(key) || module !== next.module);
  return {
    steps: next.exam ? [next] : future.slice(0, limit < 0 ? future.length : limit),
    message: requested && requested !== next ? 'Plan the earlier activities to reach ' + requested.exam.title + '.' : '',
  };
}

export function shiftSlot(slot, minutes) {
  const date = new Date(sessionSlot(slot));
  date.setMinutes(date.getMinutes() + minutes);
  const time = [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
  return { date: dayKey(date), time };
}

export function slotMinutes({ time }) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' });

function dateAndTime(slot) {
  return dateLabel.format(new Date(sessionSlot(slot))) + ' at ' + sessionTime(slot);
}

export function placementIssue(course, plan, keys, slots) {
  if (!slots.every(canBookSession)) return 'Choose a time in the future.';
  if (slots.some((slot) => slot.date !== slots[0].date)) return 'Choose an earlier time to fit this group on one day.';

  const start = sessionSlot(slots[0]);
  const end = sessionSlot(shiftSlot(slots.at(-1), blockMinutes));
  const relevant = course.filter(({ key, done }) => !done || keys.includes(key));
  const first = relevant.findIndex(({ key, done }) => keys.includes(key) && !done);
  if (first >= 0) {
    const booked = bookingsByStep(plan);
    for (const step of relevant.slice(0, first)) {
      if (step.done) continue;
      const earlier = booked.get(step.key);
      if (!earlier) return 'Plan the earlier course activities first.';
      const after = shiftSlot(earlier, blockMinutes);
      if (sessionSlot(after) > start) return 'Choose a time after the earlier activities finish on ' + dateAndTime(after) + '.';
    }
    for (const step of relevant.slice(first + 1)) {
      if (step.done || keys.includes(step.key)) continue;
      const later = booked.get(step.key);
      if (later && sessionSlot(later) < end) return 'Choose a time before the later activities on ' + dateAndTime(later) + '.';
    }
  }

  const collision = plan.some((session) => sessionSlot(session) < end && sessionSlot(shiftSlot(session, blockMinutes)) > start);
  return collision ? 'This block overlaps another booking. Try a different time.' : '';
}

export function scheduledStep(step, slot) {
  return {
    id: crypto.randomUUID(),
    ...slot,
    ...(step.exam ? { kind: mockTestKind, examId: step.exam.id }
      : { subject: step.module.id, steps: [step.key] }),
  };
}
