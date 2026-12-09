import { reviewerArt } from './reviewer/art.js';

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

export function modulePathMarkup({ module, topics, next, total }) {
  const steps = topics.flatMap(({ steps }) => steps);
  const stops = steps.map((step, index) => {
    const { kind, title, done, href, prerequisite, detail, lockedDetail } = step;
    const locked = !done && prerequisite === false;
    const state = done ? 'complete' : step === next ? 'next' : locked ? 'locked' : 'upcoming';
    const { position, trail } = trailStop(index, total);
    const badge = state === 'next' ? 'Next' : state === 'complete' ? '✓' : '';
    const label = stepNames[kind];
    const content = `<div class="knowledge-stop-art" aria-hidden="true">
      <span class="knowledge-marker" data-marker="${state}">
        ${reviewerArt(kind)}
        ${badge ? `<span class="knowledge-marker-tag">${badge}</span>` : ''}
      </span>
    </div>
    <div class="knowledge-stop-copy">
      ${kind === 'reviewer' ? `<p class="eyebrow module-number">${label}</p>` : ''}
      <h3>${kind === 'reviewer' ? title : `${label}<span class="sr-only"> for ${title}</span>`}</h3>
      <p>${done ? 'Complete' : locked ? lockedDetail : detail}</p>
    </div>`;
    const attrs = `class="knowledge-stop-link" data-knowledge-state="${state}"`;
    return `<li class="knowledge-stop" style="--stop-position:${position}%">
      ${trail}
      ${locked ? `<div ${attrs}>${content}</div>` : `<a ${attrs} href="${href}"${step === next ? ' aria-current="step"' : ''}>${content}</a>`}
    </li>`;
  }).join('');

  return `<section class="module-path" data-module="${module.id}" aria-labelledby="module-path-heading">
    <h2 id="module-path-heading">Learning path</h2>
    <ol class="knowledge-map" role="list">${stops}</ol>
  </section>`;
}
