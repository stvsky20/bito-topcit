import welcomeArt from './assets/bito-welcome.webp';
import jumpSprites from './assets/bito-jump-sprites.png';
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

export function animatedWelcome() {
  // Each sprite uses the same scale and floor line, with extra room around the limbs.
  const frames = [
    { pose: 'crouch', left: 58, top: 181, width: 529, height: 415, y: 176 },
    { pose: 'stretch', left: 668, top: 10, width: 475, height: 585, y: 31 },
    { pose: 'tuck', left: 59, top: 651, width: 526, height: 482, y: 122 },
    { pose: 'land', left: 618, top: 728, width: 603, height: 470, y: 132 },
  ];
  const scale = 0.8;
  return `<svg class="art bito-jump" viewBox="0 0 476 512" width="476" height="512" aria-hidden="true" focusable="false">
    <defs><image id="bito-jump-sheet" href="${jumpSprites}" width="1254" height="1254"/></defs>
    <image class="bito-jump-rest" href="${welcomeArt}" width="476" height="512"/>
    <g class="bito-jump-motion">
      ${frames.map(({ pose, left, top, width, height, y }) => `
        <svg class="bito-jump-frame bito-jump-${pose}" x="${(476 - width * scale) / 2}" y="${y}"
          width="${width * scale}" height="${height * scale}" viewBox="${left} ${top} ${width} ${height}">
          <use href="#bito-jump-sheet"/>
        </svg>`).join('')}
    </g>
  </svg>`;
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
