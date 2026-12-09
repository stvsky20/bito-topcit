import { canBookSession, dayKey, describeStudySession, isMockTest, mockTestKind, sessionSlot, sessionTime, studyStepLabels, upcoming } from './study-plan.js';

export const blockMinutes = 30;

export function courseScheduleSteps({ entries }) {
  return entries.flatMap(({ module, exam, topics, done, unlocked }) => {
    if (exam) return [{ key: 'exam/' + exam.id, exam, done, unlocked, title: exam.title, kind: mockTestKind }];
    return topics.flatMap(({ lesson, steps }) => steps.map(({ kind, title, done, unlocked, href }) => ({
      key: kind + '/' + lesson.id, module, title, kind, label: studyStepLabels[kind], done, unlocked, href,
    })));
  });
}

export function bookingKeys(session) {
  return isMockTest(session) ? ['exam/' + (session.examId ?? 'final')]
    : describeStudySession(session).steps.map(({ key }) => key);
}

function bookingsByStep(plan, now) {
  const booked = new Map();
  for (const session of upcoming(plan, now)) {
    for (const key of bookingKeys(session)) if (!booked.has(key)) booked.set(key, session);
  }
  return booked;
}

export function nextStudyBlock(course, plan, requestedExamId, now) {
  const booked = bookingsByStep(plan, now);
  const requested = course.find(({ exam }) => exam && exam.id === requestedExamId);
  if (requested && booked.has(requested.key)) return { message: 'This mock test is already on your calendar.' };
  if (requested?.done && requested.unlocked) return { step: requested };

  const unfinished = course.filter((step) => !step.done);
  const step = unfinished.find(({ key }) => !booked.has(key));
  if (!step) return { message: unfinished.length ? 'Your remaining course activities are planned.' : 'Course complete!' };
  return {
    step,
    message: requested && requested !== step ? 'Plan the earlier activities to reach ' + requested.exam.title + '.' : '',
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

export function bookingTimeLabel(slot) {
  return dateLabel.format(new Date(sessionSlot(slot))) + ' at ' + sessionTime(slot);
}

export function placementRules(course, plan, keys, now = new Date()) {
  let earliest;
  let latest;
  let missing = false;
  const relevant = course.filter(({ key, done }) => !done || keys.includes(key));
  const first = relevant.findIndex(({ key, done }) => keys.includes(key) && !done);
  if (first >= 0) {
    const booked = bookingsByStep(plan, now);
    for (const step of relevant.slice(0, first)) {
      if (step.done) continue;
      const earlier = booked.get(step.key);
      if (!earlier) {
        missing = true;
        break;
      }
      const after = shiftSlot(earlier, blockMinutes);
      if (!earliest || sessionSlot(after) > sessionSlot(earliest)) earliest = after;
    }
    for (const step of relevant.slice(first + 1)) {
      if (step.done || keys.includes(step.key)) continue;
      const later = booked.get(step.key);
      if (later && (!latest || sessionSlot(later) < sessionSlot(latest))) latest = later;
    }
  }

  const ends = plan.map((session) => shiftSlot(session, blockMinutes));
  const intervals = plan.map((session, index) => [sessionSlot(session), sessionSlot(ends[index])]);
  const current = { date: dayKey(now), time: [now.getHours(), now.getMinutes()].map((value) => String(value).padStart(2, '0')).join(':') };
  function boundaryTimes(day) {
    return [current, earliest, ...ends].filter((slot) => slot?.date === day).map(({ time }) => time);
  }
  function issue(slot) {
    if (!canBookSession(slot, now)) return 'Choose a time in the future.';
    if (missing) return 'Plan the earlier course activities first.';
    const start = sessionSlot(slot);
    const end = sessionSlot(shiftSlot(slot, blockMinutes));
    if (earliest && start < sessionSlot(earliest)) return 'Choose a time after the earlier activities finish. Earliest start is ' + bookingTimeLabel(earliest) + '.';
    if (latest && end > sessionSlot(latest)) return 'Choose a time before the later activities on ' + bookingTimeLabel(latest) + '.';
    const collision = intervals.some(([from, until]) => from < end && until > start);
    return collision ? 'This block overlaps another booking. Try a different time.' : '';
  }
  return { earliest, latest, missing, issue, boundaryTimes };
}

export function scheduledStep(step, slot) {
  return {
    id: crypto.randomUUID(),
    ...slot,
    ...(step.exam ? { kind: mockTestKind, examId: step.exam.id }
      : { subject: step.module.id, steps: [step.key] }),
  };
}
