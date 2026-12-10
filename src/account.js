import { createClient } from '@supabase/supabase-js';
import { activateProgressAccount, applyProgressGeneration, cacheCloudProgress, guestProgress, isProgressResetStorageKey, pendingProgress, progressGeneration, readProgressValue, resetGenerationKey, storedProgressGeneration, writeProgressValue } from './progress-storage.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const client = url && key ? createClient(url, key, {
  auth: { flowType: 'pkce' },
  global: { fetch: (input, options) => fetch(input, { ...options, signal: options?.signal ?? AbortSignal.timeout(10000) }) },
}) : null;
export { client as supabase };
const table = 'learner_progress';
const returnPathKey = 'bito.sign-in-return';

export function connectAccount(onAccountChange, onProgressChange, onProgressReset) {
  const signIn = document.querySelector('[data-sign-in]');
  const signInIntro = document.querySelector('[data-sign-in-intro]');
  const signInStatus = document.querySelector('[data-sign-in-status]');
  if (!client) {
    signInStatus.textContent = 'Sign-in is unavailable. Please try again later.';
    return;
  }

  const dialog = document.querySelector('#account-dialog');
  const buttons = document.querySelectorAll('[data-account-open]');
  const signOut = dialog.querySelector('[data-sign-out]');
  const importButton = dialog.querySelector('[data-import-progress]');
  const importHelp = dialog.querySelector('[data-import-help]');
  const retry = dialog.querySelector('[data-retry-sync]');
  const email = dialog.querySelector('[data-account-email]');
  const name = dialog.querySelector('[data-account-name]');
  const avatars = document.querySelectorAll('[data-account-avatar]');
  const message = dialog.querySelector('[data-account-status]');
  const devToggle = dialog.querySelector('[data-dev-toggle]');
  const devBanner = document.querySelector('[data-dev-banner]');
  const reset = dialog.querySelector('[data-reset-progress]');
  const resetDialog = document.querySelector('#reset-progress-dialog');
  const confirmReset = resetDialog.querySelector('[data-confirm-reset]');
  const cancelReset = resetDialog.querySelector('[data-cancel-reset]');
  const resetStatus = resetDialog.querySelector('[data-reset-status]');
  const resetNotice = document.querySelector('[data-reset-notice]');
  let account;
  let initialized = false;
  let sessionVersion = 0;
  let saveQueued = false;
  let resetNoticeTimer;
  let signInFailed = new URLSearchParams(location.search).has('error')
    || new URLSearchParams(location.hash.slice(1)).has('error');

  function importableProgress() {
    if (progressGeneration()) return [];
    return guestProgress().filter(({ key }) => readProgressValue(key) === undefined);
  }

  function updateDevMode() {
    const enabled = account?.devMode === true;
    document.body.toggleAttribute('data-dev-mode', enabled);
    devBanner.hidden = !enabled;
    devToggle.setAttribute('aria-pressed', String(enabled));
    devToggle.textContent = enabled ? 'On' : 'Off';
  }

  function updateControls() {
    const user = account?.user;
    const displayName = [user?.user_metadata?.full_name, user?.user_metadata?.name, user?.email?.split('@')[0]]
      .find((value) => typeof value === 'string' && value.trim())?.trim() ?? 'Bito learner';
    const initials = displayName.split(/\s+/).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase();
    for (const avatar of avatars) avatar.textContent = user ? initials : '';
    name.textContent = user ? displayName : '';
    email.textContent = user?.email ?? '';
    signIn.hidden = !initialized || Boolean(user);
    signInIntro.textContent = /^#live-mock\/[A-Fa-f0-9]{8}$/.test(location.hash)
      ? 'Sign in with Google to join this live mock test.'
      : 'Sign in to review for TOPCIT and pick up where you left off.';
    retry.hidden = !account?.syncFailed;
    importButton.hidden = !account?.loaded || !importableProgress().length;
    importHelp.hidden = importButton.hidden;
    confirmReset.disabled = !account || account.syncing || account.resetting;
    cancelReset.disabled = Boolean(account?.resetting);
    message.textContent = account?.message ?? '';
    signInStatus.textContent = user ? 'Opening your study dashboard…'
      : signInFailed ? 'Sign-in didn’t finish. Please try again.' : '';
  }

  async function loadCloudProgress(current) {
    const { data, error } = await client.from(table).select('progress_key, value')
      .eq('user_id', current.user.id).abortSignal(AbortSignal.timeout(8000));
    if (account !== current) return;
    if (error) throw error;
    const reset = applyProgressGeneration(data.find(({ progress_key }) => progress_key === resetGenerationKey)?.value ?? null);
    const changed = data.map(({ progress_key, value }) => cacheCloudProgress(progress_key, value));
    current.loaded = true;
    if (reset) onProgressReset();
    else if (changed.some(Boolean)) onProgressChange();
  }

  async function sync(current, refresh = false) {
    if (!current || account !== current || current.syncing || current.resetting) return;
    current.syncing = true;
    current.syncFailed = false;
    current.message = 'Syncing progress…';
    updateControls();

    try {
      if (!current.loaded || refresh) await loadCloudProgress(current);
      while (account === current) {
        const pending = pendingProgress();
        if (!pending.length) break;
        const generation = progressGeneration();
        const rows = pending.map(({ key, value }) => ({
          user_id: current.user.id, progress_key: key, value, ...(generation ? { generation } : {}),
        }));
        const { data, error } = await client.from(table).upsert(rows, { onConflict: 'user_id,progress_key' })
          .select('progress_key, value').abortSignal(AbortSignal.timeout(8000));
        if (account !== current) return;
        if (progressGeneration() !== generation) continue;
        if (error?.code === 'PT409') {
          await loadCloudProgress(current);
          if (progressGeneration() !== generation) continue;
        }
        if (error) throw error;
        const revisions = new Map(pending.map(({ key, revision }) => [key, revision]));
        const changed = data.map(({ progress_key, value }) => cacheCloudProgress(progress_key, value, revisions.get(progress_key)));
        if (changed.some(Boolean)) onProgressChange();
        if (data.length !== rows.length) throw new Error('Progress save was not confirmed.');
      }
      current.message = 'Progress synced.';
    } catch {
      current.syncFailed = true;
      current.message = 'Cloud sync is unavailable. Keep studying and retry when connected.';
    } finally {
      current.syncing = false;
      if (account === current) updateControls();
    }
  }

  async function changeSession(session) {
    const version = ++sessionVersion;
    if (initialized && account?.user.id === session?.user.id) return;
    const { data } = session ? await client.auth.getUser(session.access_token) : {};
    if (version !== sessionVersion) return;
    const user = data?.user;
    if (session && !user) signInFailed = true;
    const subsequentChange = initialized;
    initialized = true;
    const current = user ? { user, message: 'Connecting to cloud progress…' } : undefined;
    account = current;
    activateProgressAccount(user?.id);
    if (current) {
      try {
        current.devMode = sessionStorage.getItem('bito.dev-mode.' + user.id) === 'on';
      } catch {
        // Dev Mode can still be used for the current page.
      }
    }
    resetDialog.close();
    resetNotice.textContent = '';
    updateDevMode();
    updateControls();
    if (!user) {
      onAccountChange(false, subsequentChange);
      return;
    }
    if (subsequentChange) onAccountChange(false, false);
    await sync(current);
    if (account !== current) return;
    try {
      const returnPath = sessionStorage.getItem(returnPathKey);
      sessionStorage.removeItem(returnPathKey);
      if (!location.hash && returnPath?.startsWith('#')) history.replaceState(null, '', returnPath);
    } catch {
      // Continue to the current route if session storage is unavailable.
    }
    onAccountChange(true, subsequentChange);
  }

  client.auth.onAuthStateChange((_event, session) => {
    // Supabase keeps an auth lock during the callback. Start database work after it returns.
    setTimeout(() => void changeSession(session), 0);
  });

  for (const button of buttons) button.addEventListener('click', () => dialog.showModal());
  devToggle.addEventListener('click', () => {
    if (!account) return;
    account.devMode = !account.devMode;
    try {
      sessionStorage.setItem('bito.dev-mode.' + account.user.id, account.devMode ? 'on' : 'off');
    } catch {
      // The toggle remains active for the current page.
    }
    updateDevMode();
  });
  reset.addEventListener('click', () => {
    resetStatus.textContent = '';
    resetDialog.showModal();
  });
  resetDialog.addEventListener('cancel', (event) => {
    if (account?.resetting) event.preventDefault();
  });
  resetDialog.querySelector('[data-reset-form]').addEventListener('submit', async (event) => {
    event.preventDefault();
    const current = account;
    if (!current || current.syncing || current.resetting) return;
    current.resetting = true;
    resetStatus.textContent = 'Resetting progress…';
    updateControls();
    try {
      const { data, error } = await client.rpc('reset_bito_progress').abortSignal(AbortSignal.timeout(8000));
      if (account !== current) return;
      if (error || typeof data !== 'string') throw error ?? new Error('Reset was not confirmed.');
      applyProgressGeneration(data);
      current.loaded = true;
      current.syncFailed = false;
      current.message = 'Progress reset and synced.';
      resetDialog.close();
      dialog.close();
      onProgressReset();
      resetNotice.textContent = 'Progress reset to 0%. Start again with Module 1.';
      clearTimeout(resetNoticeTimer);
      resetNoticeTimer = setTimeout(() => { resetNotice.textContent = ''; }, 6000);
    } catch {
      if (account === current) resetStatus.textContent = 'Couldn’t confirm the reset. Check your connection and try again.';
    } finally {
      current.resetting = false;
      if (account === current) updateControls();
    }
  });
  signIn.addEventListener('click', async () => {
    signIn.disabled = true;
    signInStatus.textContent = 'Opening Google sign-in…';
    const redirectTo = location.origin + location.pathname;
    try {
      // Retain deep links independently of the OAuth callback URL.
      sessionStorage.setItem(returnPathKey, location.hash);
    } catch {
      // Google sign-in still works when browser storage is restricted.
    }
    try {
      const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
      if (error) throw error;
    } catch {
      signInFailed = true;
      updateControls();
      signIn.disabled = false;
    }
  });

  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted && !account) {
      signIn.disabled = false;
      updateControls();
    }
  });

  signOut.addEventListener('click', async () => {
    signOut.disabled = true;
    const current = account;
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      signInFailed = false;
      dialog.close();
    } catch {
      if (current === account && current) {
        current.message = 'Couldn’t sign out. Please try again.';
        updateControls();
      }
    } finally {
      signOut.disabled = false;
    }
  });

  importButton.addEventListener('click', () => {
    if (!account?.loaded) return;
    for (const { key, value } of importableProgress()) writeProgressValue(key, value);
    onProgressChange();
    updateControls();
  });
  retry.addEventListener('click', () => void sync(account, true));
  window.addEventListener('online', () => void sync(account, true));
  window.addEventListener('storage', ({ key }) => {
    if (isProgressResetStorageKey(key) && applyProgressGeneration(storedProgressGeneration())) onProgressReset();
  });
  window.addEventListener('bito:save-progress', () => {
    if (!account?.loaded || saveQueued) return;
    saveQueued = true;
    queueMicrotask(() => {
      saveQueued = false;
      void sync(account);
    });
  });
}
