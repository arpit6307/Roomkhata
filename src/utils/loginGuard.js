const STORAGE_KEY = 'roomkhata_login_guard_v1';
export const MAX_LOGIN_ATTEMPTS = 3;
export const LOCKOUT_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeEmail(email) {
  return (email || '').trim().toLowerCase();
}

export function getLoginLockStatus(email, now = Date.now()) {
  const key = normalizeEmail(email);
  if (!key) {
    return { isLocked: false, remainingMs: 0, attempts: 0, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }
  const store = readStore();
  const entry = store[key];
  if (!entry) {
    return { isLocked: false, remainingMs: 0, attempts: 0, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  if (entry.lockedUntil) {
    if (now < entry.lockedUntil) {
      return {
        isLocked: true,
        remainingMs: entry.lockedUntil - now,
        attempts: entry.attempts || MAX_LOGIN_ATTEMPTS,
        remainingAttempts: 0,
      };
    }
    // 24h expired — reset
    delete store[key];
    writeStore(store);
    return { isLocked: false, remainingMs: 0, attempts: 0, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  const attempts = Number(entry.attempts || 0);
  return {
    isLocked: false,
    remainingMs: 0,
    attempts,
    remainingAttempts: Math.max(0, MAX_LOGIN_ATTEMPTS - attempts),
  };
}

export function recordFailedLoginAttempt(email, now = Date.now()) {
  const key = normalizeEmail(email);
  if (!key) return getLoginLockStatus(email, now);

  const store = readStore();
  const current = getLoginLockStatus(key, now);
  if (current.isLocked) return current;

  const nextAttempts = current.attempts + 1;
  if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
    const lockedUntil = now + LOCKOUT_DURATION_MS;
    store[key] = { attempts: nextAttempts, lockedUntil };
    writeStore(store);
    return {
      isLocked: true,
      remainingMs: LOCKOUT_DURATION_MS,
      attempts: nextAttempts,
      remainingAttempts: 0,
    };
  }

  store[key] = { attempts: nextAttempts, lockedUntil: null };
  writeStore(store);
  return {
    isLocked: false,
    remainingMs: 0,
    attempts: nextAttempts,
    remainingAttempts: MAX_LOGIN_ATTEMPTS - nextAttempts,
  };
}

export function clearFailedLoginAttempts(email) {
  const key = normalizeEmail(email);
  if (!key) return;
  const store = readStore();
  if (store[key]) {
    delete store[key];
    writeStore(store);
  }
}

export function formatLockoutDuration(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}
