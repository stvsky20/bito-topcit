import streakArt from './assets/streak.svg?raw';
import liveFriendsArt from './assets/live-friends.svg';
import { animatedWelcome, cartridge, illustration, mockTestIcon, navigationArrow } from './artwork.js';
import { dateFor, dayKey, describeStudySession, isMockTest, offsetDay, readStudyPlan, sessionTime, streakLength, studyDays, upcoming } from './study-plan.js';
import { studyScheduleMarkup } from './study-calendar.js';
import { percentComplete, remainingLabel } from './learning-progress.js';
import { lockIcon, trailStop } from './learning-map.js';
import { flashcardsMarkup } from './flashcards.js';
import { finalMockExam, getMockExam, mockExamLink, readMockAttempt } from './practice/mock-exams.js';

const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' });
const month = new Intl.DateTimeFormat('en', { month: 'short' });
const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });

function renderContinue(current) {
  const { module, exam, next, total, done, started } = current ?? {};
  const title = next?.title ?? 'Course complete';
  const theme = module?.id ?? (exam ? 'mock-exam' : null);
  const newModule = module && !started;
  const savedExam = exam && readMockAttempt(exam)?.submitted === false;
  let heading = 'Continue learning';
  if (newModule) heading = module.number === 1 ? 'Start learning' : 'Start next module';
  else if (exam && !savedExam) heading = 'Next up';
  else if (!next) heading = 'TOPCIT course';
  const action = newModule ? 'Start Module ' + module.number
    : savedExam ? 'Continue mock test' : next?.action ?? 'Retake final mock test';
  return `
    <section class="dash-panel continue-card" aria-labelledby="continue-heading"${theme ? ` data-module="${theme}"` : ''}>
      <div class="continue-copy">
        <h2 id="continue-heading" class="eyebrow">${heading}</h2>
        ${module ? `<p class="continue-subject">${module.title}</p>` : ''}
        <h3>${title}</h3>
        ${exam ? `<p class="continue-subject">${exam.coverage} · ${exam.bank.size} questions</p>` : ''}
        ${module ? `<div class="continue-progress">
          <progress class="meter" aria-label="${module.title} progress" max="${total}" value="${done}"></progress>
          <p>${percentComplete(done, total)}% complete · ${remainingLabel(current)}</p>
        </div>` : ''}
        <div class="mode-actions">
          <a class="button primary dash-cta" href="${next?.href ?? mockExamLink(finalMockExam)}">${action}</a>
          <a class="button secondary" href="#flashcards">Flashcard decks</a>
        </div>
      </div>
      ${exam ? mockTestIcon : module ? animatedWelcome() : illustration('celebrate')}
    </section>`;
}

function renderUpcoming(sessions, entries) {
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
      const exam = getMockExam(session.examId) ?? finalMockExam;
      const entry = entries.find((item) => item.exam === exam);
      const content = `${dateChip}${mockTestIcon}<div><strong>${exam.title}</strong>${when}
        ${entry.unlocked ? '' : `<p>${entry.lockedDetail}</p>`}</div>`;
      return `<li>${entry.unlocked
        ? `<a class="upcoming-item upcoming-mock" href="#mock-test/${session.id}">${content}${navigationArrow()}</a>`
        : `<div class="upcoming-item upcoming-mock">${content}${lockIcon}</div>`}</li>`;
    }
    const { title, steps } = describeStudySession(session);
    return `<li class="upcoming-item">
      ${dateChip}
      <div><strong>${title}</strong>${when}${steps.length ? `<p>${steps.length === 1 ? steps[0].label + ' · ' + steps[0].title : steps.length + ' steps'}</p>` : ''}</div>
    </li>`;
  }).join('');
  return `<section class="dash-panel upcoming-card" aria-labelledby="upcoming-heading">
    <h2 id="upcoming-heading">Upcoming studies</h2>
    ${items ? `<ul class="upcoming-list">${items}</ul>` : '<p class="dashboard-muted">Planned study sessions and mock tests will appear here.</p>'}
  </section>`;
}

