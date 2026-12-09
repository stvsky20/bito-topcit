import welcomeArt from './assets/bito-welcome.webp';
import hintArt from './assets/bito-hint.webp';
import celebrateArt from './assets/bito-celebrate.webp';
import mockTestArt from './assets/mock-test.svg';
import terminalArt from './assets/cartridge-states.png';
import databaseArt from './assets/data-cartridge.webp';
import architectureArt from './assets/architecture-cartridge.webp';
import businessArt from './assets/business-cartridge.webp';
import communicationArt from './assets/communication-cartridge.webp';
import projectArt from './assets/project-cartridge.webp';
import integratedFieldArt from './assets/integrated-field-cartridge.webp';
import criticalThinkingArt from './assets/critical-thinking-cartridge.svg';

const mascotPoses = {
  welcome: { source: welcomeArt, width: 476 },
  hint: { source: hintArt, width: 407 },
  celebrate: { source: celebrateArt, width: 494 },
};

const artwork = {
  available: { source: terminalArt, sheetWidth: 1774, bounds: [32, 157, 543, 494] },
  completed: { source: terminalArt, sheetWidth: 1774, bounds: [614, 157, 540, 494] },
  locked: { source: terminalArt, sheetWidth: 1774, bounds: [1195, 157, 539, 494] },
};

const cartridges = {
  database: databaseArt,
  architecture: architectureArt,
  business: businessArt,
  communication: communicationArt,
  project: projectArt,
  integrated: integratedFieldArt,
  'critical-thinking': criticalThinkingArt,
};

export function illustration(name) {
  const pose = mascotPoses[name];
  if (pose) return `<img class="art mascot-art" src="${pose.source}" width="${pose.width}" height="512" alt="">`;

  const { source, sheetWidth, bounds: [x, y, w, h] } = artwork[name];
  return `
    <span class="art art--${name}" aria-hidden="true"
      style="--art-ratio:${w}/${h};--art-width:${sheetWidth / w * 100}%;--art-x:${-x / w * 100}%;--art-y:${-y / h * 100}%">
      <img src="${source}" alt="">
    </span>`;
}

export function cartridge(subject, state) {
  if (subject.cartridge === 'terminal') return illustration(state);

  return `<span class="data-cartridge" aria-hidden="true">
    <img src="${cartridges[subject.cartridge]}" alt="">
    ${state === 'completed' ? '<span class="cartridge-check">✓</span>' : ''}
  </span>`;
}

export const mockTestIcon = `<img class="mock-test-art" src="${mockTestArt}" alt="" width="192" height="192">`;

export function navigationArrow(direction = 'right') {
  return `<span class="navigation-arrow" data-direction="${direction}" aria-hidden="true"></span>`;
}
