import { getMockExam } from './practice/mock-exams.js';
import { showStudyMonth, suggestedStudyDate } from './study-calendar.js';
import { canBookSession, dateFor, dayKey, describeStudySession, isMockTest, mockTestKind, readStudyPlan, saveStudyPlan, sessionSlot, sessionTime, studyStepLabels, upcoming } from './study-plan.js';

const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });

export function nextStudyBlock({ entries }, plan, requestedExamId) {
  const booked = new Map();
  for (const session of upcoming(plan)) {
    const keys = isMockTest(session) ? ['exam/' + (session.examId ?? 'final')]
      : describeStudySession(session).steps.map(({ key }) => key);
    for (const key of keys) if (!booked.has(key)) booked.set(key, session);
  }
  const course = entries.flatMap(({ module, exam, topics, done }) => {
    if (exam) return done ? [] : [{ key: 'exam/' + exam.id, exam }];
    return topics.flatMap(({ lesson, steps }) => steps.filter((step) => !step.done).map(({ kind, title }) => ({
      key: kind + '/' + lesson.id, module, topicId: lesson.id, title, label: studyStepLabels[kind],
    })));
  });
  const nextIndex = course.findIndex(({ key }) => !booked.has(key));
  const requested = entries.find(({ exam }) => exam?.id === requestedExamId && exam);
  if (requested && booked.has('exam/' + requested.exam.id)) return { steps: [], message: 'This mock test is already scheduled.' };
  if (requested?.done && requested.unlocked) return { steps: [{ key: 'exam/' + requested.exam.id, exam: requested.exam }] };
  if (nextIndex < 0) return { steps: [], message: course.length ? 'Your remaining course activities are already planned.' : 'You’ve completed the course.' };

  const next = course[nextIndex];
  const future = course.slice(nextIndex);
  const limit = future.findIndex(({ key, module }) => booked.has(key) || module !== next.module);
  const steps = next.exam ? [next] : future.slice(0, limit < 0 ? future.length : limit);
  const earlier = course.slice(0, nextIndex).map(({ key }) => booked.get(key)).sort((a, b) => sessionSlot(b).localeCompare(sessionSlot(a)));
  const later = future.map(({ key }) => booked.get(key)).filter(Boolean).sort((a, b) => sessionSlot(a).localeCompare(sessionSlot(b)));
  return {
    steps, earliest: earlier[0], latest: later[0], moduleEnd: !next.exam && future[steps.length]?.module !== next.module,
    message: requested && requested.exam !== next.exam ? 'Plan the earlier course activities to reach ' + requested.exam.title + '.' : '',
  };
}

