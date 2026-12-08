export const flashcardSessionPrefix = 'bito.topcit.flashcard-session.';
const fallback = new Map();

function draftKey(deck, mode) {
  return flashcardSessionPrefix + deck.module.id + '.' + mode;
}

function readDraft(key) {
  if (fallback.has(key)) return fallback.get(key);
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function loadReviewDraft(deck, mode) {
  const draft = readDraft(draftKey(deck, mode));
  if (!draft || !Array.isArray(draft.order) || !Number.isInteger(draft.index)
    || draft.index < 0 || draft.index >= draft.order.length) return null;

  const byId = new Map([...deck.cards, ...deck.archivedCards].map((card) => [card.id, card]));
  const cards = draft.order.map((id) => byId.get(id));
  if (cards.some((card) => !card) || new Set(cards).size !== cards.length) return null;

  const flagged = new Set(Array.isArray(draft.again) ? draft.again : []);
  return {
    deck,
    mode,
    cards,
    revision: draft.revision ?? null,
    index: draft.index,
    revealed: draft.revealed === true,
    shuffled: draft.shuffled === true,
    again: cards.slice(0, draft.index).filter(({ id }) => flagged.has(id)),
  };
}

export function saveReviewDraft(review, { replace = false } = {}) {
  const { deck, mode, cards, index, revealed, shuffled, again } = review;
  const key = draftKey(deck, mode);
  if (!replace && (readDraft(key)?.revision ?? null) !== review.revision) return false;

  const revision = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  const draft = index === cards.length ? null : {
    revision,
    order: cards.map(({ id }) => id),
    index,
    revealed,
    shuffled,
    again: again.map(({ id }) => id),
  };

  try {
    if (draft) localStorage.setItem(key, JSON.stringify(draft));
    else localStorage.removeItem(key);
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
