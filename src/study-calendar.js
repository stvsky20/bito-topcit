import { cartridge, mockTestIcon, navigationArrow } from './artwork.js';
import { stepIcons } from './learning-map.js';
import { getMockExam, mockExamLink } from './practice/mock-exams.js';
import { blockMinutes, bookingKeys, bookingTimeLabel, courseScheduleSteps, nextStudyBlock, placementRules, scheduledStep, shiftSlot, slotMinutes } from './study-planner.js';
import { canBookSession, dateFor, dayKey, describeStudySession, isMockTest, offsetDay, readStudyPlan, saveStudyPlan, sessionSlot, sessionTime } from './study-plan.js';

const rangeDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const dayName = new Intl.DateTimeFormat('en', { weekday: 'short' });
const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });
const hourLabel = new Intl.DateTimeFormat('en', { hour: 'numeric' });
const slotsPerDay = 24 * 60 / blockMinutes;
const timeAt = (index) => String(Math.floor(index / 2)).padStart(2, '0') + (index % 2 ? ':30' : ':00');
const dropInstruction = 'Drag your next activity onto the week or pick a time.';
let week;
let requestedExamId;
let placement;
let message = '';

function weekOf(date) {
  return offsetDay(date, -((date.getDay() + 6) % 7));
}

export function resetStudyWeek() {
  week = undefined;
  requestedExamId = undefined;
  placement = undefined;
  message = '';
}

function activityIcon(kind, module) {
  if (kind === 'mock-test') return mockTestIcon;
  if (stepIcons[kind]) return `<img src="${stepIcons[kind]}" width="38" height="38" alt="">`;
  if (module) return cartridge(module, 'available');
  return '';
}

function selectedSteps(steps, scope) {
  if (scope === 'module') return steps;
  if (scope === 'topic') return steps.filter(({ topicId }) => topicId === steps[0]?.topicId);
  return steps.slice(0, 1);
}

function slotsFor(start, count) {
  return Array.from({ length: count }, (_, index) => index ? shiftSlot(start, index * blockMinutes) : start);
}

function preparePlacement(course, plan, block, choice, now) {
  if (!choice) return undefined;
  const existing = choice.kind === 'move' ? plan.find(({ id }) => id === choice.id) : undefined;
  const selected = existing ? [] : selectedSteps(block.steps, choice.scope);
  const keys = existing ? bookingKeys(existing) : selected.map(({ key }) => key);
  if (!existing && (!keys.length || keys.join(',') !== choice.keys?.join(','))) return undefined;
  const other = existing ? plan.filter(({ id }) => id !== existing.id) : plan;
  const rules = placementRules(course, other, keys, now);
  return { existing, selected, other, rules, count: existing ? 1 : selected.length };
}

function suggestedTime(days, rules, count, now) {
  const today = dayKey(now);
  const dates = days.map((date) => dayKey(date)).filter((date) => date >= today);
  for (const daytime of [true, false]) {
    const first = daytime ? 18 : 0;
    const last = daytime ? 40 : slotsPerDay;
    for (const date of dates) {
      for (let index = first; index < last; index += 1) {
        const slot = { date, time: timeAt(index) };
        if (!rules.issue(slotsFor(slot, count))) return slot;
      }
    }
  }
  return undefined;
}

function durationLabel(count) {
  const minutes = count * blockMinutes;
  const hours = Math.floor(minutes / 60);
  return [hours ? hours + 'h' : '', minutes % 60 ? minutes % 60 + 'm' : ''].filter(Boolean).join(' ');
}

