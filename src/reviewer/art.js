const symbols = {
  reviewer: '<path d="M6 12h11c4 0 6 1 7 3 1-2 3-3 7-3h11v24H31c-4 0-6 2-7 4-1-2-3-4-7-4H6Z" fill="var(--module-edge)"/><path d="M6 8h11c4 0 6 1 7 3 1-2 3-3 7-3h11v24H31c-4 0-6 2-7 4-1-2-3-4-7-4H6Z" fill="var(--module-color)"/><path d="M24 14v15m-13-13h7m-7 6h7m12-6h7m-7 6h7" stroke="var(--bito-white)" stroke-width="2.5" stroke-linecap="round"/>',
  flashcards: '<rect x="14" y="5" width="25" height="31" rx="5" transform="rotate(10 26 20)" fill="var(--module-edge)"/><rect x="7" y="11" width="25" height="31" rx="5" transform="rotate(-8 19 26)" fill="var(--module-color)"/><path d="m12 19 13-2m-12 9 10-1m-9 7 7-1" stroke="var(--bito-white)" stroke-width="3" stroke-linecap="round"/>',
  quiz: '<rect x="9" y="11" width="30" height="33" rx="6" fill="var(--module-edge)"/><rect x="9" y="8" width="30" height="32" rx="6" fill="var(--module-color)"/><rect x="17" y="4" width="14" height="9" rx="4" fill="var(--module-edge)"/><path d="m16 25 5 5 11-12" fill="none" stroke="var(--bito-white)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  terminal: '<rect x="5" y="9" width="38" height="31" rx="9" fill="#42247e"/><rect x="5" y="6" width="38" height="30" rx="9" fill="#7950d8"/><rect x="10" y="11" width="28" height="20" rx="5" fill="#352062"/><path d="m16 17 5 4-5 4m9 0h6" stroke="#ffdf9c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  diagram: '<path d="M24 18v8m-12 5v-5h24v5" stroke="#7452ad" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="15" y="6" width="18" height="13" rx="5" fill="#875adf"/><rect x="4" y="29" width="16" height="13" rx="5" fill="#75bfa7"/><rect x="28" y="29" width="16" height="13" rx="5" fill="#ffbf63"/><path d="M19 12h10M9 35h6m18 0h6" stroke="#fff5e2" stroke-width="2.5" stroke-linecap="round"/>',
  database: '<path d="M8 14h32v22c0 5-7 9-16 9S8 41 8 36V14Z" fill="#5744a0"/><path d="M8 13h32v20c0 5-7 9-16 9S8 38 8 33V13Z" fill="#8270d3"/><ellipse cx="24" cy="13" rx="16" ry="8" fill="#c6b7f8"/><path d="M9 23c3 5 23 8 30 0M10 32c5 5 22 7 28 0" stroke="#5744a0" stroke-width="3" stroke-linecap="round"/><circle cx="33" cy="22" r="2.5" fill="#ffca64"/>',
  signal: '<rect x="6" y="22" width="36" height="20" rx="8" fill="#403b89"/><rect x="6" y="19" width="36" height="19" rx="8" fill="#6875cb"/><path d="M12 12c7-7 17-7 24 0m-19 3c4-4 10-4 14 0" stroke="#6875cb" stroke-width="3.5" stroke-linecap="round"/><circle cx="15" cy="29" r="2.5" fill="#ffd17a"/><circle cx="23" cy="29" r="2.5" fill="#b4edcc"/><path d="M31 29h5" stroke="#efedff" stroke-width="2.5" stroke-linecap="round"/>',
  key: '<path d="M24 5c6 4 11 5 16 6v12c0 10-7 17-16 21C15 40 8 33 8 23V11c5-1 10-2 16-6Z" fill="#5740a5"/><path d="M24 5c6 4 11 5 16 6v10c0 9-7 15-16 19-9-4-16-10-16-19V11c5-1 10-2 16-6Z" fill="#9c78e6"/><path d="M24 16a5 5 0 0 1 2 10v5h-4v-5a5 5 0 0 1 2-10Z" fill="#fff0bf"/>',
  brief: '<rect x="6" y="15" width="36" height="26" rx="7" fill="#895330"/><rect x="6" y="12" width="36" height="26" rx="7" fill="#e5a65d"/><path d="M17 12V9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M8 24h32" stroke="#9c653e" stroke-width="4" stroke-linecap="round"/><rect x="20" y="20" width="8" height="9" rx="3" fill="#ffe8a9"/>',
  chart: '<rect x="6" y="7" width="36" height="35" rx="8" fill="#f0e5ff"/><path d="M13 35h23" stroke="#9a7cc9" stroke-width="3" stroke-linecap="round"/><rect x="15" y="23" width="5" height="11" rx="2.5" fill="#9664db"/><rect x="22" y="16" width="5" height="18" rx="2.5" fill="#66a88d"/><rect x="29" y="12" width="5" height="22" rx="2.5" fill="#f2ad51"/>',
  milestone: '<rect x="6" y="11" width="36" height="30" rx="9" fill="#4a58ab"/><rect x="6" y="8" width="36" height="30" rx="9" fill="#7682d8"/><path d="M7 18h34M15 6v7M33 6v7" stroke="#f7efff" stroke-width="3" stroke-linecap="round"/><path d="m24 20 7 7-7 7-7-7 7-7Z" fill="#ffc66d"/>',
};

export function reviewerArt(name) {
  return `<svg class="reviewer-art" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">${symbols[name]}</svg>`;
}

export function reviewerDiagram(id) {
  if (id === 'earned-value') return `
    <figure class="reviewer-figure">
      <figcaption>One project checkpoint</figcaption>
      <dl class="reviewer-stats">
        <div><dt>Planned value</dt><dd>100</dd></div>
        <div><dt>Earned value</dt><dd>80</dd></div>
        <div><dt>Actual cost</dt><dd>125</dd></div>
      </dl>
      <p>CPI = 80 ÷ 125 = 0.64. SPI = 80 ÷ 100 = 0.80.</p>
    </figure>`;

  return `<figure class="reviewer-figure">
    <figcaption>A distributed batch job</figcaption>
    <ol class="reviewer-flow" role="list">
      <li>${reviewerArt('database')}<span>Split logs across storage nodes</span></li>
      <li>${reviewerArt('terminal')}<span>Process partitions in parallel</span></li>
      <li>${reviewerArt('chart')}<span>Combine the summaries</span></li>
    </ol>
  </figure>`;
}
