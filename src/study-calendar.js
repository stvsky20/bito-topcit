import { navigationArrow } from './artwork.js';
import { dayKey, isMockTest, offsetDay, readStudyPlan, studyDays, upcoming } from './study-plan.js';

const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
let chosenMonth;

function monthStart(date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1, 12);
}

export function showStudyMonth(date) {
  chosenMonth = monthStart(date);
}

export function suggestedStudyDate(now = new Date()) {
  const tomorrow = offsetDay(now, 1);
  return chosenMonth > tomorrow ? chosenMonth : tomorrow;
}

function calendarWeeks(month, now, sessions, studied) {
  const lead = (month.getDay() + 6) % 7;
  const start = offsetDay(month, -lead);
  const end = offsetDay(monthStart(month, 1), -1);
  const weeks = Math.ceil((lead + end.getDate()) / 7);
  const today = dayKey(now);
  const planned = new Map();
  for (const session of sessions) {
    const counts = planned.get(session.date) ?? { studies: 0, mocks: 0 };
    counts[isMockTest(session) ? 'mocks' : 'studies'] += 1;
    planned.set(session.date, counts);
  }

  return Array.from({ length: weeks }, (_, week) => {
    const dates = Array.from({ length: 7 }, (_, column) => offsetDay(start, week * 7 + column));
    const keys = dates.map((date) => dayKey(date));
    const inMonth = dates.map((date) => date.getMonth() === month.getMonth());
    const done = keys.map((key, column) => inMonth[column] && studied.has(key));
    const days = dates.map((date, column) => {
      if (!inMonth[column]) return '<li aria-hidden="true"></li>';

      const key = keys[column];
      const current = key === today;
      const { studies = 0, mocks = 0 } = planned.get(key) ?? {};
      const status = [dateLabel.format(date)];
      if (current) status.push('today');
      if (done[column]) status.push('studied');
      if (studies) status.push(studies + (studies === 1 ? ' planned session' : ' planned sessions'));
      if (mocks) status.push(mocks + (mocks === 1 ? ' planned mock test' : ' planned mock tests'));
      return `<li class="calendar-day" data-studied="${done[column]}" data-planned="${studies > 0}" data-mock="${mocks > 0}"
        data-start="${!done[column - 1]}" data-end="${!done[column + 1]}">
        <time class="calendar-date" datetime="${key}"${current ? ' aria-current="date"' : ''}>
          <span class="sr-only">${status.join(', ')}</span>
          <span class="calendar-number" aria-hidden="true">${date.getDate()}</span>
        </time>
      </li>`;
    }).join('');

    return `<ul class="calendar-week" role="list" aria-label="Week of ${dateLabel.format(dates[0])}"
      data-current="${keys.some((key, column) => inMonth[column] && key === today)}">${days}</ul>`;
  }).join('');
}

function monthButton(change, label) {
  return `<button class="button secondary calendar-nav" type="button" data-calendar-move="${change}" aria-label="${label}" aria-controls="calendar-weeks">
    ${navigationArrow(change < 0 ? 'left' : 'right')}
  </button>`;
}

export function studyScheduleMarkup(now, sessions, studied) {
  const month = chosenMonth ?? monthStart(now);
  const weekEnd = dayKey(offsetDay(now, 6));
  const nextSeven = sessions.filter(({ date }) => date <= weekEnd);
  const mocks = nextSeven.filter(isMockTest).length;
  const studies = nextSeven.length - mocks;
  const summary = nextSeven.length === 0 ? 'Nothing scheduled in the next 7 days' : [
    !mocks || studies ? studies + (studies === 1 ? ' session' : ' sessions') : '',
    mocks ? mocks + (mocks === 1 ? ' mock test' : ' mock tests') : '',
  ].filter(Boolean).join(' and ') + ' in the next 7 days';

  return `
    <section class="dash-panel plan-card" aria-labelledby="study-plan">
      <div class="dash-panel-heading">
        <div>
          <h2 id="study-plan" tabindex="-1" data-dashboard-section="study-plan">Study schedule</h2>
          <p>${summary}</p>
        </div>
        <button id="open-planner" class="button secondary" type="button" data-open-planner>Plan a session</button>
      </div>
      <div class="study-calendar">
        <div class="calendar-toolbar">
          ${monthButton(-1, 'Previous month')}
          <h3 id="calendar-month" aria-live="polite" aria-atomic="true">${monthLabel.format(month)}</h3>
          ${monthButton(1, 'Next month')}
        </div>
        <div class="calendar-weekdays" aria-hidden="true">${weekdays.map((day) => `<span>${day}</span>`).join('')}</div>
        <div class="calendar-weeks" id="calendar-weeks" role="group" aria-labelledby="calendar-month">${calendarWeeks(month, now, sessions, studied)}</div>
        <ul class="calendar-key" aria-label="Calendar symbols" role="list">
          <li><span class="calendar-key-studied" aria-hidden="true"></span> Studied</li>
          <li><span class="calendar-key-planned" aria-hidden="true"></span> Study plan</li>
          <li><span class="calendar-key-mock" aria-hidden="true"></span> Mock test</li>
          <li><span class="calendar-key-both" aria-hidden="true"></span> Study + mock</li>
        </ul>
      </div>
    </section>`;
}

export function connectStudyCalendar() {
  document.querySelector('#main').addEventListener('click', ({ target }) => {
    const button = target.closest('[data-calendar-move]');
    if (!button) return;
    const now = new Date();
    const month = monthStart(chosenMonth ?? now, Number(button.dataset.calendarMove));
    showStudyMonth(month);
    const sessions = upcoming(readStudyPlan().sessions, now);
    document.querySelector('#calendar-month').textContent = monthLabel.format(month);
    document.querySelector('#calendar-weeks').innerHTML = calendarWeeks(month, now, sessions, studyDays());
  });
}
