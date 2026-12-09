import streakArt from './assets/streak.svg?raw';
import { cartridge, illustration, mockTestIcon } from './artwork.js';
import { subjects } from './lessons.js';
import { dateFor, dayKey, isMockTest, mockTestKind, offsetDay, readStudyPlan, saveStudyPlan, streakLength, studyDays, upcoming } from './study-plan.js';
import { showStudyMonth, studyScheduleMarkup, suggestedStudyDate } from './study-calendar.js';
import { percentComplete, remainingLabel } from './learning-progress.js';

const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' });
const month = new Intl.DateTimeFormat('en', { month: 'short' });
const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });
const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

function sessionTime({ date, time }) {
  return timeLabel.format(new Date(date + 'T' + time));
}

function renderContinue(current) {
  const { module, next, total, done } = current ?? {};
  const title = next?.title ?? 'All modules complete';
  return `
    <section class="dash-panel continue-card" aria-labelledby="continue-heading">
      <div class="continue-copy">
        <h2 id="continue-heading" class="eyebrow">Continue learning</h2>
        ${module ? `<p class="continue-subject">${module.title}</p>` : ''}
        <h3>${title}</h3>
        ${module ? `<div class="continue-progress">
          <progress class="meter" aria-label="${module.title} progress" max="${total}" value="${done}"></progress>
          <p>${percentComplete(done, total)}% complete · ${remainingLabel(current)}</p>
        </div>` : ''}
        <div class="mode-actions">
          <a class="button primary dash-cta" href="${next?.href ?? '#mock-test'}">${next?.action ?? 'Take mock test'}</a>
          <a class="button secondary" href="#flashcards${module ? '/' + module.id : ''}">Review flashcards</a>
        </div>
      </div>
      ${illustration(module ? 'welcome' : 'celebrate')}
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

function knowledgeMarker(module, state) {
  const badge = state === 'complete' ? '✓' : state === 'next' ? 'Next' : '';
  return `<span class="knowledge-marker" data-marker="${state}" aria-hidden="true">
    ${cartridge(module, 'available')}
    ${badge ? `<span class="knowledge-marker-tag">${badge}</span>` : ''}
  </span>`;
}

function renderKnowledge({ entries, current, total, done }) {
  const route = [55, 104, 127, 86, 39, 70, 121];
  const midpoint = (a, b) => (a + b) / 2;
  const stops = entries.map((entry, index) => {
    const { module, done, total } = entry;
    const next = current === entry;
    const complete = done === total;
    const x = route[index];
    const start = index ? `M${midpoint(route[index - 1], x)} 0 Q${x} 25 ${x} 50` : `M${x} 50`;
    const end = index + 1 < entries.length ? ` Q${x} 75 ${midpoint(x, route[index + 1])} 100` : '';
    return `<li class="knowledge-stop" data-module="${module.id}" style="--stop-position:${x / 1.6}%">
      <svg class="knowledge-trail" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="${start}${end}" vector-effect="non-scaling-stroke"/>
      </svg>
      <a class="knowledge-stop-link" data-knowledge-state="${complete ? 'complete' : next ? 'next' : 'upcoming'}"
        ${next ? 'aria-current="step"' : ''} href="#module/${module.id}">
        <div class="knowledge-stop-art">${knowledgeMarker(module, complete ? 'complete' : next ? 'next' : 'upcoming')}</div>
        <div class="knowledge-stop-copy">
          <p class="eyebrow module-number">Module ${module.number}</p>
          <h3>${module.title}</h3>
          <p>${module.description}</p>
          <div class="knowledge-module-progress">
            <span>${remainingLabel(entry)}</span>
            <strong>${percentComplete(done, total)}%</strong>
          </div>
          <progress class="meter" aria-label="${module.title} progress" value="${done}" max="${total}"></progress>
        </div>
      </a>
    </li>`;
  }).join('');

  const next = current?.next;
  return `<section class="knowledge-section" aria-labelledby="knowledge-zone">
    <h2 id="knowledge-zone" tabindex="-1">Knowledge zone</h2>
    <div class="knowledge-summary">
      <div class="knowledge-overall">
        <p><strong>${percentComplete(done, total)}%</strong> Course complete</p>
        <progress class="meter" aria-label="Overall course progress" value="${done}" max="${total}"></progress>
        <p>${done} of ${total} reviewers and quizzes complete</p>
      </div>
      <section class="knowledge-next" ${current ? `data-module="${current.module.id}"` : ''} aria-labelledby="knowledge-next-heading">
        ${current ? knowledgeMarker(current.module, 'next') : illustration('celebrate')}
        <div class="knowledge-next-copy">
          <h3 id="knowledge-next-heading">${current ? current.module.title : 'All modules complete'}</h3>
          <p>${next?.title ?? 'Put all seven modules together in a mock test.'}</p>
          <a class="button primary" href="${next?.href ?? '#mock-test'}">${next?.action ?? 'Take mock test'}</a>
        </div>
      </section>
    </div>
    <ol class="knowledge-map" role="list" aria-label="TOPCIT module sequence">${stops}</ol>
  </section>`;
}

export function dashboardMarkup(progress, now = new Date()) {
  const { sessions, starter } = readStudyPlan(now);
  const future = upcoming(sessions, now);
  const studied = studyDays();
  return `<div class="dashboard">
    <div class="dashboard-heading">
      <h1 id="screen-heading" tabindex="-1">Study dashboard</h1>
      <time datetime="${dayKey(now)}">${fullDate.format(now)}</time>
    </div>
    <div class="dashboard-grid">
      ${renderContinue(progress.current)}
      ${renderStreak(now, studied)}
      ${studyScheduleMarkup(now, future, starter, studied)}
      ${renderUpcoming(future)}
    </div>
    ${renderKnowledge(progress)}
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
