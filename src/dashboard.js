import streakArt from './assets/streak.svg?raw';
import { cartridge, illustration, mockTestIcon } from './artwork.js';
import { subjects } from './lessons.js';
import { dateFor, dayKey, isMockTest, mockTestKind, offsetDay, readStudyPlan, reviewedModules, saveStudyPlan, streakLength, studyDays, upcoming } from './study-plan.js';
import { showStudyMonth, studyScheduleMarkup, suggestedStudyDate } from './study-calendar.js';

const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' });
const month = new Intl.DateTimeFormat('en', { month: 'short' });
const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });
const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

function sessionTime({ date, time }) {
  return timeLabel.format(new Date(date + 'T' + time));
}

function renderContinue({ module, lesson }, completed) {
  const done = module.lessons.filter(({ id }) => completed.has(id)).length;
  const needsReview = !reviewedModules().has(module.id) && !completed.has(lesson.id);
  const title = needsReview ? module.title + ' reviewer' : lesson.title;
  const primary = needsReview ? 'Read reviewer' : completed.has(lesson.id) ? 'Practice again' : 'Take quiz';
  const link = needsReview ? '#reviewer/' + module.id : '#lesson/' + lesson.id;
  return `
    <section class="dash-panel continue-card" aria-labelledby="continue-heading">
      <div class="continue-copy">
        <h2 id="continue-heading" class="eyebrow">Continue learning</h2>
        <p class="continue-subject">${module.title}</p>
        <h3>${title}</h3>
        <div class="continue-progress">
          <progress class="meter" aria-label="${module.title} completion" max="${module.lessons.length}" value="${done}"></progress>
          <p>${done} of ${module.lessons.length} complete</p>
        </div>
        <div class="mode-actions">
          <a class="button primary dash-cta" href="${link}">${primary}</a>
          <a class="button secondary" href="#flashcards/${module.id}">Review flashcards</a>
        </div>
      </div>
      ${illustration('welcome')}
    </section>`;
}

function renderUpcoming(sessions) {
  const studies = sessions.filter((session) => !isMockTest(session)).slice(0, 3);
  const mocks = sessions.filter(isMockTest).slice(0, 3);
  const visible = new Set([...studies, ...mocks]);
  const items = sessions.filter((session) => visible.has(session)).map((session) => {
    const date = dateFor(session.date);
    const dateChip = `
      <time datetime="${session.date}T${session.time}" class="session-date" aria-label="${fullDate.format(date)}">
        <span>${month.format(date)}</span><strong>${date.getDate()}</strong>
      </time>`;
    const when = `<p>${weekday.format(date)}, ${sessionTime(session)}</p>`;
    if (isMockTest(session)) {
      return `<li>
        <a class="upcoming-item upcoming-mock" href="#mock-test/${session.id}">
          ${dateChip}
          ${mockTestIcon}
          <div><strong>Mock test</strong>${when}</div>
          <span class="upcoming-mock-arrow" aria-hidden="true">→</span>
        </a>
      </li>`;
    }
    return `<li class="upcoming-item">
      ${dateChip}
      <div><strong>${subjectById.get(session.subject).title}</strong>${when}</div>
    </li>`;
  }).join('');
  return `<section class="dash-panel upcoming-card" aria-labelledby="upcoming-heading">
    <h2 id="upcoming-heading">Upcoming studies</h2>
    ${items ? `<ul class="upcoming-list">${items}</ul>` : '<p class="dashboard-muted">Planned study sessions and mock tests will appear here.</p>'}
  </section>`;
}

function renderStreak(now, days) {
  const today = dayKey(now);
  const streak = streakLength(days, now);
  const practiced = days.has(today);
  const recentDays = Array.from({ length: 7 }, (_, index) => offsetDay(now, index - 6)).map((date) => {
    const key = dayKey(date);
    const done = days.has(key);
    const current = key === today;
    return `<li data-done="${done}">
      <time datetime="${key}"${current ? ' aria-current="date"' : ''}>
        <span class="sr-only">${fullDate.format(date)}, ${done ? 'studied' : 'no study completed'}</span>
        <span class="streak-segment" aria-hidden="true"></span>
        <span class="streak-day-label" aria-hidden="true">${current ? 'Today' : weekday.format(date)}</span>
      </time>
    </li>`;
  }).join('');
  const message = practiced ? 'You studied today.' : streak > 0 ? 'Study today to keep it going.' : 'Finish a quiz or flashcard review to start.';

  return `<section class="dash-panel streak-card" aria-labelledby="streak-heading" data-active="${streak > 0}">
    <div class="streak-heading">
      <div class="streak-copy">
        <h2 id="streak-heading">Study streak</h2>
        <p class="streak-value"><strong>${streak}</strong> <span>${streak === 1 ? 'day' : 'days'}</span></p>
        <p class="streak-message">${message}</p>
      </div>
      <div class="streak-flame-tile" aria-hidden="true">${streakArt}</div>
    </div>
    <div class="streak-history">
      <p id="streak-history-label">Last 7 days</p>
      <ol class="streak-days" role="list" aria-labelledby="streak-history-label">${recentDays}</ol>
    </div>
  </section>`;
}

