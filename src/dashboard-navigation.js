export function connectDashboardNavigation(dashboard, rail, onSectionChange) {
  const headings = [...dashboard.querySelectorAll('[data-dashboard-section]')];
  const last = headings.at(-1);
  const stackedRail = window.matchMedia('(max-width: 760px)');
  const observer = new ResizeObserver(schedule);
  let frame;
  let offset;
  let active;

  function update() {
    const railHeight = stackedRail.matches ? rail.offsetHeight : 0;
    if (railHeight !== offset) {
      offset = railHeight;
      dashboard.style.setProperty('--dashboard-anchor-offset', `${offset + 12}px`);
    }

    const viewport = window.innerHeight;
    const readingLine = railHeight + Math.max(16, (viewport - railHeight) * .22);
    const scroller = document.scrollingElement ?? document.documentElement;
    const atTop = window.scrollY <= 1;
    const atBottom = Math.ceil(window.scrollY + viewport) >= scroller.scrollHeight - 2;
    const current = atTop ? headings[0]
      : atBottom && last.getBoundingClientRect().top < viewport ? last
        : headings.findLast((heading) => heading.getBoundingClientRect().top <= readingLine) ?? headings[0];

    if (current.dataset.dashboardSection !== active) {
      active = current.dataset.dashboardSection;
      onSectionChange(active);
    }
  }

  function schedule() {
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      update();
    });
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  observer.observe(dashboard);
  observer.observe(rail);
  update();

  return {
    update,
    disconnect() {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
