import robotArt from './assets/bito-poses.png';
import terminalArt from './assets/cartridge-states.png';
import databaseArt from './assets/data-cartridge.webp';
import architectureArt from './assets/architecture-cartridge.webp';
import businessArt from './assets/business-cartridge.webp';
import communicationArt from './assets/communication-cartridge.webp';
import projectArt from './assets/project-cartridge.webp';
import integratedFieldArt from './assets/integrated-field-cartridge.webp';

const artwork = {
  welcome: { source: robotArt, sheetWidth: 1752, bounds: [32, 113, 556, 597] },
  hint: { source: robotArt, sheetWidth: 1752, bounds: [594, 87, 527, 619] },
  celebrate: { source: robotArt, sheetWidth: 1752, bounds: [1155, 107, 565, 590] },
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
};

export function illustration(name) {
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

export const mockTestIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/></svg>';
