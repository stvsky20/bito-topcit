import { cartridge, mockTestIcon, navigationArrow } from './artwork.js';
import { stepIcons } from './learning-map.js';
import { getMockExam, mockExamLink } from './practice/mock-exams.js';
import { blockMinutes, bookingKeys, courseScheduleSteps, nextStudyBlock, placementIssue, scheduledStep, shiftSlot, slotMinutes } from './study-planner.js';
import { dateFor, dayKey, describeStudySession, isMockTest, offsetDay, readStudyPlan, saveStudyPlan, sessionSlot, sessionTime } from './study-plan.js';

const rangeDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const dayName = new Intl.DateTimeFormat('en', { weekday: 'short' });
const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });
const hourLabel = new Intl.DateTimeFormat('en', { hour: 'numeric' });
const slotsPerDay = 24 * 60 / blockMinutes;
const timeAt = (index) => String(Math.floor(index / 2)).padStart(2, '0') + (index % 2 ? ':30' : ':00');
let week;
let requestedExamId;
let scope = 'step';
let placement;
let message = '';

function weekOf(date) {
  return offsetDay(date, -((date.getDay() + 6) % 7));
}

export function resetStudyWeek() {
  week = undefined;
  requestedExamId = undefined;
  scope = 'step';
  placement = undefined;
  message = '';
}

function activityIcon(kind, module) {
  if (kind === 'mock-test') return mockTestIcon;
  if (stepIcons[kind]) return `<img src="${stepIcons[kind]}" width="38" height="38" alt="">`;
  if (module) return cartridge(module, 'available');
  return '';
}

function selectedSteps(steps) {
  if (scope === 'module') return steps;
  if (scope === 'topic') return steps.filter(({ topicId }) => topicId === steps[0]?.topicId);
  return steps.slice(0, 1);
}

function trayMarkup(block, course) {
  const { steps } = block;
  const first = steps[0];
  if (!first) return `<div class="weekly-tray weekly-tray-empty">${mockTestIcon}<p>${block.message}</p></div>`;
  const selected = selectedSteps(steps);
  const earlierTopic = selected.length > 1;
  const heading = first.module?.title ?? first.exam.title;
  const module = first.module?.id ?? 'mock-exam';
  const firstPreview = `<button id="week-next-block" class="weekly-piece" type="button"
      data-week-pick="${first.key}" data-module="${module}" aria-pressed="${placement?.kind === 'new'}">
    ${activityIcon(first.kind, first.module)}
    <span><strong>${earlierTopic ? selected.length + ' activities' : first.label ?? 'Mock test'}</strong>
    <span>${earlierTopic && scope === 'module' ? first.module.title : first.title}</span></span>
    <span class="weekly-grip" aria-hidden="true">⠿</span>
  </button>`;
  const shown = course.slice(course.indexOf(selected.at(-1)) + 1).filter((step) => !step.done).slice(0, 2);
  const scopeButtons = [
    ['step', 'Step'],
    ['topic', 'Topic'],
    ['module', 'Module'],
  ].filter(([key]) => key !== 'topic' || steps.filter(({ topicId }) => topicId === first.topicId).length > 1);
  return `<aside class="weekly-tray" aria-label="Available study blocks" data-module="${module}">
    <div class="weekly-tray-title">${first.module ? cartridge(first.module, 'available') : mockTestIcon}<div><p class="eyebrow">Next to plan</p><h3>${heading}</h3></div></div>
    ${steps.length > 1 ? `<div class="weekly-scope" role="group" aria-label="Activities per drop">${scopeButtons.map(([value, label]) =>
      `<button type="button" data-week-scope="${value}" aria-pressed="${scope === value}">${label}</button>`).join('')}</div>` : ''}
    ${firstPreview}
    ${shown.length ? `<div class="weekly-later" aria-label="Later in the course">${shown.map((step) =>
      `<div class="weekly-piece" data-module="${step.module?.id ?? 'mock-exam'}">${activityIcon(step.kind, step.module)}<span><strong>${step.label ?? 'Mock test'}</strong><span>${step.title}</span></span></div>`).join('')}</div>` : ''}
    <button class="button secondary weekly-choose" type="button" id="week-choose-time" data-week-choose>Choose a time</button>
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

function weekGrid(days, sessions, studied, course, now) {
  const today = dayKey(now);
  const appointments = sessions.filter(({ date }) => days.some((day) => dayKey(day) === date))
    .sort((a, b) => sessionSlot(a).localeCompare(sessionSlot(b)));
  const navDate = days.find((day) => dayKey(day) >= today) ?? days[0];
  const startTime = appointments[0]?.time ?? '09:00';
  const startRow = Math.floor(slotMinutes({ time: startTime }) / blockMinutes);
  return `<div class="weekly-scroll" data-default-row="${Math.max(0, startRow - 1)}">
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
              const tab = date === navDate && index === startRow ? 0 : -1;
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
  const block = nextStudyBlock(course, sessions, requestedExamId);
  return `<section class="dash-panel weekly-planner" aria-labelledby="study-plan">
    <header class="weekly-heading">
      <div><h2 id="study-plan" tabindex="-1" data-dashboard-section="study-plan">Study schedule</h2>
      <p>Drag a block to a time, or select it and choose a slot.</p></div>
      <div class="weekly-navigation">
        <button id="week-today" class="button secondary" type="button" data-week-nav="today">Today</button>
        <button id="week-back" class="button secondary calendar-nav" type="button" data-week-nav="-1" aria-label="Previous week">${navigationArrow('left')}</button>
        <button id="week-forward" class="button secondary calendar-nav" type="button" data-week-nav="1" aria-label="Next week">${navigationArrow()}</button>
      </div>
    </header>
    <div class="weekly-layout" data-placing="${Boolean(placement)}">
      ${trayMarkup(block, course)}
      <div class="weekly-board">
        <h3 id="week-range" aria-live="polite">${title}</h3>
        ${weekGrid(days, sessions, studied, course, now)}
      </div>
    </div>
    <p class="weekly-status" role="status" id="weekly-status">${message}</p>
    <ul class="weekly-key" aria-label="Calendar symbols"><li><span class="weekly-key-study"></span> Study</li><li><span class="weekly-key-exam"></span> Mock test</li><li><span class="weekly-key-done">✓</span> Studied</li></ul>
  </section>`;
}