function renderKnowledge(completed) {
  const subjectsMarkup = subjects.map((subject) => {
    const count = subject.lessons.filter(({ id }) => completed.has(id)).length;
    const total = subject.lessons.length;
    const state = count === total ? 'completed' : 'available';
    return `<li>
      <a class="module-card" href="#module/${subject.id}">
        ${cartridge(subject, state)}
        <div class="module-copy">
          <p class="eyebrow module-number">Module ${subject.number}</p>
          <h3>${subject.title}</h3>
          <p>${subject.description}</p>
          <span class="module-progress">${count} of ${total} ${total === 1 ? 'quiz' : 'quizzes'} complete</span>
        </div>
      </a>
    </li>`;
  }).join('');
  return `<section class="knowledge-section" aria-labelledby="knowledge-zone">
    <h2 id="knowledge-zone" tabindex="-1">Knowledge zone</h2>
    <ol class="module-list" role="list">${subjectsMarkup}</ol>
  </section>`;
}

export function dashboardMarkup(next, completed, now = new Date()) {
  const { sessions, starter } = readStudyPlan(now);
  const future = upcoming(sessions, now);
  const studied = studyDays();
  return `<div class="dashboard">
    <div class="dashboard-heading">
      <h1 id="screen-heading" tabindex="-1">Study dashboard</h1>
      <time datetime="${dayKey(now)}">${fullDate.format(now)}</time>
    </div>
    <div class="dashboard-grid">
      ${renderContinue(next, completed)}
      ${renderStreak(now, studied)}
      ${studyScheduleMarkup(now, future, starter, studied)}
      ${renderUpcoming(future)}
    </div>
    ${renderKnowledge(completed)}
  </div>`;
}

export function connectStudyPlanner(refresh) {
  const dialog = document.querySelector('#planner');
  const form = document.querySelector('#study-form');
  const date = form.elements.namedItem('date');
  const time = form.elements.namedItem('time');
  const subject = form.elements.namedItem('subject');
  const activity = form.elements.namedItem('activity');
  const subjectField = form.querySelector('[data-planner-subject]');
  const submit = form.querySelector('[type="submit"]');
  const sessions = document.querySelector('#planner-sessions');
  const status = document.querySelector('#planner-status');
  let openerId;

  subject.innerHTML = subjects.map(({ id, title }) => `<option value="${id}">${title}</option>`).join('');

  function setActivity() {
    const mock = activity.value === mockTestKind;
    subjectField.hidden = mock;
    subject.disabled = mock;
    submit.textContent = mock ? 'Schedule mock test' : 'Add session';
  }

  function renderSessions() {
    const plan = upcoming(readStudyPlan().sessions);
    sessions.innerHTML = plan.length ? plan.map((session) => {
      const mock = isMockTest(session);
      const label = mock ? 'Mock test' : subjectById.get(session.subject).title;
      const formattedDate = shortDate.format(dateFor(session.date));
      const formattedTime = sessionTime(session);
      return `<li${mock ? ' class="planner-mock"' : ''}>
        <span><strong>${label}</strong><span>${formattedDate}, ${formattedTime}</span></span>
        <button type="button" class="button secondary" data-remove-session="${session.id}"
          aria-label="Remove ${label} on ${formattedDate} at ${formattedTime}">Remove</button>
      </li>`;
    }).join('') : '<li>No upcoming activities.</li>';
  }

  document.querySelector('#main').addEventListener('click', ({ target }) => {
    const opener = target.closest('[data-open-planner]');
    if (!opener) return;
    openerId = opener.id;
    form.reset();
    activity.value = opener.dataset.openPlanner === mockTestKind ? mockTestKind : 'study';
    setActivity();
    time.setCustomValidity('');
    date.min = dayKey();
    date.value = dayKey(suggestedStudyDate());
    time.value = '19:00';
    status.textContent = '';
    renderSessions();
    dialog.showModal();
    document.querySelector('#planner-heading').focus();
  });

  activity.addEventListener('change', setActivity);
  form.addEventListener('input', () => time.setCustomValidity(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const plan = readStudyPlan().sessions;
    const mock = activity.value === mockTestKind;
    if (!mock && !subjectById.has(subject.value)) return;
    const id = globalThis.crypto?.randomUUID?.() ?? 'session-' + Date.now().toString(36);
    const session = {
      id, date: date.value, time: time.value,
      ...(mock ? { kind: mockTestKind } : { subject: subject.value }),
    };
    if (!upcoming([session]).length) {
      time.setCustomValidity('Choose a date and time in the future.');
      time.reportValidity();
      return;
    }
    const duplicate = plan.some((item) => item.date === session.date && item.time === session.time
      && (mock ? isMockTest(item) : item.subject === session.subject));
    if (duplicate) {
      time.setCustomValidity(mock ? 'A mock test is already scheduled at this time.' : 'That subject is already scheduled at this time.');
      time.reportValidity();
      return;
    }
    saveStudyPlan([...plan, session]);
    showStudyMonth(dateFor(session.date));
    renderSessions();
    refresh();
    status.textContent = mock ? 'Mock test scheduled.' : 'Study session added.';
  });

  sessions.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-remove-session]');
    if (!button) return;
    const plan = readStudyPlan().sessions;
    const removed = plan.find(({ id }) => id === button.dataset.removeSession);
    if (!removed) return;
    saveStudyPlan(plan.filter(({ id }) => id !== removed.id));
    time.setCustomValidity('');
    renderSessions();
    refresh();
    document.querySelector('#planner-sessions-heading').focus();
    status.textContent = isMockTest(removed) ? 'Mock test removed.' : 'Study session removed.';
  });

  document.querySelector('[data-plan-close]').addEventListener('click', () => dialog.close());
  document.querySelector('#planner-sessions-heading').tabIndex = -1;
  dialog.addEventListener('close', () => document.getElementById(openerId)?.focus());
}
