import welcomeArt from './assets/bito-welcome.webp';
import hintArt from './assets/bito-hint.webp';
import celebrateArt from './assets/bito-celebrate.webp';
import mockTestArt from './assets/mock-test.svg';
import terminalArt from './assets/module-software.svg';
import databaseArt from './assets/module-database.svg';
import architectureArt from './assets/module-network.svg';
import businessArt from './assets/module-business.svg';
import communicationArt from './assets/module-communication.svg';
import projectArt from './assets/module-project.svg';
import integratedFieldArt from './assets/module-integrated.svg';
import criticalThinkingArt from './assets/module-critical-thinking.svg';

const mascotPoses = {
  welcome: { source: welcomeArt, width: 476 },
  hint: { source: hintArt, width: 407 },
  celebrate: { source: celebrateArt, width: 494 },
};

const cartridges = {
  terminal: terminalArt,
  database: databaseArt,
  architecture: architectureArt,
  business: businessArt,
  communication: communicationArt,
  project: projectArt,
  integrated: integratedFieldArt,
  'critical-thinking': criticalThinkingArt,
};

export function illustration(name) {
  const { source, width } = mascotPoses[name];
  return `<img class="art mascot-art" src="${source}" width="${width}" height="512" alt="">`;
}

export function cartridge(subject, state) {
  return `<span class="data-cartridge" aria-hidden="true">
    <img src="${cartridges[subject.cartridge]}" width="80" height="80" alt="">
    ${state === 'completed' ? '<span class="cartridge-check">✓</span>' : ''}
  </span>`;
}

export const mockTestIcon = `<img class="mock-test-art" src="${mockTestArt}" alt="" width="192" height="192">`;

export function navigationArrow(direction = 'right') {
  return `<span class="navigation-arrow" data-direction="${direction}" aria-hidden="true"></span>`;
}
