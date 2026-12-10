const characters = [
  {
    id: 'rocket-pug', name: 'Rocket Pug', surface: '#ffdfa2', alternate: '#ffd0bc',
    art: `<path fill="#a85433" d="M14 23q-5-8 2-11 9-3 13 9m21 2q5-8-2-11-9-3-13 9"/>
      <path fill="#ea9e61" d="M14 31a18 16 0 0 1 36 0v7c0 11-8 16-18 16s-18-5-18-16Z"/>
      <path fill="#ffcb87" d="M15 32a17 15 0 0 1 34 0v3c0 9-8 14-17 14s-17-5-17-14Z"/>
      <ellipse cx="32" cy="39" rx="10" ry="8" fill="#a85433"/>
      <path d="M22 31h.1m20 0h.1" stroke="#402134" stroke-width="5" stroke-linecap="round"/>
      <path d="M29 37q3-2 6 0l-3 3Z" fill="#402134"/><path d="M30 43q2 2 4 0" stroke="#ffe9d3" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path fill="#ff705f" d="m43 46 11-4-2 11-10-3Z"/><path d="m7 29 1.5 3 3 1.5-3 1.5L7 38l-1.5-3-3-1.5 3-1.5Z" fill="#fff8e2"/>`,
  },
  {
    id: 'circuit-cat', name: 'Circuit Cat', surface: '#edddff', alternate: '#dbe7ff',
    art: `<path d="M13 35V15q0-4 5-2l12 8h6l10-8q5-3 5 2v20" fill="#9151da"/>
      <path d="m18 21 8 5h-8m28-5-8 5h8" fill="#ff9dd8"/>
      <rect x="12" y="23" width="40" height="31" rx="14" fill="#6028a4"/>
      <rect x="12" y="23" width="40" height="26" rx="13" fill="#9e64e3"/>
      <rect x="16" y="28" width="32" height="15" rx="7" fill="#482069"/>
      <path d="M22 36q3-5 6 0m8 0q3-5 6 0" stroke="#b3ffe9" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M30 39h4l-2 2Z" fill="#ffd2fc"/><circle cx="42" cy="47" r="2" fill="#ffd66c"/>
      <path d="M8 35h5m38 0h5M7 41h5m40 0h5" stroke="#6c35ae" stroke-width="2" stroke-linecap="round"/>`,
  },
  {
    id: 'sunny-axolotl', name: 'Sunny Axolotl', surface: '#ffe0ec', alternate: '#ffe4bb',
    art: `<path d="M19 27 9 17m10 15L6 30m13 8-9 6m35-17 10-10m-10 15 13-2m-13 8 9 6" stroke="#e85b92" stroke-width="7" stroke-linecap="round"/>
      <path d="M19 26 10 20m35 6 9-6" stroke="#ff9bbe" stroke-width="3" stroke-linecap="round"/>
      <rect x="13" y="21" width="38" height="33" rx="17" fill="#e5679c"/>
      <rect x="13" y="21" width="38" height="27" rx="14" fill="#ff9fc0"/>
      <path d="M22 33h.1m20 0h.1" stroke="#562646" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M28 37h8q-1 6-4 6t-4-6Z" fill="#65244a"/><path d="M19 38h4m18 0h4" stroke="#e36096" stroke-width="2.5" stroke-linecap="round"/>
      <path d="m33 10 1.5 4.5 4.5 1.5-4.5 1.5L33 22l-1.5-4.5L27 16l4.5-1.5Z" fill="#ffad3d"/>`,
  },
  {
    id: 'matcha-frog', name: 'Matcha Frog', surface: '#dbf3c7', alternate: '#c8f2e5',
    art: `<path d="M31 23q1-12 12-13-1 10-12 13Z" fill="#228365"/><path d="M30 22q-7-3-9-9 8-1 11 7" fill="#55ab5c"/>
      <circle cx="19" cy="27" r="9" fill="#78c74c"/><circle cx="45" cy="27" r="9" fill="#78c74c"/>
      <rect x="10" y="25" width="44" height="28" rx="14" fill="#3b9b61"/>
      <rect x="10" y="25" width="44" height="23" rx="12" fill="#91d957"/>
      <circle cx="19" cy="28" r="5" fill="#fffce9"/><circle cx="45" cy="28" r="5" fill="#fffce9"/>
      <path d="M20 28h.1m24 0h.1" stroke="#233c44" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M27 37q5 5 10 0" stroke="#235845" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="17" cy="38" r="2.2" fill="#ffbca1"/><circle cx="47" cy="38" r="2.2" fill="#ffbca1"/>`,
  },
  {
    id: 'orbit-bunny', name: 'Orbit Bunny', surface: '#d9f0ff', alternate: '#e6e2ff',
    art: `<path d="M22 30q-9-23-2-24 6-1 9 22m6 1q3-23 9-22 7 1-2 24" fill="#6ea5e6"/>
      <path d="M22 13q-2-3-2 1l5 13m17-14q2-3 2 1l-5 13" stroke="#e6aeef" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="12" y="23" width="40" height="33" rx="16" fill="#4274bf"/>
      <rect x="12" y="23" width="40" height="28" rx="15" fill="#82beef"/>
      <rect x="16" y="28" width="32" height="17" rx="8" fill="#e9f7ff"/>
      <path d="M23 35h.1m18 0h.1" stroke="#294d85" stroke-width="4" stroke-linecap="round"/>
      <path d="m29 37 3 2 3-2m-5 3v2h4v-2" stroke="#834c9c" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="m53 12 1.5 4.5 4.5 1.5-4.5 1.5L53 24l-1.5-4.5L47 18l4.5-1.5Z" fill="#fff6be"/>`,
  },
  {
    id: 'tinker-bot', name: 'Tinker Bot', surface: '#e2d5ff', alternate: '#fadbf3',
    art: `<path d="m29 23 4-10 6-2" stroke="#6436a8" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="40" cy="11" r="5.5" fill="#ffab4b"/><circle cx="38.5" cy="9.5" r="1.6" fill="#fff6d9"/>
      <rect x="9" y="29" width="8" height="16" rx="4" fill="#713eb7"/><rect x="47" y="29" width="8" height="16" rx="4" fill="#713eb7"/>
      <rect x="13" y="21" width="38" height="35" rx="10" fill="#6735a4"/>
      <rect x="13" y="21" width="38" height="30" rx="9" fill="#a46af2"/>
      <rect x="17" y="26" width="30" height="16" rx="7" fill="#482363"/>
      <path d="M23 34h.1m18 0h.1" stroke="#fff2b6" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M29 36q3 4 6 0" stroke="#ff9fbc" stroke-width="2" stroke-linecap="round" fill="none"/>
      <path d="M20 47h7m-3.5-3.5v7" stroke="#ead1ff" stroke-width="2.5" stroke-linecap="round"/><circle cx="43" cy="47" r="2" fill="#ffb854"/>`,
  },
];

// Room codes are random and the server returns the same join order to every player.
export function assignLiveAvatars(code, count) {
  let seed = Number.parseInt(code, 16) >>> 0;
  const deck = [...characters];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(seed / 4294967296 * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return Array.from({ length: count }, (_, index) => ({
    ...deck[index % deck.length], variant: index < deck.length ? 'original' : 'alternate',
  }));
}

export function liveAvatar(avatar) {
  const fill = avatar.variant === 'alternate' ? avatar.alternate : avatar.surface;
  return `<svg class="live-avatar" data-avatar="${avatar.id}" data-avatar-variant="${avatar.variant}" viewBox="0 0 64 64"
    width="40" height="40" role="img" aria-label="${avatar.name}">
    <rect x="1" y="1" width="62" height="62" rx="19" fill="${fill}"/>
    <path fill="#fff" opacity=".34" d="M9 25V19A11 11 0 0 1 20 8h8a2 2 0 1 1 0 4h-8a7 7 0 0 0-7 7v6a2 2 0 0 1-4 0Z"/>
    <ellipse cx="32" cy="55" rx="16" ry="3" fill="#35204d" opacity=".13"/>${avatar.art}
  </svg>`;
}
