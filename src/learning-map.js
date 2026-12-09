import reviewerIcon from './assets/path-reviewer.svg';
import flashcardsIcon from './assets/path-flashcards.svg';
import quizIcon from './assets/path-quiz.svg';

const route = [55, 104, 127, 86, 39, 70, 121];

export function trailStop(index, total) {
  const x = route[index % route.length];
  const before = route[(index - 1) % route.length];
  const after = route[(index + 1) % route.length];
  const start = index ? `M${(before + x) / 2} 0 Q${x} 25 ${x} 50` : `M${x} 50`;
  const end = index + 1 < total ? ` Q${x} 75 ${(x + after) / 2} 100` : '';
  return {
    position: x / 1.6,
    trail: `<svg class="knowledge-trail" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="${start}${end}" vector-effect="non-scaling-stroke"/>
    </svg>`,
  };
}

const stepNames = { reviewer: 'Reviewer', flashcards: 'Flashcards', quiz: 'Quiz' };
export const stepIcons = { reviewer: reviewerIcon, flashcards: flashcardsIcon, quiz: quizIcon };
export const lockIcon = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="2"/></svg>';

export function modulePathMarkup({ module, topics, next, total }) {
  const steps = topics.flatMap(({ steps }) => steps);
  const stops = steps.map((step, index) => {
    const { kind, title, done, href, unlocked, detail, lockedDetail } = step;
    const locked = !unlocked;
    const state = locked ? 'locked' : done ? 'complete' : step === next ? 'next' : 'upcoming';
    const { position, trail } = trailStop(index, total);
    const badge = state === 'next' ? 'Next' : state === 'complete' ? '✓' : locked ? lockIcon : '';
    const label = stepNames[kind];
    const content = `<div class="knowledge-stop-art" aria-hidden="true">
      <span class="knowledge-marker" data-marker="${state}">
        <img class="path-step-icon" src="${stepIcons[kind]}" width="64" height="64" alt="">
        ${badge ? `<span class="knowledge-marker-tag">${badge}</span>` : ''}
      </span>
    </div>
    <div class="knowledge-stop-copy">
      ${kind === 'reviewer' ? `<p class="eyebrow module-number">${label}</p>` : ''}
      <h3>${kind === 'reviewer' ? title : `${label}<span class="sr-only"> for ${title}</span>`}</h3>
      <p>${locked ? lockedDetail : done ? 'Complete' : detail}</p>
    </div>`;
    const attrs = `class="knowledge-stop-link" data-knowledge-state="${state}"`;
    return `<li class="knowledge-stop" data-step-kind="${kind}" style="--stop-position:${position}%">
      ${trail}
      ${locked ? `<div ${attrs}>${content}</div>` : `<a ${attrs} href="${href}"${step === next ? ' aria-current="step"' : ''}>${content}</a>`}
    </li>`;
  }).join('');

  return `<section class="module-path" data-module="${module.id}" aria-labelledby="module-path-heading">
    <h2 id="module-path-heading">Learning path</h2>
    <ol class="knowledge-map" role="list">${stops}</ol>
  </section>`;
}
