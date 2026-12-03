const LAUNCH_STORAGE_KEY = 'lucky7_launch_session';

export function readLaunchParamsFromUrl() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  if (!token) return null;

  const session = {
    token,
    partnerCode: params.get('partner_code') || undefined,
    gid: params.get('gid') || undefined,
    gameCode: params.get('game_code') || undefined,
    username: params.get('username') || undefined,
    userId: params.get('user_id') || undefined,
    currency: params.get('currency') || import.meta.env.VITE_DEFAULT_CURRENCY || 'INR',
    lang: params.get('lang') || import.meta.env.VITE_DEFAULT_LANG || 'en',
    extsess: params.get('extsess') || undefined,
    closeUrl: params.get('close_url') || undefined,
  };

  try {
    sessionStorage.setItem(
      LAUNCH_STORAGE_KEY,
      JSON.stringify({
        partnerCode: session.partnerCode,
        gid: session.gid,
        gameCode: session.gameCode,
        username: session.username,
        currency: session.currency,
        lang: session.lang,
        closeUrl: session.closeUrl,
      })
    );
  } catch {
    // Ignore storage quota errors
  }

  return session;
}

export function getStoredLaunchMeta() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(LAUNCH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLaunchParamsFromAddressBar() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  [
    'token',
    'partner_code',
    'gid',
    'game_code',
    'username',
    'user_id',
    'currency',
    'lang',
    'extsess',
    'close_url',
  ].forEach((k) => url.searchParams.delete(k));
  const clean = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') + url.hash;
  window.history.replaceState({}, document.title, clean);
}

export function exitGame(closeUrl) {
  if (!closeUrl) return window.close();
  try {
    (window.top || window).location.href = closeUrl;
  } catch {
    window.location.href = closeUrl;
  }
}