function trayMarkup(block) {
  const { steps } = block;
  const first = steps[0];
  if (!first) return `<div class="weekly-tray weekly-tray-empty">${mockTestIcon}<p>${block.message}</p></div>`;
  const module = first.module?.id ?? 'mock-exam';
  const topicCount = selectedSteps(steps, 'topic').length;
  const bulk = [];
  if (topicCount > 1) bulk.push({ scope: 'topic', count: topicCount, label: 'Finish this topic' });
  if (steps.length > Math.max(1, topicCount)) bulk.push({
    scope: 'module', count: steps.length,
    label: block.moduleEnd ? 'Finish this module' : 'Plan the next activities',
  });
  const bulkMarkup = bulk.length ? `<details class="weekly-bulk">
    <summary>Plan more at once</summary>
    ${bulk.map(({ scope, count, label }) => `<button class="button secondary weekly-batch" type="button" data-week-batch="${scope}">
      <strong>${label}</strong><span>${count} activities · ${durationLabel(count)}</span>
    </button>`).join('')}
  </details>` : '';
  return `<aside class="weekly-tray" aria-label="Available study blocks" data-module="${module}">
    <h3 class="weekly-tray-label">Next to plan</h3>
    <button id="week-next-block" class="weekly-piece" type="button"
        data-week-pick="${first.key}" data-module="${module}" aria-pressed="${placement?.kind === 'new' && placement.scope === 'step'}">
      ${activityIcon(first.kind, first.module)}
      <span><strong>${first.label ?? first.exam.title}</strong><span>${first.exam?.coverage ?? first.title}</span></span>
      <span class="weekly-grip" aria-hidden="true">⠿</span>
    </button>
    <button class="button primary weekly-choose" type="button" id="week-choose-time" data-week-choose>Pick a time</button>
    ${bulkMarkup}
    ${block.message ? `<p class="dashboard-muted">${block.message}</p>` : ''}
  </aside>`;
}

function eventMarkup(session, course, lane, totalLanes) {
  const { title, steps } = describeStudySession(session);
  const exam = isMockTest(session);
  const code = course.find(({ key }) => key === bookingKeys(session)[0]);
  const kind = exam ? 'mock-test' : steps.length === 1 ? steps[0].key.split('/')[0] : undefined;
  const eventTitle = steps.length === 1 ? steps[0].label : steps.length ? `${steps.length} activities` : title;
  const label = `${eventTitle}${steps.length ? ' · ' + (steps.length === 1 ? steps[0].title : title) : ''} · ${sessionTime(session)}`;
  const start = slotMinutes(session);
  return `<button class="weekly-event" type="button"
      data-week-event="${session.id}" data-module="${session.subject ?? 'mock-exam'}" title="${label}" aria-label="${label}"
      style="--start:${start / blockMinutes};--length:${Math.min(1, (1440 - start) / blockMinutes)};--lane:${lane * 100 / totalLanes}%;--lane-width:${100 / totalLanes}%">
    ${activityIcon(kind, code?.module)}
    <span><strong>${eventTitle}</strong><span>${sessionTime(session)}</span></span>
  </button>`;
}

function dayEvents(sessions, course) {
  const groups = [];
  let until = -1;
  for (const session of sessions) {
    const start = slotMinutes(session);
    if (start >= until) groups.push([]);
    groups.at(-1).push(session);
    until = start + blockMinutes;
  }
  return groups.map((group) => group.map((session, lane) => eventMarkup(session, course, lane, group.length)).join('')).join('');
}

