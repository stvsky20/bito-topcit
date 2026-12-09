import { navigationArrow } from './artwork.js';
import { dateFor, dayKey, offsetDay, sessionTime } from './study-plan.js';
import { blockMinutes, bookingTimeLabel, slotMinutes } from './study-planner.js';

const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
const dayLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dayParts = ['Overnight', 'Morning', 'Afternoon', 'Evening'];
const dayKeys = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const clockHour = new Intl.DateTimeFormat('en', { hour: 'numeric' });
const twoDigits = (number) => String(number).padStart(2, '0');

const standardTimes = Array.from({ length: 1440 / blockMinutes }, (_, index) => {
  const minutes = index * blockMinutes;
  return [Math.floor(minutes / 60), minutes % 60].map(twoDigits).join(':');
});

function monthOf(date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1, 12);
}

export function connectStudyBooking(form, getRules) {
  const date = form.elements.namedItem('date');
  const time = form.elements.namedItem('time');
  const monthName = form.querySelector('#booking-month');
  const dates = form.querySelector('[data-picker-dates]');
  const times = form.querySelector('[data-picker-times]');
  const selectedDay = form.querySelector('[data-picker-day]');
  const summary = form.querySelector('[data-picker-summary]');
  const error = form.querySelector('[data-week-error]');
  const submit = form.querySelector('[type="submit"]');
  const custom = form.querySelector('[data-picker-custom]');
  const hour = custom.querySelector('[data-picker-hour]');
  const minute = custom.querySelector('[data-picker-minute]');
  hour.innerHTML = Array.from({ length: 24 }, (_, value) =>
    `<option value="${twoDigits(value)}">${clockHour.format(new Date(2000, 0, 1, value))}</option>`).join('');
  minute.innerHTML = Array.from({ length: 60 }, (_, value) => `<option>${twoDigits(value)}</option>`).join('');
  const previous = form.querySelector('[data-picker-month="-1"]');
  const next = form.querySelector('[data-picker-month="1"]');
  previous.innerHTML = navigationArrow('left');
  next.innerHTML = navigationArrow();
  let month;
  let today;
  let originalTime;
  let rules;

  function availableTimes(day) {
    const extras = [originalTime, time.value].filter(Boolean);
    const candidates = [...new Set([...standardTimes, ...extras, ...(rules?.boundaryTimes(day) ?? [])])].sort();
    return rules ? candidates.filter((candidate) => !rules.issue({ date: day, time: candidate })) : [];
  }

  function renderDates(focusDay) {
    monthName.textContent = monthLabel.format(month);
    previous.disabled = month <= monthOf(dateFor(today));
    const start = offsetDay(month, -((month.getDay() + 6) % 7));
    const days = Array.from({ length: 42 }, (_, index) => {
      const day = offsetDay(start, index);
      const key = dayKey(day);
      const inMonth = day.getMonth() === month.getMonth();
      return { day, key, inMonth, available: inMonth && availableTimes(key).length > 0 };
    });
    const tabDay = focusDay ?? days.find(({ key, inMonth }) => inMonth && key === date.value)?.key
      ?? days.find(({ available }) => available)?.key ?? dayKey(month);
    const headers = weekdays.map((day) => `<span role="columnheader">${day}</span>`).join('');
    const rows = Array.from({ length: 6 }, (_, index) => days.slice(index * 7, index * 7 + 7)
      .map(({ day, key, inMonth, available }) => inMonth
        ? `<div role="gridcell" aria-selected="${key === date.value}">
          <button type="button" data-picker-date="${key}" tabindex="${key === tabDay ? 0 : -1}"
            aria-label="${dayLabel.format(day)}" ${key === today ? 'aria-current="date"' : ''}
            ${available ? '' : 'aria-disabled="true"'}>${day.getDate()}</button>
        </div>`
        : '<span role="gridcell"></span>').join(''));
    dates.innerHTML = `<div role="row" class="booking-weekdays">${headers}</div>`
      + rows.map((row) => `<div role="row">${row}</div>`).join('');
    if (focusDay) dates.querySelector(`[data-picker-date="${focusDay}"]`)?.focus({ preventScroll: true });
  }

  function updateSummary() {
    const slot = { date: date.value, time: time.value };
    submit.disabled = !time.value || !rules || Boolean(rules.issue(slot));
    summary.textContent = submit.disabled ? 'Choose an available date and time.' : bookingTimeLabel(slot);
  }

  function syncExactTime() {
    [hour.value, minute.value] = (time.value || '09:00').split(':');
  }

  function scrollToTime() {
    const selected = times.querySelector('input:checked');
    if (!selected || !times.clientHeight) return;
    const { top } = times.getBoundingClientRect();
    times.scrollTop += selected.getBoundingClientRect().top - top - 48;
  }

  function renderTimes() {
    const options = availableTimes(date.value);
    selectedDay.textContent = dayLabel.format(dateFor(date.value));
    times.innerHTML = dayParts.map((label, index) => {
      const group = options.filter((option) => Math.floor(slotMinutes({ time: option }) / 360) === index);
      if (!group.length) return '';
      return `<div class="booking-time-group" role="group" aria-label="${label}">
        <p aria-hidden="true">${label}</p>
        <div class="booking-time-options">${group.map((option) => `<label>
          <input type="radio" name="booking-time-choice" value="${option}" ${option === time.value ? 'checked' : ''}>
          <span>${sessionTime({ date: date.value, time: option })}</span>
        </label>`).join('')}</div>
      </div>`;
    }).join('') || '<p class="booking-no-times">No times available this day. Choose another date.</p>';
    times.scrollTop = 0;
    scrollToTime();
    syncExactTime();
    updateSummary();
  }

  form.addEventListener('click', ({ target }) => {
    const nav = target.closest('[data-picker-month]');
    if (nav) {
      month = monthOf(month, Number(nav.dataset.pickerMonth));
      renderDates();
      if (nav.disabled) dates.querySelector('[tabindex="0"]')?.focus();
      return;
    }
    const button = target.closest('[data-picker-date]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    date.value = button.dataset.pickerDate;
    rules = getRules();
    const options = availableTimes(date.value);
    if (!options.includes(time.value)) time.value = options.find((option) => option >= '09:00') ?? options[0] ?? '';
    error.textContent = '';
    renderDates(date.value);
    renderTimes();
  });

  dates.addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-picker-date]');
    const offset = dayKeys[event.key];
    if (!button || !offset) return;
    event.preventDefault();
    const candidate = offsetDay(dateFor(button.dataset.pickerDate), offset);
    if (monthOf(candidate) < monthOf(dateFor(today))) return;
    month = monthOf(candidate);
    renderDates(dayKey(candidate));
  });

  times.addEventListener('change', ({ target }) => {
    time.value = target.value;
    rules = getRules();
    error.textContent = '';
    syncExactTime();
    updateSummary();
  });

  custom.addEventListener('change', () => {
    time.value = hour.value + ':' + minute.value;
    rules = getRules();
    const issue = rules?.issue({ date: date.value, time: time.value });
    const selected = times.querySelector('input:checked');
    if (selected) selected.checked = false;
    error.textContent = issue ?? '';
    updateSummary();
  });

  return {
    open(slot) {
      today = dayKey();
      rules = getRules();
      custom.open = false;
      originalTime = slot.time;
      date.value = slot.date;
      time.value = rules?.issue(slot) ? '' : slot.time;
      month = monthOf(dateFor(slot.date < today ? today : slot.date));
      renderDates();
      renderTimes();
      if (!time.value && rules) error.textContent = rules.issue(slot);
    },
    scrollToTime,
  };
}
