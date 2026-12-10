import { activityProgress } from '../activity-progress.js';
import { illustration, navigationArrow } from '../artwork.js';
import { escapeHtml as escape } from '../join-example.js';
import { questionContent, responseMarkup } from './quiz.js';
import { questionGrid, questionNavigator } from './question-nav.js';
import { assignLiveAvatars, liveAvatar } from './live-avatars.js';

export const liveMockIcon = `<svg viewBox="0 0 100 86" width="100" height="86" aria-hidden="true">
  <g transform="rotate(-12 32 48)">
    <rect x="8" y="19" width="48" height="59" rx="14" fill="#5125a8"/>
    <rect x="8" y="16" width="48" height="55" rx="14" fill="#9963ed"/>
    <rect x="14" y="21" width="36" height="12" rx="6" fill="#b58af6"/>
    <path d="M22 43h19M22 51h12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g transform="rotate(13 66 47)">
    <rect x="45" y="18" width="47" height="59" rx="14" fill="#155653"/>
    <rect x="45" y="14" width="47" height="56" rx="14" fill="#28a58d"/>
    <rect x="51" y="19" width="35" height="12" rx="6" fill="#58cab0"/>
    <path d="m60 47 5 5 12-13" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <path d="m51 0 3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" fill="#ffb443"/>
</svg>`;