function shiftSlot(session, minutes) {
  const date = new Date(sessionSlot(session));
  date.setMinutes(date.getMinutes() + minutes);
  const time = [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
  return { date: dayKey(date), time };
}

function suggestedSlot(block, plan, preferred) {
  const occupied = new Set(upcoming(plan).map(sessionSlot));
  const earliest = block.earliest ? sessionSlot(block.earliest) : '';
  const latest = block.latest ? sessionSlot(block.latest) : '';
  let slot = earliest && sessionSlot(preferred) <= earliest ? shiftSlot(block.earliest, 30) : preferred;
  if (latest && sessionSlot(slot) >= latest) {
    slot = shiftSlot(block.latest, -30);
    while (occupied.has(sessionSlot(slot))) slot = shiftSlot(slot, -30);
    if (sessionSlot(slot) <= earliest || !canBookSession(slot)) return preferred;
    return slot;
  }
  while (occupied.has(sessionSlot(slot))) slot = shiftSlot(slot, 30);
  return latest && sessionSlot(slot) >= latest ? preferred : slot;
}

function dateAndTime(session) {
  return shortDate.format(dateFor(session.date)) + ' at ' + sessionTime(session);
}

function bookingIssue(block, plan, slot) {
  if (!canBookSession(slot)) return 'Choose a date and time in the future.';
  const value = sessionSlot(slot);
  if (block.earliest && value <= sessionSlot(block.earliest)) return 'Choose a time after the earlier activities on ' + dateAndTime(block.earliest) + '.';
  if (block.latest && value >= sessionSlot(block.latest)) return 'Choose a time before the later activities on ' + dateAndTime(block.latest) + '.';
  if (plan.some((session) => sessionSlot(session) === value)) return 'This time is already booked. Choose another time.';
  return '';
}

export function connectStudyPlanner(getCourseProgress, refresh) {
  const dialog = document.querySelector('#planner');
  const form = document.querySelector('#study-form');
  const date = form.elements.namedItem('date');
  const time = form.elements.namedItem('time');
  const count = form.elements.namedItem('count');
  const submit = form.querySelector('[type="submit"]');
  const picker = form.querySelector('[data-planner-scope]');
  const suggestion = form.querySelector('[data-planner-suggestion]');
  const blockHeading = suggestion.querySelector('h3');
  const preview = suggestion.querySelector('ol');
  const hint = form.querySelector('[data-planner-hint]');
  const sessions = dialog.querySelector('#planner-sessions');
  const status = dialog.querySelector('#planner-status');
  let openerId;
  let requestedExamId;
  let previewedKeys = '';

  function render(selectDefault = false) {
    const plan = readStudyPlan().sessions;
    const block = nextStudyBlock(getCourseProgress(), plan, requestedExamId);
    const { steps } = block;
    const first = steps[0];
    const existing = Number(count.value);
    const defaultCount = steps.filter(({ topicId }) => topicId === first?.topicId).length;
    count.innerHTML = steps.map((step, index) => {
      const label = first.exam ? first.exam.title
        : index === 0 ? 'Next step'
        : index === steps.length - 1 && block.moduleEnd ? 'Rest of module · ' + (index + 1) + ' steps'
        : `${index + 1} steps through ${step.title} · ${step.label}`;
      return `<option value="${index + 1}">${label}</option>`;
    }).join('');
    count.value = String(selectDefault || existing < 1 || existing > steps.length ? defaultCount : existing);
    suggestion.hidden = !first;
    picker.hidden = steps.length < 2;
    blockHeading.textContent = first?.module?.title ?? first?.exam?.title ?? '';
    const selection = steps.slice(0, Number(count.value));
    previewedKeys = selection.map(({ key }) => key).join(',');
    preview.innerHTML = selection.map((step) => step.exam ? `<li>${step.exam.coverage} · ${step.exam.bank.size} questions</li>`
      : `<li><strong>${step.label}</strong> ${step.title}</li>`).join('');
    submit.textContent = first?.exam ? 'Schedule mock test' : 'Add session';
    const issue = first ? bookingIssue(block, plan, { date: date.value, time: time.value }) : '';
    hint.textContent = issue || block.message || 'Book earlier activities first to plan ahead. Finish those activities to unlock the next ones.';
    submit.disabled = !first || Boolean(issue);
    sessions.innerHTML = upcoming(plan).map((session) => {
      const { title, steps } = describeStudySession(session);
      return `<li><span><strong>${title}</strong><span>${dateAndTime(session)}${steps.length ? ' · ' + steps.length + ' steps' : ''}</span></span>
        <button type="button" class="button secondary" data-remove-session="${session.id}" aria-label="Remove ${title} on ${dateAndTime(session)}">Remove</button></li>`;
    }).join('') || '<li>No upcoming activities.</li>';
    return { plan, selection, issue };
  }

  function fillSlot(preferred) {
    const plan = readStudyPlan().sessions;
    const block = nextStudyBlock(getCourseProgress(), plan, requestedExamId);
    const slot = suggestedSlot(block, plan, preferred);
    date.min = dayKey();
    date.value = slot.date;
    time.value = slot.time;
  }

  document.querySelector('#main').addEventListener('click', ({ target }) => {
    const opener = target.closest('[data-open-planner]');
    if (!opener) return;
    openerId = opener.id;
    requestedExamId = getMockExam(opener.dataset.examId)?.id;
    fillSlot({ date: dayKey(suggestedStudyDate()), time: '19:00' });
    status.textContent = '';
    render(true);
    dialog.showModal();
    document.querySelector('#planner-heading').focus();
  });

  for (const input of [date, time, count]) input.addEventListener('change', () => render());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const confirmedKeys = previewedKeys;
    const { plan, selection, issue } = render();
    const first = selection[0];
    if (!first || issue) return;
    if (confirmedKeys !== previewedKeys) {
      status.textContent = 'Your course or schedule changed. Review the new suggestion before adding it.';
      return;
    }
    const session = {
      id: crypto.randomUUID(), date: date.value, time: time.value,
      ...(first.exam ? { kind: mockTestKind, examId: first.exam.id }
        : { subject: first.module.id, steps: selection.map(({ key }) => key) }),
    };
    saveStudyPlan([...plan, session]);
    showStudyMonth(dateFor(session.date));
    requestedExamId = undefined;
    fillSlot(shiftSlot(session, 30));
    render(true);
    refresh();
    status.textContent = first.exam ? 'Mock test scheduled.' : 'Study session added.';
    (picker.hidden ? date : count).focus();
  });

  sessions.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-remove-session]');
    if (!button) return;
    const plan = readStudyPlan().sessions;
    saveStudyPlan(plan.filter(({ id }) => id !== button.dataset.removeSession));
    render(true);
    refresh();
    status.textContent = 'Session removed. Check the next suggestion for any prerequisite gaps.';
    status.focus();
  });

  dialog.querySelector('[data-plan-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.getElementById(openerId)?.focus());
}
