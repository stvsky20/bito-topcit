import streakArt from './assets/streak.svg?raw';
import { cartridge, illustration } from './artwork.js';
import { subjects } from './lessons.js';
import { dateFor, dayKey, offsetDay, readStudyPlan, saveStudyPlan, streakLength, studyDays, upcoming } from './study-plan.js';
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
  return `
    <section class="dash-panel continue-card" aria-labelledby="continue-heading">
      <div class="continue-copy">
        <h2 id="continue-heading" class="eyebrow">Continue learning</h2>
        <p class="continue-subject">${module.title}</p>
        <h3>${lesson.title}</h3>
        <div class="continue-progress">
          <progress class="meter" aria-label="${module.title} completion" max="${module.lessons.length}" value="${done}"></progress>
          <p>${done} of ${module.lessons.length} complete</p>
        </div>
        <div class="mode-actions">
          <a class="button primary dash-cta" href="#lesson/${lesson.id}">${completed.has(lesson.id) ? 'Practice again' : 'Take quiz'}</a>
          <a class="button secondary" href="#flashcards/${module.id}">Review flashcards</a>
        </div>
      </div>
      ${illustration('welcome')}
    </section>`;
}

function renderUpcoming(sessions) {
  const items = sessions.slice(0, 3).map((session) => {
    const date = dateFor(session.date);
    const subject = subjectById.get(session.subject);
    return `<li class="upcoming-item">
      <time datetime="${session.date}T${session.time}" class="session-date" aria-label="${fullDate.format(date)}">
        <span>${month.format(date)}</span><strong>${date.getDate()}</strong>
      </time>
      <div><strong>${subject.title}</strong><p>${weekday.format(date)}, ${sessionTime(session)}</p></div>
    </li>`;
  }).join('');
  return `<section class="dash-panel upcoming-card" aria-labelledby="upcoming-heading">
    <h2 id="upcoming-heading">Upcoming studies</h2>
    ${items ? `<ul class="upcoming-list">${items}</ul>` : '<p class="dashboard-muted">Your next study session will appear here when you plan it.</p>'}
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
  const sessions = document.querySelector('#planner-sessions');
  const status = document.querySelector('#planner-status');

  subject.innerHTML = subjects.map(({ id, title }) => `<option value="${id}">${title}</option>`).join('');

  function renderSessions() {
    const plan = upcoming(readStudyPlan().sessions);
    sessions.innerHTML = plan.length ? plan.map((session) => {
      const subjectName = subjectById.get(session.subject).title;
      return `<li>
        <span><strong>${subjectName}</strong><span>${shortDate.format(dateFor(session.date))}, ${sessionTime(session)}</span></span>
        <button type="button" class="button secondary" data-remove-session="${session.id}"
          aria-label="Remove ${subjectName} on ${shortDate.format(dateFor(session.date))} at ${sessionTime(session)}">Remove</button>
      </li>`;
    }).join('') : '<li>No upcoming sessions.</li>';
  }

  document.querySelector('#main').addEventListener('click', ({ target }) => {
    if (!target.closest('[data-open-planner]')) return;
    form.reset();
    time.setCustomValidity('');
    date.min = dayKey();
    date.value = dayKey(suggestedStudyDate());
    time.value = '19:00';
    status.textContent = '';
    renderSessions();
    dialog.showModal();
    document.querySelector('#planner-heading').focus();
  });

  form.addEventListener('input', () => time.setCustomValidity(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const plan = readStudyPlan().sessions;
    const id = globalThis.crypto?.randomUUID?.() ?? 'session-' + Date.now().toString(36);
    const session = { id, subject: subject.value, date: date.value, time: time.value };
    if (!subjectById.has(session.subject)) return;
    if (!upcoming([session]).length) {
      time.setCustomValidity('Choose a date and time in the future.');
      time.reportValidity();
      return;
    }
    if (plan.some((item) => item.subject === session.subject && item.date === session.date && item.time === session.time)) {
      time.setCustomValidity('That subject is already scheduled at this time.');
      time.reportValidity();
      return;
    }
    saveStudyPlan([...plan, session]);
    showStudyMonth(dateFor(session.date));
    renderSessions();
    refresh();
    status.textContent = 'Study session added.';
  });

  sessions.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-remove-session]');
    if (!button) return;
    saveStudyPlan(readStudyPlan().sessions.filter(({ id }) => id !== button.dataset.removeSession));
    time.setCustomValidity('');
    renderSessions();
    refresh();
    document.querySelector('#planner-sessions-heading').focus();
    status.textContent = 'Study session removed.';
  });

  document.querySelector('[data-plan-close]').addEventListener('click', () => dialog.close());
  document.querySelector('#planner-sessions-heading').tabIndex = -1;
  dialog.addEventListener('close', () => document.querySelector('#open-planner')?.focus());
}
