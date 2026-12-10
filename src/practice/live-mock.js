import { supabase } from '../account.js';
import { playSound, setLiveGameAudio } from '../audio.js';
import { updateActivityProgress } from '../activity-progress.js';
import { updateQuestionNavigator } from './question-nav.js';
import { liveLobby, liveMockEntry, livePodium, liveQuestion, liveResults, liveReview, liveStarting, liveWaiting } from './live-mock-view.js';

const roomCode = (value = '') => value.trim().toUpperCase();
const validCode = (value) => /^[A-F0-9]{8}$/.test(value);
const pollInterval = 5000;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function confetti() {
  const sheet = document.createElement('div');
  sheet.className = 'live-confetti';
  sheet.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 64; i += 1) {
    const piece = document.createElement('i');
    piece.style.setProperty('--x', (i * 37 % 101) + '%');
    piece.style.setProperty('--drift', (i * 29 % 21 - 10) + 'vw');
    piece.style.setProperty('--delay', (i * 17 % 32) * 10 + 'ms');
    piece.style.setProperty('--fall', 980 + (i * 43 % 240) + 'ms');
    piece.style.setProperty('--spin', (i % 2 ? 1 : -1) * (180 + i * 31 % 540) + 'deg');
    sheet.append(piece);
  }
  return sheet;
}

async function request(action, code, parameters = {}) {
  if (!supabase) throw new Error('Live mock tests are unavailable right now.');
  const started = performance.now();
  const {data, error} = await supabase.rpc('bito_live_mock', {p_action: action, p_code: code || null, ...parameters});
  if (error) {
    const message = error.code?.startsWith('PT') || error.code === '42501' ? error.message : 'Could not reach the live room. Try again in a moment.';
    throw Object.assign(new Error(message), { code: error.code });
  }
  if (data.serverTime) data.clockOffset = Date.parse(data.serverTime) - (started + performance.now()) / 2;
  return data;
}

