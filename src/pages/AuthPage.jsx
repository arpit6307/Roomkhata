import { useEffect, useState } from 'react';
import {
  EyeIcon,
  EyeOffIcon,
  MoonIcon,
  ShieldIcon,
  SunIcon,
} from '../components/Icons.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import { CreatorFooter } from '../components/Navbar.jsx';
import {
  loginWithEmail,
  registerNewRoomAdmin,
  upgradeAnonymousToAdmin,
} from '../firebase/config.js';
import {
  clearFailedLoginAttempts,
  formatLockoutDuration,
  getLoginLockStatus,
  recordFailedLoginAttempt,
} from '../utils/loginGuard.js';

export default function AuthPage({
  firebaseUser,
  localCycles,
  upiSettings,
  theme,
  onToggleTheme,
  onAuthSuccess,
}) {
  const isAnonWithData = Boolean(
    firebaseUser?.isAnonymous ||
      (localCycles || []).some(
        (c) => (c.members || []).length > 0 || (c.expenses || []).length > 0 || Number(c.totalRent) > 0
      )
  );

  const [mode, setMode] = useState(isAnonWithData ? 'upgrade' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState(upiSettings?.displayName || '');
  const [roomName, setRoomName] = useState('My RoomKhata');
  const [upiId, setUpiId] = useState(upiSettings?.upiId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lockState, setLockState] = useState(() => getLoginLockStatus(email));

  // Refresh lock countdown every second when locked
  useEffect(() => {
    const status = getLoginLockStatus(email);
    setLockState(status);
    if (!status.isLocked) return undefined;

    const timer = setInterval(() => {
      setLockState(getLoginLockStatus(email));
    }, 1000);
    return () => clearInterval(timer);
  }, [email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      const currentLock = getLoginLockStatus(email);
      setLockState(currentLock);
      if (currentLock.isLocked) {
        setError(
          `Account locked for 24 hours due to 3 wrong password attempts. Try again in ${formatLockoutDuration(
            currentLock.remainingMs
          )}.`
        );
        return;
      }
    }

    setLoading(true);
    try {
      let res;
      if (mode === 'upgrade') {
        res = await upgradeAnonymousToAdmin({
          email,
          password,
          displayName,
          roomName,
          upiId,
          localCycles,
        });
      } else if (mode === 'register') {
        res = await registerNewRoomAdmin({
          email,
          password,
          displayName,
          roomName,
          upiId,
          initialCycles: [],
        });
      } else {
        res = await loginWithEmail(email, password);
        clearFailedLoginAttempts(email);
      }
      onAuthSuccess?.(res);
    } catch (err) {
      if (mode === 'login') {
        const updated = recordFailedLoginAttempt(email);
        setLockState(updated);
        if (updated.isLocked) {
          setError(
            `3 wrong password attempts! Login for ${email.trim()} is locked for 24 hours (${formatLockoutDuration(
              updated.remainingMs
            )}).`
          );
        } else {
          setError(
            `Incorrect email or password. ${updated.remainingAttempts} attempt(s) left before 24-hour lockout.`
          );
        }
      } else {
        setError(err?.message || 'Authentication failed. Please check details.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column">
      {/* Minimal Top Bar with Logo + Theme Switch */}
      <header className="px-3 px-md-4 py-3 d-flex justify-content-between align-items-center rk-shell w-100 border-bottom" style={{ borderColor: 'var(--rk-border)' }}>
        <BrandLogo size={38} showSub />
        <button
          type="button"
          className="btn btn-sm rounded-circle d-flex align-items-center justify-content-center rk-theme-btn"
          style={{
            width: 38,
            height: 38,
            backgroundColor: 'var(--rk-card)',
            border: '1px solid var(--rk-border)',
            color: 'var(--rk-text)',
          }}
          onClick={onToggleTheme}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <MoonIcon size={18} /> : <SunIcon size={18} />}
        </button>
      </header>

      {/* Centered Auth Card */}
      <main className="flex-grow-1 d-flex align-items-center justify-content-center px-3 py-4">
        <div className="rk-card overflow-hidden border-0 shadow-lg w-100" style={{ maxWidth: '460px' }}>
          {/* Suit-Up Hero Banner */}
          <div
            className="p-3 p-sm-4 text-white"
            style={{
              background: 'linear-gradient(135deg, #1B222C 0%, #B3141C 100%)',
              borderBottom: '2px solid var(--rk-gold)',
            }}
          >
            <div className="d-flex align-items-center gap-2 mb-1">
              <ShieldIcon size={20} style={{ color: '#5CE1FF' }} />
              <span className="rk-hud-title small fw-semibold" style={{ letterSpacing: '0.09em', color: '#E8B23A' }}>
                J.A.R.V.I.S. // SECURE ROOM LEDGER
              </span>
            </div>
            <h3 className="mb-1 fw-bold">
              {mode === 'upgrade'
                ? 'Upgrade to Email Admin'
                : mode === 'register'
                ? 'Create Your Room'
                : 'Welcome Back'}
            </h3>
            <p className="mb-0 small opacity-75">
              {mode === 'upgrade'
                ? 'Link your Email & Password to unlock multi-user access & keep all existing data.'
                : mode === 'register'
                ? 'Start a new shared flat ledger and invite your roommates.'
                : 'Sign in with your Email & Password to view your room khata.'}
            </p>
          </div>

          <div className="p-3 p-sm-4">
            {/* Mode Switcher Pills */}
            <div className="rk-segmented-pills mb-3">
              <button
                type="button"
                className={`nav-link flex-fill justify-content-center ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`nav-link flex-fill justify-content-center ${mode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                New Room
              </button>
              {isAnonWithData && (
                <button
                  type="button"
                  className={`nav-link flex-fill justify-content-center ${mode === 'upgrade' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('upgrade');
                    setError('');
                  }}
                >
                  Upgrade Data
                </button>
              )}
            </div>

            {mode === 'upgrade' && (
              <div
                className="p-2 px-3 rounded-3 mb-3 small fw-medium"
                style={{
                  backgroundColor: 'var(--rk-mint-soft)',
                  color: 'var(--rk-mint)',
                  border: '1px solid var(--rk-mint)',
                }}
              >
                Your existing months, roommates &amp; bills will be safely migrated!
              </div>
            )}

            {/* 24-Hour Lockout Warning Banner */}
            {mode === 'login' && lockState.isLocked && (
              <div
                className="p-3 rounded-3 mb-3 small fw-semibold"
                style={{
                  backgroundColor: 'var(--rk-danger-soft)',
                  color: 'var(--rk-danger)',
                  border: '1px solid var(--rk-danger)',
                }}
              >
                <div>Login locked for 24 hours (3 wrong password attempts).</div>
                <div className="tabular-nums mt-1">
                  Retry in: {formatLockoutDuration(lockState.remainingMs)}
                </div>
              </div>
            )}

            {error && !(mode === 'login' && lockState.isLocked) && (
              <div className="alert alert-danger py-2 small mb-3">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
              {(mode === 'upgrade' || mode === 'register') && (
                <>
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold rk-muted mb-1">Room Name</label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="e.g., Flat 302"
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold rk-muted mb-1">Your Name</label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="e.g., Arpit"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold rk-muted mb-1">
                      Admin UPI ID (Optional)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., arpit@okicici"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="form-label small fw-semibold rk-muted mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  className="form-control"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label small fw-semibold rk-muted mb-0">Password</label>
                  {mode === 'login' && lockState.attempts > 0 && !lockState.isLocked && (
                    <small className="text-warning fw-semibold" style={{ fontSize: '0.72rem' }}>
                      {lockState.remainingAttempts} attempt(s) left
                    </small>
                  )}
                </div>
                <div className="input-group">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    className="form-control"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary d-flex align-items-center"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || (mode === 'login' && lockState.isLocked)}
                className="btn rk-btn-emerald w-100 rk-btn-touch mt-1"
              >
                {loading
                  ? 'Authenticating...'
                  : mode === 'upgrade'
                  ? 'Upgrade & Unlock RoomKhata'
                  : mode === 'register'
                  ? 'Create Room & Enter'
                  : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </main>

      <CreatorFooter lastSyncAt={Date.now()} syncState="synced" />
    </div>
  );
}
