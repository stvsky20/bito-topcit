const accountPrefix = 'bito.account.';
const progressKeys = new Set([
  'bito.topcit.completed-lessons', 'bito.topcit.completed-reviewers',
  'bito.topcit.study-plan', 'bito.topcit.study-days', 'bito.topcit.resume-lesson',
  'bito.topcit.flashcard-progress', 'bito.topcit.mock-test',
]);
const flashcardDraft = /^bito\.topcit\.flashcard-session\.[a-z0-9.-]+\.(all|marked)$/;
const memory = new Map();
let scope = '';

export function isProgressKey(key) {
  return progressKeys.has(key) || flashcardDraft.test(key);
}

export function activateProgressAccount(userId) {
  scope = userId ? accountPrefix + userId + '.' : '';
}

export function isCurrentProgressStorageKey(key) {
  return key === null || (key.startsWith(scope) && isProgressKey(key.slice(scope.length)));
}

function read(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
}

function keys(prefix) {
  const found = new Set(memory.keys());
  try {
    Object.keys(localStorage).forEach((key) => found.add(key));
  } catch {
    // In-memory progress is still available.
  }
  return [...found].filter((key) => key.startsWith(prefix) && isProgressKey(key.slice(prefix.length)));
}

export function readProgressValue(key) {
  return scope ? read(scope + key)?.value : read(key);
}

export function writeProgressValue(key, value) {
  if (!scope) {
    write(key, value);
    return;
  }
  write(scope + key, { value, revision: crypto.randomUUID(), pending: true });
  window.dispatchEvent(new Event('bito:save-progress'));
}

export function guestProgress() {
  return keys('').flatMap((key) => {
    const value = read(key);
    return value === undefined ? [] : [{ key, value }];
  });
}

export function pendingProgress() {
  if (!scope) return [];
  return keys(scope).flatMap((storageKey) => {
    const entry = read(storageKey);
    return entry?.pending ? [{ key: storageKey.slice(scope.length), ...entry }] : [];
  });
}

export function cacheCloudProgress(key, value, acknowledgedRevision) {
  if (!scope || !isProgressKey(key)) return false;
  const current = read(scope + key);
  if (current?.pending && current.revision !== acknowledgedRevision) return false;
  write(scope + key, { value });
  return JSON.stringify(value) !== JSON.stringify(current?.value);
}