function renderLiveFriends() {
  return `<section class="dash-panel dashboard-live-card" aria-labelledby="dashboard-live-heading">
    <div class="dashboard-live-copy">
      <h2 id="dashboard-live-heading">Live mock test</h2>
      <p>2–8 players <span aria-hidden="true">·</span> 15 minutes</p>
      <a class="button primary" href="#live-mock">Play with friends ${navigationArrow()}</a>
    </div>
    <img src="${liveFriendsArt}" width="152" height="124" alt="">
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
  const badge = state === 'complete' ? '✓' : state === 'next' ? 'Next' : state === 'locked' ? lockIcon : '';
  return `<span class="knowledge-marker" data-marker="${state}" aria-hidden="true">
    ${module ? cartridge(module, 'available') : mockTestIcon}
    ${badge ? `<span class="knowledge-marker-tag">${badge}</span>` : ''}
  </span>`;
}

function renderKnowledge({ entries, current, total, done }) {
  const stops = entries.map((entry, index) => {
    const { module, exam, done, total, unlocked, lockedDetail } = entry;
    const next = current === entry;
    const complete = done === total;
    const title = module?.title ?? exam.title;
    const href = module ? '#module/' + module.id : mockExamLink(exam);
    const { position, trail } = trailStop(index, entries.length);
    const state = !unlocked ? 'locked' : complete ? 'complete' : next ? 'next' : 'upcoming';
    const attrs = `class="knowledge-stop-link" data-knowledge-state="${state}"`;
    const content = `<div class="knowledge-stop-art">${knowledgeMarker(module, state)}</div>
        <div class="knowledge-stop-copy">
          <p class="eyebrow module-number">${module ? 'Module ' + module.number : exam.coverage}</p>
          <h3>${title}</h3>
          <p>${!unlocked ? lockedDetail : module?.description ?? (exam.bank.size + ' questions' + (complete ? ' · Complete' : ''))}</p>
          ${module && unlocked ? `<div class="knowledge-module-progress">
            <span>${remainingLabel(entry)}</span>
            <strong>${percentComplete(done, total)}%</strong>
          </div>
          <progress class="meter" aria-label="${title} progress" value="${done}" max="${total}"></progress>` : ''}
        </div>`;
    return `<li class="knowledge-stop" data-module="${module?.id ?? 'mock-exam'}" style="--stop-position:${position}%">
      ${trail}
      ${unlocked ? `<a ${attrs} ${next ? 'aria-current="step"' : ''} href="${href}">${content}</a>` : `<div ${attrs}>${content}</div>`}
    </li>`;
  }).join('');

  const next = current?.next;
  return `<section class="knowledge-section" aria-labelledby="knowledge-zone">
    <h2 id="knowledge-zone" tabindex="-1" data-dashboard-section="knowledge-zone">Knowledge zone</h2>
    <div class="knowledge-summary">
      <div class="knowledge-overall">
        <p><strong>${percentComplete(done, total)}%</strong> Course complete</p>
        <progress class="meter" aria-label="Overall course progress" value="${done}" max="${total}"></progress>
        <p>${done} of ${total} learning steps complete</p>
      </div>
      <section class="knowledge-next" ${current ? `data-module="${current.module?.id ?? 'mock-exam'}"` : ''} aria-labelledby="knowledge-next-heading">
        ${current ? knowledgeMarker(current.module, 'next') : illustration('celebrate')}
        <div class="knowledge-next-copy">
          <h3 id="knowledge-next-heading">${current?.module?.title ?? current?.exam?.title ?? 'Course complete'}</h3>
          <p>${current?.exam?.coverage ?? next?.title ?? 'All learning steps complete.'}</p>
          <a class="button primary" href="${next?.href ?? mockExamLink(finalMockExam)}">${next?.action ?? 'Retake final mock test'}</a>
        </div>
      </section>
    </div>
    <ol class="knowledge-map" role="list" aria-label="TOPCIT module sequence">${stops}</ol>
  </section>`;
}

export function dashboardMarkup(progress, now = new Date()) {
  const { sessions } = readStudyPlan();
  const future = upcoming(sessions, now);
  const studied = studyDays();
  return `<div class="dashboard" id="home">
    <div class="dashboard-heading">
      <h1 id="screen-heading" tabindex="-1" data-dashboard-section="home">Study dashboard</h1>
      <time datetime="${dayKey(now)}">${fullDate.format(now)}</time>
    </div>
    <div class="dashboard-grid">
      ${renderContinue(progress.current)}
      ${renderStreak(now, studied)}
      ${studyScheduleMarkup(now, sessions, studied, progress)}
      ${renderUpcoming(future, progress.entries)}
      ${renderLiveFriends()}
    </div>
    ${renderKnowledge(progress)}
    ${flashcardsMarkup(progress.entries)}
  </div>`;
}
