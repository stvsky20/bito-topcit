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

export function animatedWelcome() {
  const glove = 'M365 171 385 155 457 149 473 169 468 215 439 243 386 226 373 205Z';
  return `<svg class="art bito-idle" viewBox="0 0 476 512" width="476" height="512" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="bito-idle-glove"><path d="${glove}"/></clipPath>
      <clipPath id="bito-idle-body"><path clip-rule="evenodd" d="M0 0H476V512H0Z ${glove}"/></clipPath>
    </defs>
    <g class="bito-idle-pose">
      <image class="bito-idle-body" href="${welcomeArt}" width="476" height="512"/>
      <g class="bito-idle-wave">
        <image href="${welcomeArt}" width="476" height="512" clip-path="url(#bito-idle-glove)"/>
      </g>
      <g class="bito-idle-blink">
        <ellipse cx="176" cy="274" rx="34" ry="41" fill="#491150" transform="rotate(-12 176 274)"/>
        <ellipse cx="305" cy="250" rx="30" ry="40" fill="#491150" transform="rotate(-12 305 250)"/>
        <path d="M155 277q17-22 37-7m94-19q15-21 33-7" fill="none" stroke="#fff4db" stroke-width="8" stroke-linecap="round"/>
      </g>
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