export function connectLiveMock(main, show) {
  let active;
  let lastRoom;

  function inform(state, message, error = false) {
    state.notice = message;
    state.noticeError = error;
    const status = main.querySelector('[data-live-status]');
    if (!status) return;
    status.dataset.error = String(error);
    if (status.textContent !== message) status.textContent = message;
  }

  const answersFor = (state) => state.room.questions.map(({id}) => state.answers[id]?.choice ?? null);
  const flagsFor = (state) => state.room.questions.map(({id}) => state.answers[id]?.flagged ?? false);

  function render(state, focus = true) {
    const {room, index} = state;
    const phase = room?.phase;
    const markup = phase === 'lobby' ? liveLobby(room)
      : phase === 'starting' ? liveStarting(room)
      : phase === 'waiting' ? liveWaiting(room)
      : phase === 'results' ? (state.podium ? livePodium(room) : liveResults(room))
      : phase === 'playing' ? (state.review ? liveReview(room, index, answersFor(state), flagsFor(state))
        : liveQuestion(room, index, answersFor(state), flagsFor(state)))
      : liveMockEntry(state.code, lastRoom && lastRoom !== state.code);
    show(markup, {focus, fullscreen: Boolean(state.podium) || ['starting', 'playing', 'waiting'].includes(phase)});
    inform(state, state.notice ?? '', state.noticeError);
    tick(state);
  }

  function accept(state, room) {
    if (active !== state) return;
    const previous = state.room;
    state.room = room;
    state.code = lastRoom = room.code;
    if (room.phase !== previous?.phase) state.answers = room.answers;
    if (room.phase !== previous?.phase) {
      state.notice = '';
      setLiveGameAudio(room.phase === 'playing');
      const justStarted = room.phase === 'playing' && previous?.phase === 'starting';
      if (justStarted) playSound('start');
      if (room.phase === 'results' && previous?.phase && previous.phase !== 'lobby') {
        if (prefersReducedMotion()) playSound('success');
        else state.podium = { began: performance.now(), revealed: false, celebrated: false };
      }
      if (room.phase === 'waiting' && previous?.phase === 'playing') playSound('confirm');
      render(state);
      if (justStarted && !prefersReducedMotion()) {
        const go = document.createElement('div');
        go.className = 'live-go-flash';
        go.textContent = 'GO!';
        go.setAttribute('aria-hidden', 'true');
        go.addEventListener('animationend', () => go.remove(), {once: true});
        main.append(go);
      }
    } else if (['lobby', 'waiting'].includes(room.phase) && JSON.stringify(previous.players) !== JSON.stringify(room.players)) {
      const focused = document.activeElement?.dataset.liveAction;
      render(state, false);
      if (focused) (main.querySelector(`[data-live-action="${focused}"]`) ?? main.querySelector('h1'))?.focus({preventScroll: true});
    }
  }

  async function refresh(state, initial = false) {
    if (active !== state || state.refreshing || state.busy || !state.code || state.room?.phase === 'results') return;
    state.refreshing = true;
    const epoch = state.epoch;
    try {
      const room = await request('read', state.code);
      if (active !== state || state.busy || state.epoch !== epoch) return;
      accept(state, room);
      if (state.connectionIssue) {
        state.connectionIssue = false;
        if (!state.pending.size) inform(state, '');
      }
    } catch (error) {
      if (active !== state || state.epoch !== epoch || (initial && error.code === 'PT404')) return;
      if (error.code === 'PT410') {
        if (lastRoom === state.code) lastRoom = undefined;
        state.room = undefined;
        state.notice = error.message;
        render(state);
        return;
      }
      state.connectionIssue = true;
      inform(state, error.message, true);
    } finally {
      state.refreshing = false;
    }
  }

  function watch(state) {
    if (!supabase || state.channel) return;
    state.channel = supabase.channel('bito-live-' + state.code).on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'bito_live_rooms', filter: 'code=eq.' + state.code,
    }, () => void refresh(state)).subscribe();
  }

  function remaining(state) {
    const until = state.room.phase === 'starting' ? state.room.startsAt : state.room.endsAt;
    return Date.parse(until) - (performance.now() + state.room.clockOffset);
  }

  function finishPodium(state) {
    state.podium = undefined;
    render(state);
  }

  function tickPodium(state) {
    const podium = state.podium;
    const elapsed = performance.now() - podium.began;
    if (elapsed >= 5250 || prefersReducedMotion()) return finishPodium(state);
    if (elapsed >= 2900 && !podium.revealed) {
      podium.revealed = true;
      main.querySelector('.live-podium').setAttribute('data-champion-revealed', '');
      const winners = main.querySelector('[data-podium-rank="1"] .live-podium-names');
      winners.hidden = false;
      const names = [...winners.querySelectorAll('strong')].map((name) => name.textContent);
      main.querySelector('[data-podium-announcement]').textContent = `First place, ${names.join(', ')}.`;
      playSound('success');
    }
    if (elapsed >= 3700 && !podium.celebrated) {
      podium.celebrated = true;
      main.append(confetti());
    }
  }

  function tick(state) {
    if (active !== state) return;
    if (state.podium) return tickPodium(state);
    if (state.room?.phase === 'lobby' && performance.now() >= (state.nextLobbyCheck ?? 0)) {
      state.nextLobbyCheck = performance.now() + 1000;
      void refresh(state);
    }
    if (!['starting', 'playing', 'waiting'].includes(state.room?.phase)) return;
    const left = Math.max(0, remaining(state));
    const seconds = Math.ceil(left / 1000);
    const count = main.querySelector('[data-live-count]');
    if (!count) return;
    const starting = state.room.phase === 'starting';
    if (starting) {
      if (count.textContent !== String(seconds || 'Go!')) {
        count.textContent = seconds || 'Go!';
        main.querySelector('[data-live-start-announcement]').textContent = seconds ? `Starting in ${seconds}.` : 'Start!';
        if (seconds) playSound('select');
        if (!prefersReducedMotion()) {
          count.animate([{transform:'scale(.92)', opacity:.72}, {transform:'scale(1)', opacity:1}],
            {duration:180, easing:'ease-out'});
        }
      }
    } else {
      const timer = count.closest('[data-live-timer]');
      const timeText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      if (count.textContent !== timeText) count.textContent = timeText;
      const duration = Date.parse(state.room.endsAt) - Date.parse(state.room.startsAt);
      timer.querySelector('[data-live-meter]').style.transform = `scaleX(${Math.min(1, left / duration)})`;
      timer.dataset.urgent = String(seconds <= 60);
      if (seconds <= 60 && !state.warned) {
        main.querySelector('[data-live-announcement]').textContent = 'One minute or less remaining.';
        state.warned = true;
        if (seconds > 0 && state.room.phase === 'playing') playSound('warning');
      }
      if (!seconds && !state.expired) {
        state.expired = true;
        setLiveGameAudio(false);
        main.querySelectorAll('[data-live-answer] fieldset, [data-live-action="submit"]').forEach((control) => { control.disabled = true; });
        inform(state, 'Time is up. Loading results…');
      }
    }
    if (seconds === 0 && performance.now() >= (state.nextCheck ?? 0)) {
      state.nextCheck = performance.now() + 1500;
      void refresh(state);
    }
  }

  function updateAnswerUI(state) {
    const answers = answersFor(state);
    const count = answers.filter((answer) => answer !== null).length;
    updateActivityProgress(main.querySelector('.activity-progress'), count, `${count} / ${answers.length} answered`);
    updateQuestionNavigator(main, answers, flagsFor(state), state.index);
  }

  async function flush(state) {
    if (state.saving) return state.saving;
    const save = async () => {
      while (state.pending.size && remaining(state) > 0) {
        const [id, draft] = state.pending.entries().next().value;
        if (active === state) inform(state, 'Saving…');
        try {
          await request('save', state.code, {p_question: id, p_choice: draft.choice, p_flagged: draft.flagged});
        } catch (error) {
          if (active === state) {
            inform(state, error.code === 'PT409' ? error.message : 'Answer not saved yet. Reconnecting…', true);
            if (error.code === 'PT409') void refresh(state);
          }
          return false;
        }
        if (state.pending.get(id) === draft) state.pending.delete(id);
      }
      if (!state.pending.size && active === state) inform(state, 'Saved');
      return !state.pending.size;
    };
    state.saving = save();
    try { return await state.saving; }
    finally { state.saving = undefined; }
  }

  function edit(state, changes) {
    if (state.room?.phase !== 'playing' || state.review || state.busy || remaining(state) <= 0) return;
    const {id} = state.room.questions[state.index];
    const answer = {choice:null, flagged:false, ...state.answers[id], ...changes};
    state.answers[id] = answer;
    state.pending.set(id, answer);
    updateAnswerUI(state);
    void flush(state);
  }

  async function act(state, action, control, code = state.code) {
    if (state.busy) return;
    state.epoch += 1;
    state.busy = true;
    control.disabled = true;
    inform(state, action === 'submit' ? 'Submitting…' : 'Connecting…');
    try {
      if (action === 'submit' && !await flush(state)) {
        if (remaining(state) > 0) throw new Error('Still saving your answers. Try submitting again once connected.');
      }
      const room = await request(action, code);
      if (active !== state) return;
      if (action === 'create' || action === 'join') {
        history.replaceState(null, '', '#live-mock/' + room.code);
        state.code = room.code;
      }
      accept(state, room);
      watch(state);
      inform(state, '');
    } catch (error) {
      if (active === state) inform(state, error.message, true);
    } finally {
      state.busy = false;
      control.disabled = false;
    }
  }

  main.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-live-join], [data-live-answer]');
    if (!active || !form) return;
    event.preventDefault();
    if (!form.matches('[data-live-join]')) return;
    const code = roomCode(form.elements.namedItem('code').value);
    if (validCode(code)) void act(active, 'join', form.querySelector('button'), code);
  });

  main.addEventListener('change', ({target}) => {
    if (active && target.matches('[data-live-answer] input[name="live-answer"]')) edit(active, {choice: Number(target.value)});
  });

  main.addEventListener('click', ({target}) => {
    const state = active;
    if (!state || !target.closest('.live-mock')) return;
    const control = target.closest('[data-live-action]');
    const action = control?.dataset.liveAction;
    if (action === 'skip-podium' && state.podium) return finishPodium(state);
    if (action === 'create' || action === 'start') return void act(state, action, control);
    if (action === 'resume') { location.hash = '#live-mock/' + lastRoom; return; }
    if (action === 'copy' || action === 'copy-invite') {
      const invite = action === 'copy-invite' ? main.querySelector('[data-live-invite-link]') : undefined;
      void (async () => {
        try {
          await navigator.clipboard.writeText(invite?.value ?? state.code);
          if (active === state) inform(state, invite ? 'Invite link copied.' : 'Room code copied.');
        } catch {
          if (active !== state) return;
          invite?.focus();
          invite?.select();
          inform(state, invite ? 'The invite link is selected. Copy it to share.' : 'Select the room code to copy it.', true);
        }
      })();
      return;
    }
    if (state.room?.phase !== 'playing' || state.busy || remaining(state) <= 0) return;
    if (action === 'submit') return void act(state, action, control);
    if (target.closest('[data-question-flag]')) return edit(state, {flagged: !flagsFor(state)[state.index]});
    const jump = target.closest('[data-question-jump]');
    if (jump) { state.index = Number(jump.dataset.questionJump); state.review = false; }
    else if (action === 'review' || action === 'back') state.review = action === 'review';
    else if (action === 'previous' || action === 'next') state.index += action === 'next' ? 1 : -1;
    else return;
    render(state);
  });

  return {
    open(value, focus) {
      const code = roomCode(value);
      const state = {code: validCode(code) ? code : '', index: 0, answers: {}, pending: new Map(), epoch: 0};
      active = state;
      render(state, focus);
      if (state.code) void refresh(state, true).then(() => { if (active === state && state.room) watch(state); });
      state.clock = window.setInterval(() => tick(state), 250);
      state.poll = window.setInterval(() => {
        if (state.room?.phase === 'playing' && state.pending.size) void flush(state);
        if (state.room) void refresh(state);
      }, pollInterval);
    },
    leave(forget = false) {
      if (forget) lastRoom = undefined;
      if (!active) return;
      setLiveGameAudio(false);
      window.clearInterval(active.clock);
      window.clearInterval(active.poll);
      if (active.channel) void supabase.removeChannel(active.channel);
      active = undefined;
    },
  };
}