function defaultScroll(grid) {
  return (Number(grid.dataset.defaultRow) || 0) * grid.querySelector('.weekly-slot').offsetHeight;
}

export function initializeWeekScroll(main) {
  const grid = main.querySelector('.weekly-scroll');
  if (grid) grid.scrollTop = defaultScroll(grid);
}

export function connectStudyCalendar(getProgress, refresh) {
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#planner');
  const form = dialog.querySelector('form');
  const date = form.elements.namedItem('date');
  const time = form.elements.namedItem('time');
  const title = dialog.querySelector('h2');
  const details = dialog.querySelector('[data-week-details]');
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
    if (focus) main.querySelector(focus)?.focus({ preventScroll: true });
  }

  function feedback(text) {
    message = text;
    const status = main.querySelector('#weekly-status');
    if (status) status.textContent = text;
  }

  function updateSelection() {
    const board = main.querySelector('.weekly-layout');
    if (board) board.dataset.placing = String(Boolean(placement));
    const ready = main.querySelector('#week-next-block');
    ready?.setAttribute('aria-pressed', String(placement?.kind === 'new'));
  }

  function chooseNew(button) {
    placement = { kind: 'new', key: button.dataset.weekPick };
    updateSelection();
  }

  function apply(slot) {
    if (!placement) return false;
    const { plan, course, block } = current();
    const existing = placement.kind === 'move' ? plan.find(({ id }) => id === placement.id) : undefined;
    const steps = placement.kind === 'new' && block.steps[0]?.key === placement.key ? selectedSteps(block.steps) : [];
    if (!existing && !steps.length) {
      feedback('Your schedule changed. Choose a fresh block.');
      placement = undefined;
      redraw();
      return false;
    }
    const slots = existing ? [slot] : steps.map((_, index) => shiftSlot(slot, index * blockMinutes));
    const other = existing ? plan.filter(({ id }) => id !== existing.id) : plan;
    const keys = existing ? bookingKeys(existing) : steps.map(({ key }) => key);
    const issue = placementIssue(course, other, keys, slots);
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
    if (!existing) {
      requestedExamId = undefined;
      scope = 'step';
    }
    placement = undefined;
    if (dialog.open) dialog.close();
    redraw({ preserve, focus: '#week-next-block' });
    return true;
  }

  function showDetails(trigger, session, slot) {
    launcher = trigger;
    error.textContent = '';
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
      const steps = selectedSteps(current().block.steps);
      title.textContent = 'Schedule activity';
      details.innerHTML = steps.map((step) => `<li>${step.label ? step.label + ' · ' : ''}${step.title}</li>`).join('');
      openActivity.hidden = true;
      submit.textContent = 'Schedule';
      const ready = main.querySelector('#week-next-block');
      if (!ready) return;
      chooseNew(ready);
    }
    date.min = dayKey();
    date.value = slot.date;
    time.value = slot.time;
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
      scope = 'step';
      message = '';
      location.hash = '#study-plan';
      return;
    }
    const nav = target.closest('[data-week-nav]');
    if (nav) {
      const now = new Date();
      const delta = nav.dataset.weekNav;
      week = delta === 'today' ? weekOf(now) : offsetDay(week ?? weekOf(now), Number(delta) * 7);
      redraw({ preserve: true, focus: '#' + nav.id });
      return;
    }
    const control = target.closest('[data-week-scope]');
    if (control) {
      scope = control.dataset.weekScope;
      redraw({ focus: `[data-week-scope="${scope}"]` });
      return;
    }
    const picker = target.closest('[data-week-pick]');
    if (picker) {
      if (placement?.kind === 'new' && placement.key === picker.dataset.weekPick) {
        placement = undefined;
        updateSelection();
        feedback('');
      } else {
        chooseNew(picker);
        feedback('Choose a day and time on the grid.');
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
      const firstDay = week ?? weekOf(new Date());
      const tomorrow = offsetDay(new Date(), 1);
      const preferred = { date: dayKey(firstDay > tomorrow ? firstDay : tomorrow), time: '19:00' };
      showDetails(choose, undefined, preferred);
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
      if (drag.picker) chooseNew(source);
      else placement = { kind: 'move', id: source.dataset.weekEvent };
      updateSelection();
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
