import { escapeHtml } from './join-example.js';

export function activityProgress({ label, value, total, status, context, sticky = false, tone = 'study' }) {
  return `<div class="activity-progress" data-tone="${tone}"${sticky ? ' data-sticky' : ''}>
    <div class="activity-progress-caption">
      <span>${escapeHtml(context)}</span>
      <strong data-progress-status>${escapeHtml(status)}</strong>
    </div>
    <progress aria-label="${escapeHtml(label)}" aria-valuetext="${escapeHtml(status)}" value="${value}" max="${total}"></progress>
  </div>`;
}

export function updateActivityProgress(root, value, status) {
  const bar = root.querySelector('progress');
  if (bar.value === value) return;
  bar.value = value;
  bar.setAttribute('aria-valuetext', status);
  root.querySelector('[data-progress-status]').textContent = status;
}

export function progressRing(value, total) {
  const percent = Math.round(value / total * 100);
  return `<span class="activity-ring" style="--ring-percent: ${percent}%" aria-hidden="true"><span>${percent}%</span></span>`;
}

export function connectActivityProgress(main, rail) {
  const reviewer = main.querySelector('.reviewer-page');
  const flashProgress = main.querySelector('.flash-review .activity-progress[data-sticky]');
  if (!reviewer && !flashProgress) return;

  let frame;
  const observer = new ResizeObserver(schedule);
  let measure;
  if (reviewer) {
    const finish = reviewer.querySelector('[data-finish-review]');
    const progress = reviewer.querySelector('.activity-progress');
    const backToTop = reviewer.querySelector('[data-reviewer-top]');
    measure = () => {
      const scroll = window.scrollY;
      backToTop.hidden = scroll < 180;
      const remaining = finish.getBoundingClientRect().bottom - document.documentElement.clientHeight;
      const distance = scroll + remaining;
      const percent = remaining <= 1 ? 100 : Math.floor(100 * Math.max(0, scroll) / distance);
      updateActivityProgress(progress, percent, percent + '% read');
    };
    window.addEventListener('scroll', schedule, { passive: true });
    observer.observe(reviewer);
  } else {
    measure = () => flashProgress.parentElement.style.setProperty('--activity-offset', rail.offsetHeight + 'px');
    observer.observe(rail);
  }

  function schedule() {
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      measure();
    });
  }

  window.addEventListener('resize', schedule);
  measure();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}
