export const flashcardSessionPrefix = 'bito.topcit.flashcard-session.';
const fallback = new Map();

function draftKey(deck, mode) {
  return flashcardSessionPrefix + 'modules.' + deck.module.id + '.' + mode;
}

function readDraft(key) {
  if (fallback.has(key)) return fallback.get(key);
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? undefined : JSON.parse(saved);
  } catch {
    return undefined;
  }
}

function isUnfinished(draft) {
  return draft && Array.isArray(draft.order) && Number.isInteger(draft.index)
    && draft.index >= 0 && draft.index < draft.order.length;
}

function currentDraft(deck, mode) {
  const saved = readDraft(draftKey(deck, mode));
  // A completed pass stores null so it cannot fall back to its older draft.
  if (saved !== undefined) return saved;

  const ids = new Set([...deck.cards, ...deck.archivedCards].map(({ id }) => id));
  const reviewed = new Set();
  const pending = new Set();
  const flagged = new Set();
  const revisions = [];
  let revealedCard;
  let shuffled = false;

  for (const moduleId of [deck.module.id, ...deck.previousDecks]) {
    const previous = readDraft(flashcardSessionPrefix + moduleId + '.' + mode);
    if (!isUnfinished(previous)) continue;
    const remaining = previous.order.slice(previous.index).filter((id) => ids.has(id));
    if (remaining.length === 0) continue;

    previous.order.slice(0, previous.index).filter((id) => ids.has(id)).forEach((id) => reviewed.add(id));
    remaining.forEach((id) => pending.add(id));
    if (Array.isArray(previous.again)) previous.again.forEach((id) => flagged.add(id));
    const active = previous.order[previous.index];
    if (previous.revealed === true && ids.has(active)) revealedCard ??= active;
    shuffled ||= previous.shuffled === true;
    revisions.push([moduleId, previous.revision ?? null]);
  }

  reviewed.forEach((id) => pending.delete(id));
  if (pending.size === 0) return null;
  const revealed = pending.delete(revealedCard);
  const first = revealed ? [revealedCard] : [];
  return {
    revision: JSON.stringify(revisions),
    order: [...reviewed, ...first, ...pending],
    index: reviewed.size,
    revealed,
    shuffled,
    again: [...reviewed].filter((id) => flagged.has(id)),
  };
}

export function loadReviewDraft(deck, mode) {
  const draft = currentDraft(deck, mode);
  if (!isUnfinished(draft)) return null;

  const byId = new Map([...deck.cards, ...deck.archivedCards].map((card) => [card.id, card]));
  const cards = draft.order.map((id) => byId.get(id));
  if (cards.some((card) => !card) || new Set(cards).size !== cards.length) return null;

  const flagged = new Set(Array.isArray(draft.again) ? draft.again : []);
  const reviewed = new Set(Array.isArray(draft.rated) ? draft.rated : draft.order.slice(0, draft.index));
  const rated = new Set(cards.filter(({ id }) => reviewed.has(id)).map(({ id }) => id));
  if (rated.size === cards.length) return null;
  return {
    deck,
    mode,
    cards,
    revision: draft.revision ?? null,
    index: draft.index,
    revealed: draft.revealed === true,
    shuffled: draft.shuffled === true,
    rated,
    again: cards.filter(({ id }) => rated.has(id) && flagged.has(id)),
  };
}

export function saveReviewDraft(review, { replace = false } = {}) {
  const { deck, mode, cards, index, revealed, shuffled, again, rated } = review;
  const key = draftKey(deck, mode);
  if (!replace && (currentDraft(deck, mode)?.revision ?? null) !== review.revision) return false;

  const revision = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  const draft = index === cards.length ? null : {
    revision,
    order: cards.map(({ id }) => id),
    index,
    revealed,
    shuffled,
    rated: [...rated],
    again: again.map(({ id }) => id),
  };

  try {
    localStorage.setItem(key, JSON.stringify(draft));
    fallback.delete(key);
  } catch {
    fallback.set(key, draft);
  }
  review.revision = revision;
  return true;
}

export function shuffleCards(cards) {
  const order = [...cards];
  for (let index = order.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [order[index], order[target]] = [order[target], order[index]];
  }

  if (order.length > 1 && order.every((card, index) => card === cards[index])) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}