const clock = `<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
  <path d="M15 5h6m6 4 3 3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  <circle cx="18" cy="21" r="11.5" fill="none" stroke="currentColor" stroke-width="3"/>
  <path d="M18 15v6l4 2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const back = (href, label) => `<a class="back-link" href="${href}">${navigationArrow('left')} ${label}</a>`;
const button = (action, label, variant = 'secondary', disabled = false) =>
  `<button type="button" class="button ${variant}" data-live-action="${action}"${disabled ? ' disabled' : ''}>${label}</button>`;
const status = '<p class="live-status" data-live-status role="status"></p>';

function timer() {
  return `<div class="live-timer" data-live-timer>
    ${clock}<div class="live-clock-copy"><span>Time left</span><strong role="timer" data-live-count>15:00</strong></div>
    <div class="live-clock-track" aria-hidden="true"><div data-live-meter></div></div>
  </div><button type="button" class="button secondary live-sound" data-sound-toggle aria-label="Sound" aria-pressed="true">Sound <span data-sound-label>On</span></button>
  <p class="sr-only" data-live-announcement aria-live="polite"></p>`;
}

function shell(heading, content, top = '') {
  return `<section class="mock-page live-mock" aria-labelledby="screen-heading">
    ${top}<header class="live-heading">${liveMockIcon}<h1 id="screen-heading" tabindex="-1">${heading}</h1></header>
    ${content}${status}
  </section>`;
}

export function liveMockEntry(code, canResume) {
  return shell(code ? 'Join a live mock test' : 'Live mock test', `
    ${code ? '<p>Join the room with the code from your invite.</p>' : `<div class="live-intro dash-panel">
      <div><h2>Study with friends</h2><p>12 questions · 15 minutes · 2–8 players</p>
      <p>Start together, work at your own pace, and compare scores at the end.</p></div>
      ${illustration('welcome')}
    </div>`}
    <div class="live-entry-actions">
      ${code ? '' : button('create', 'Create a room', 'primary')}
      <form data-live-join class="live-join">
        <label>Room code <input type="text" name="code" value="${escape(code)}" placeholder="A1B2C3D4" maxlength="8" pattern="[A-Fa-f0-9]{8}" autocapitalize="characters" autocomplete="off" spellcheck="false" required></label>
        <button class="button ${code ? 'primary' : 'secondary'}" type="submit">Join room</button>
      </form>
    </div>
    ${canResume ? button('resume', 'Return to my room') : ''}
  `, back('#mock-test', 'All mock tests'));
}

function playersWithAvatars(room) {
  const avatars = assignLiveAvatars(room.code, room.players.length);
  return room.players.map((player, index) => ({ ...player, avatar: avatars[index] }));
}

function myAvatar(room) {
  const me = playersWithAvatars(room).find(({ you }) => you);
  return me ? `<span class="live-avatar-chip">${liveAvatar(me.avatar)}<span>${me.avatar.name}</span></span>` : '';
}

function names(room) {
  return `<ul class="live-people" role="list">${playersWithAvatars(room).map(({ name, you, host, submitted, avatar }) => `
    <li>${liveAvatar(avatar)}
      <strong>${escape(name)}${you ? ' <span>(you)</span>' : ''}</strong>
      <span class="live-person-state" data-submitted="${submitted}">${submitted ? 'Submitted' : room.phase === 'waiting' ? 'Still answering' : host ? 'Host' : 'Joined'}</span>
    </li>`).join('')}</ul>`;
}

export function liveLobby(room) {
  const invite = new URL(location.pathname, location.origin);
  invite.hash = '#live-mock/' + room.code;
  return shell('Your live room', `
    <div class="live-room-card dash-panel">
      <div><span>Room code</span><strong>${escape(room.code)}</strong></div>${button('copy', 'Copy code')}
    </div>
    <div class="live-invite-link">
      <label>Invite link <input type="url" data-live-invite-link value="${escape(invite.href)}" readonly></label>
      ${button('copy-invite', 'Copy invite link')}
    </div>
    <h2 data-live-player-count>${room.players.length} / 8 players</h2>
    ${names(room)}
    ${room.host ? button('start', 'Start round', 'primary', room.players.length < 2) : '<p>The host will start the round.</p>'}
    ${room.host && room.players.length < 2 ? '<p class="live-muted">Invite at least one friend to start.</p>' : ''}
  `, back('#live-mock', 'Live mock test'));
}

export function liveStarting(room) {
  return `<section class="mock-page live-mock live-countdown" aria-labelledby="screen-heading">
    ${liveMockIcon}
    <h1 id="screen-heading" tabindex="-1">Get ready!</h1>
    ${myAvatar(room)}
    <div class="live-start-dial"><p class="live-start-count" data-live-count aria-hidden="true"></p></div>
    <p class="sr-only" data-live-start-announcement aria-live="polite" aria-atomic="true"></p>
    ${status}
  </section>`;
}

export function liveWaiting(room) {
  return shell('Answers submitted!', `
    <p>The leaderboard opens when everyone submits or time runs out.</p>
    ${timer()}${names(room)}
  `, back('#live-mock', 'Exit room'));
}

export function liveQuestion(room, index, answers, flags) {
  const question = room.questions[index];
  const count = answers.filter((answer) => answer !== null).length;
  return `<section class="lesson-screen mock-page mock-question live-mock live-question" aria-labelledby="screen-heading">
    <div class="mock-test-bar">
      <div class="live-round-identity">${back('#live-mock', 'Exit room')}${myAvatar(room)}</div>
      ${timer()}${button('review', 'Review &amp; submit')}
    </div>
    <div class="question-dock">
      ${activityProgress({label: 'Live mock progress', value: count, total: answers.length,
        status: `${count} / ${answers.length} answered`, context: `Question ${index + 1} of ${answers.length}`})}
      ${questionNavigator(answers, flags, index)}
    </div>
    <div class="question-body">
      <div class="practice-prompt">${questionContent(question)}</div>
      <form data-live-answer>${responseMarkup(question, {name: 'live-answer', selected: answers[index], mock: true})}</form>
      ${status}
    </div>
    <div class="mode-actions mock-actions">
      ${index ? button('previous', 'Previous') : ''}
      ${button(index < answers.length - 1 ? 'next' : 'review', index < answers.length - 1 ? 'Next question' : 'Review answers', 'primary')}
    </div>
  </section>`;
}

export function liveReview(room, index, answers, flags) {
  const count = answers.filter((answer) => answer !== null).length;
  return shell('Review and submit', `<div class="live-round-identity">${myAvatar(room)}</div>${timer()}
    <p>${count} of ${answers.length} answered. Unanswered questions count as incorrect.</p>
    ${questionGrid(answers, flags, index)}
    <div class="mode-actions">${button('submit', 'Submit answers', 'primary')}${button('back', 'Back to test')}</div>`);
}

function rankedPlayers(room) {
  const sorted = playersWithAvatars(room).sort((a, b) => b.score - a.score);
  return sorted.map((player) => ({ ...player, rank: sorted.findIndex(({ score }) => score === player.score) + 1 }));
}

export function livePodium(room) {
  const players = rankedPlayers(room);
  const stages = [2, 1, 3].filter((rank) => players.some((player) => player.rank === rank));
  return `<section class="mock-page live-mock live-podium" aria-labelledby="screen-heading">
    <header><h1 id="screen-heading" tabindex="-1">Live mock podium</h1></header>
    <div class="live-spotlight" aria-hidden="true"></div>
    <div class="live-podium-stage">
      ${stages.map((rank) => {
        const group = players.filter((player) => player.rank === rank);
        return `<article class="live-podium-place" data-podium-rank="${rank}">
          <ul class="live-podium-names" role="list"${rank === 1 ? ' hidden' : ''}>
            ${group.map(({ name, avatar }) => `<li>${liveAvatar(avatar)}<strong>${escape(name)}</strong></li>`).join('')}
          </ul>
          <div class="live-podium-step" aria-label="Place ${rank}">
            <span class="live-podium-medal" aria-hidden="true">${rank}</span>
            <strong>${group[0].score} / ${room.questions.length}</strong><span>correct</span>
          </div>
        </article>`;
      }).join('')}
    </div>
    <p class="sr-only" data-podium-announcement aria-live="polite" aria-atomic="true"></p>
    ${button('skip-podium', 'View leaderboard')}
  </section>`;
}

export function liveResults(room) {
  const players = rankedPlayers(room);
  const total = room.questions.length;
  const myScore = players.find(({you}) => you)?.score;
  return `<section class="mock-page live-mock live-results" aria-labelledby="screen-heading">
    ${back('#live-mock', 'Live mock test')}
    <div class="live-leaderboard-panel">
      <header class="live-leaderboard-heading">
        <h1 id="screen-heading" tabindex="-1">Live mock leaderboard</h1>
        <p>Your score <strong>${myScore} / ${total}</strong></p>
      </header>
      <ol class="live-leaderboard" role="list" aria-label="Final standings">${players.map(({name, you, score, rank, avatar}) => `
        <li data-you="${you}">
          <span class="live-rank" data-rank="${rank}"><span class="sr-only">Rank </span><b>${rank}</b></span>
          ${liveAvatar(avatar)}
          <div class="live-player-name"><strong>${escape(name)}</strong>${you ? '<span>You</span>' : ''}</div>
          <strong class="live-player-score">${score}<span> / ${total}</span><span class="sr-only"> correct</span></strong>
        </li>`).join('')}</ol>
    </div>
    <details class="live-solutions dash-panel"><summary>Review my answers</summary>
      <ol>${room.questions.map(({id, prompt, correct, choices, explanation}, i) => {
        const choice = room.answers[id]?.choice;
        return `<li><strong>${i + 1}. ${escape(prompt)}</strong>
          <p data-correct="${choice === correct}">Your answer: ${choice == null ? 'Unanswered' : escape(choices[choice])}</p>
          <p>Correct answer: ${escape(choices[correct])}</p><p>${escape(explanation)}</p></li>`;
      }).join('')}</ol>
    </details>
  </section>`;
}