function weekGrid(days, sessions, studied, course, block, now) {
  const today = dayKey(now);
  const appointments = sessions.filter(({ date }) => days.some((day) => dayKey(day) === date))
    .sort((a, b) => sessionSlot(a).localeCompare(sessionSlot(b)));
  const rules = placementRules(course, sessions, block.steps.slice(0, 1).map(({ key }) => key), now);
  const anchor = appointments.find((session) => canBookSession(session, now))
    ?? suggestedTime(days, rules, 1, now) ?? appointments[0];
  const navDate = anchor?.date ?? dayKey(days.find((day) => dayKey(day) >= today) ?? days[0]);
  const startRow = Math.floor(slotMinutes(anchor ?? { time: '09:00' }) / blockMinutes);
  return `<div class="weekly-scroll" data-default-row="${Math.max(0, startRow - 1)}" data-default-day="${navDate}">
    <div class="weekly-grid">
      <div class="weekly-days">
        <div class="weekly-time-heading" aria-hidden="true"></div>
        ${days.map((day) => {
          const key = dayKey(day);
          return `<div class="weekly-day" ${key === today ? 'aria-current="date"' : ''}>
            <span>${dayName.format(day)}</span><strong>${day.getDate()}</strong>${studied.has(key) ? '<span class="weekly-studied" title="Studied"><span aria-hidden="true">✓</span><span class="sr-only">Studied</span></span>' : ''}
          </div>`;
        }).join('')}
      </div>
      <div class="weekly-timeline">
        <div class="weekly-hours" aria-hidden="true">${Array.from({ length: 24 }, (_, hour) =>
          `<span>${hourLabel.format(new Date(2000, 0, 1, hour))}</span>`).join('')}</div>
        ${days.map((date) => {
          const key = dayKey(date);
          return `<div class="weekly-lane" data-week-day="${key}" data-today="${key === today}" role="group" aria-label="${fullDate.format(date)}">
            ${Array.from({ length: slotsPerDay }, (_, index) => {
              const time = timeAt(index);
              const tab = key === navDate && index === startRow ? 0 : -1;
              return `<button type="button" class="weekly-slot" data-week-slot="${time}" tabindex="${tab}"
                aria-label="${fullDate.format(date)} at ${sessionTime({ date: key, time })}"></button>`;
            }).join('')}
            ${dayEvents(appointments.filter(({ date }) => date === key), course)}
          </div>`;
        }).join('')}
      </div>
    </div>
  </div>`;
}

export function studyScheduleMarkup(now, sessions, studied, progress) {
  const start = week ?? weekOf(now);
  const days = Array.from({ length: 7 }, (_, index) => offsetDay(start, index));
  const title = `${rangeDate.format(start)} – ${rangeDate.format(days[6])}, ${days[6].getFullYear()}`;
  const course = courseScheduleSteps(progress);
  const block = nextStudyBlock(course, sessions, requestedExamId, now);
  return `<section class="dash-panel weekly-planner" aria-labelledby="study-plan">
    <header class="weekly-heading">
      <div><h2 id="study-plan" tabindex="-1" data-dashboard-section="study-plan">Study schedule</h2>
      <p class="weekly-status" role="status" id="weekly-status">${message || dropInstruction}</p></div>
      <div class="weekly-navigation">
        <button id="week-today" class="button secondary" type="button" data-week-nav="today">Today</button>
        <button id="week-back" class="button secondary calendar-nav" type="button" data-week-nav="-1" aria-label="Previous week">${navigationArrow('left')}</button>
        <button id="week-forward" class="button secondary calendar-nav" type="button" data-week-nav="1" aria-label="Next week">${navigationArrow()}</button>
      </div>
    </header>
    <div class="weekly-layout" data-placing="${Boolean(placement)}">
      ${trayMarkup(block)}
      <div class="weekly-board">
        <h3 id="week-range" aria-live="polite">${title}</h3>
        ${weekGrid(days, sessions, studied, course, block, now)}
      </div>
    </div>
    <ul class="weekly-key" aria-label="Calendar symbols"><li><span class="weekly-key-study"></span> Study</li><li><span class="weekly-key-exam"></span> Mock test</li><li><span class="weekly-key-done">✓</span> Studied</li></ul>
  </section>`;
}

function defaultScroll(grid) {
  const hour = (Number(grid.dataset.defaultRow) || 0) * grid.querySelector('.weekly-slot').offsetHeight;
  return Math.max(0, hour - grid.clientHeight * .25);
}

export function initializeWeekScroll(main) {
  const grid = main.querySelector('.weekly-scroll');
  if (!grid) return;
  grid.scrollTop = defaultScroll(grid);
  const day = grid.querySelector(`[data-week-day="${grid.dataset.defaultDay}"]`);
  if (day && grid.scrollWidth > grid.clientWidth) {
    const axis = grid.querySelector('.weekly-hours').offsetWidth;
    grid.scrollLeft = Math.max(0, day.getBoundingClientRect().left - grid.getBoundingClientRect().left - axis);
  }
}

export function connectStudyCalendar(getProgress, refresh) {
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#planner');
  const form = dialog.querySelector('form');
  const date = form.elements.namedItem('date');
  const time = form.elements.namedItem('time');
  const title = dialog.querySelector('h2');
  const details = dialog.querySelector('[data-week-details]');
  const duration = dialog.querySelector('[data-week-duration]');
  const openActivity = dialog.querySelector('[data-week-open-activity]');
  const remove = dialog.querySelector('[data-week-remove]');
  const move = dialog.querySelector('[data-week-move]');
  const submit = form.querySelector('[type="submit"]');
  const error = dialog.querySelector('[data-week-error]');
  let launcher;
  let drag;
  let suppressClick = false;
  let dropTarget;

  function current() {
    const plan = readStudyPlan().sessions;
    const course = courseScheduleSteps(getProgress());
    return { plan, course, block: nextStudyBlock(course, plan, requestedExamId) };
  }

  function redraw({ preserve = true, focus } = {}) {
    const scroller = main.querySelector('.weekly-scroll');
    const scroll = scroller && { top: scroller.scrollTop, left: scroller.scrollLeft };
    refresh();
    const next = main.querySelector('.weekly-scroll');
    if (next && scroll && preserve) {
      next.scrollTop = scroll.top;
      next.scrollLeft = scroll.left;
    }
    if (placement) updateSelection();
    if (focus) main.querySelector(focus)?.focus({ preventScroll: true });
  }

  function feedback(text) {
    message = text;
    const status = main.querySelector('#weekly-status');
    if (status) status.textContent = text || dropInstruction;
  }

  function updateSelection() {
    const board = main.querySelector('.weekly-layout');
    if (board) board.dataset.placing = String(Boolean(placement));
    const ready = main.querySelector('#week-next-block');
    ready?.setAttribute('aria-pressed', String(placement?.kind === 'new' && placement.scope === 'step'));
    const action = placement ? activePlacement() : undefined;
    for (const button of main.querySelectorAll('[data-week-slot]')) {
      if (!action) {
        delete button.dataset.availability;
        button.removeAttribute('aria-disabled');
        continue;
      }
      const available = !action.rules.issue(slotsFor(slotFor(button), action.count));
      button.dataset.availability = available ? 'available' : 'unavailable';
      if (available) button.removeAttribute('aria-disabled');
      else button.setAttribute('aria-disabled', 'true');
    }
  }

  function activePlacement() {
    const { plan, course, block } = current();
    return preparePlacement(course, plan, block, placement);
  }

  function chooseNew(button, scope = 'step') {
    const { block } = current();
    if (block.steps[0]?.key !== button.dataset.weekPick) return false;
    const keys = selectedSteps(block.steps, scope).map(({ key }) => key);
    placement = { kind: 'new', scope, keys };
    updateSelection();
    return true;
  }

  function placementHint() {
    const action = activePlacement();
    const earliest = action?.rules.earliest;
    return earliest && canBookSession(earliest)
      ? 'The earliest start after prerequisites is ' + bookingTimeLabel(earliest) + '.'
      : 'Choose a day and time on the grid.';
  }

  function apply(slot) {
    if (!placement) return false;
    const action = activePlacement();
    if (!action) {
      feedback('Your schedule changed. Choose a fresh block.');
      placement = undefined;
      redraw();
      return false;
    }
    const { existing, selected: steps, rules, other, count } = action;
    const slots = slotsFor(slot, count);
    const issue = rules.issue(slots);
    if (issue) {
      feedback(issue);
      error.textContent = issue;
      return false;
    }

    const added = existing ? [{ ...existing, ...slot }] : steps.map((step, index) => scheduledStep(step, slots[index]));
    saveStudyPlan([...other, ...added]);
    const destination = weekOf(dateFor(slot.date));
    const preserve = dayKey(week ?? weekOf(new Date())) === dayKey(destination);
    week = destination;
    message = existing ? 'Booking moved.' : steps.length === 1 ? 'Activity scheduled.' : steps.length + ' activities scheduled.';
    if (!existing) requestedExamId = undefined;
    placement = undefined;
    if (dialog.open) dialog.close();
    redraw({ preserve, focus: '#week-next-block' });
    return true;
  }

  function showDetails(trigger, session, slot, scope = 'step') {
    launcher = trigger;
    error.textContent = '';
    duration.textContent = '';
    remove.hidden = move.hidden = !session;
    if (session) {
      const { title: name, steps } = describeStudySession(session);
      const { course } = current();
      const next = course.find(({ key, unlocked }) => unlocked && bookingKeys(session).includes(key));
      title.textContent = name;
      details.innerHTML = steps.map(({ label, title: topic }) => `<li>${label} · ${topic}</li>`).join('');
      openActivity.hidden = !next;
      if (next) openActivity.href = next.exam ? '#mock-test/' + session.id : next.href;
      submit.textContent = 'Save time';
      placement = { kind: 'move', id: session.id };
    } else {
      const ready = main.querySelector('#week-next-block');
      if (!ready || !chooseNew(ready, scope)) return;
      const { selected: steps, rules, count } = activePlacement();
      title.textContent = steps.length === 1 ? 'Pick a time' : 'Pick a time for ' + count + ' activities';
      details.innerHTML = steps.map((step) => `<li>${step.label ? step.label + ' · ' : ''}${step.title}</li>`).join('');
      if (steps.length > 1) duration.textContent = `${count} activities · ${durationLabel(count)}`;
      openActivity.hidden = true;
      submit.textContent = 'Schedule';
      if (!slot) {
        const now = new Date();
        const start = week ?? weekOf(now);
        const earliest = rules.earliest ? dateFor(rules.earliest.date) : now;
        const firstDay = [start, now, earliest].sort((a, b) => b - a)[0];
        const days = Array.from({ length: 7 }, (_, index) => offsetDay(firstDay, index));
        slot = suggestedTime(days, rules, count, now)
          ?? { date: dayKey(firstDay), time: '09:00' };
      }
    }
    date.min = dayKey();
    date.value = slot.date;
    time.value = slot.time;
    checkDialogTime();
    dialog.showModal();
    title.focus();
  }

  function slotFor(button) {
    return { date: button.closest('[data-week-day]').dataset.weekDay, time: button.dataset.weekSlot };
  }

  function clearDropTarget() {
    dropTarget?.removeAttribute('data-drop-target');
    dropTarget = undefined;
  }

  main.addEventListener('click', ({ target }) => {
    if (suppressClick) return;
    const request = target.closest('[data-open-planner]');
    if (request) {
      requestedExamId = getMockExam(request.dataset.examId)?.id;
      placement = undefined;
      message = '';
      location.hash = '#study-plan';
      return;
    }
    const nav = target.closest('[data-week-nav]');
    if (nav) {
      const now = new Date();
      const delta = nav.dataset.weekNav;
      week = delta === 'today' ? weekOf(now) : offsetDay(week ?? weekOf(now), Number(delta) * 7);
      redraw({ preserve: false, focus: '#' + nav.id });
      return;
    }
    const control = target.closest('[data-week-batch]');
    if (control) {
      showDetails(control, undefined, undefined, control.dataset.weekBatch);
      return;
    }
    const picker = target.closest('[data-week-pick]');
    if (picker) {
      if (placement?.kind === 'new' && placement.scope === 'step' && placement.keys[0] === picker.dataset.weekPick) {
        placement = undefined;
        updateSelection();
        feedback('');
      } else {
        if (chooseNew(picker)) feedback(placementHint());
      }
      return;
    }
    const event = target.closest('[data-week-event]');
    if (event) {
      const session = readStudyPlan().sessions.find(({ id }) => id === event.dataset.weekEvent);
      if (session) showDetails(event, session, session);
      return;
    }
    const choose = target.closest('[data-week-choose]');
    if (choose) {
      showDetails(choose);
      return;
    }
    const slot = target.closest('[data-week-slot]');
    if (!slot) return;
    if (placement) apply(slotFor(slot));
    else if (main.querySelector('#week-next-block')) showDetails(slot, undefined, slotFor(slot));
  });

  main.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const picker = event.target.closest('[data-week-pick]');
    const booking = event.target.closest('[data-week-event]');
    if (picker || booking) drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, picker, booking };
  });

  document.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.pointerId) return;
    const { clientX: x, clientY: y } = event;
    if (!drag.ghost) {
      if (Math.hypot(x - drag.x, y - drag.y) < 6) return;
      const source = drag.picker ?? drag.booking;
      if (drag.picker) {
        if (!chooseNew(source)) {
          drag = undefined;
          return;
        }
      } else {
        placement = { kind: 'move', id: source.dataset.weekEvent };
        updateSelection();
      }
      feedback(placementHint());
      const ghost = document.createElement('div');
      ghost.className = 'weekly-drag-ghost weekly-piece';
      ghost.dataset.module = source.dataset.module;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.innerHTML = source.innerHTML;
      document.body.append(ghost);
      drag.ghost = ghost;
    }
    event.preventDefault();
    const ghostX = Math.min(x + 9, window.innerWidth - drag.ghost.offsetWidth - 4);
    const ghostY = Math.min(y + 9, window.innerHeight - drag.ghost.offsetHeight - 4);
    drag.ghost.style.transform = `translate(${ghostX}px, ${ghostY}px)`;
    const under = document.elementFromPoint(x, y);
    const scroller = under?.closest('.weekly-scroll');
    if (scroller) {
      const rect = scroller.getBoundingClientRect();
      if (y < rect.top + 65) scroller.scrollTop -= 12;
      else if (y > rect.bottom - 26) scroller.scrollTop += 12;
      if (x < rect.left + 60) scroller.scrollLeft -= 12;
      else if (x > rect.right - 22) scroller.scrollLeft += 12;
    }
    const slot = document.elementFromPoint(x, y)?.closest('[data-week-slot]');
    if (slot === dropTarget) return;
    clearDropTarget();
    dropTarget = slot;
    slot?.setAttribute('data-drop-target', '');
  });

  function finishDrag(event) {
    if (event.pointerId !== drag?.pointerId) return;
    const { ghost } = drag;
    drag = undefined;
    if (!ghost) return;
    event.preventDefault();
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const target = event.type === 'pointerup' ? dropTarget : undefined;
    ghost.remove();
    clearDropTarget();
    if (target) apply(slotFor(target));
    placement = undefined;
    updateSelection();
  }

  document.addEventListener('pointerup', finishDrag);
  document.addEventListener('pointercancel', finishDrag);

  main.addEventListener('focusin', ({ target }) => {
    if (!target.matches('[data-week-slot]')) return;
    main.querySelector('.weekly-slot[tabindex="0"]')?.setAttribute('tabindex', '-1');
    target.tabIndex = 0;
  });
  main.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && placement) {
      placement = undefined;
      updateSelection();
      feedback('');
    }
    const slot = event.target.closest('[data-week-slot]');
    if (!slot) return;
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    const [column, row] = direction;
    const { date, time } = slotFor(slot);
    const index = slotMinutes({ time }) / blockMinutes + row;
    if (index < 0 || index >= slotsPerDay) return;
    const nextDate = dayKey(offsetDay(dateFor(date), column));
    main.querySelector(`[data-week-day="${nextDate}"] [data-week-slot="${timeAt(index)}"]`)?.focus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    apply({ date: date.value, time: time.value });
  });

  function checkDialogTime() {
    const action = activePlacement();
    error.textContent = action?.rules.issue(slotsFor({ date: date.value, time: time.value }, action.count)) ?? 'Choose an activity to schedule.';
  }

  date.addEventListener('change', checkDialogTime);
  time.addEventListener('change', checkDialogTime);

  move.addEventListener('click', () => {
    launcher = undefined;
    dialog.close();
    updateSelection();
    feedback('Choose a new time on the grid.');
  });
  remove.addEventListener('click', () => {
    saveStudyPlan(readStudyPlan().sessions.filter(({ id }) => id !== placement?.id));
    placement = undefined;
    dialog.close();
    feedback('Booking removed.');
    redraw({ focus: '#week-next-block' });
  });
  openActivity.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-plan-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!launcher) return;
    placement = undefined;
    updateSelection();
    if (launcher.isConnected) launcher.focus({ preventScroll: true });
    launcher = undefined;
  });
}
