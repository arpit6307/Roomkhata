import { useState } from 'react';
import {
  loginWithEmail,
  registerNewRoomAdmin,
  upgradeAnonymousToAdmin,
} from '../firebase/config.js';
import { ShieldIcon } from './Icons.jsx';

export default function AuthModal({
  isOpen,
  onClose,
  firebaseUser,
  localCycles,
  upiSettings,
  onAuthSuccess,
}) {
  const isAnon = Boolean(firebaseUser?.isAnonymous);
  const [mode, setMode] = useState(isAnon ? 'upgrade' : 'login'); // 'upgrade' | 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState(upiSettings?.displayName || '');
  const [roomName, setRoomName] = useState('My RoomKhata');
  const [upiId, setUpiId] = useState(upiSettings?.upiId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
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
          initialCycles: localCycles.slice(0, 1),
        });
      } else {
        res = await loginWithEmail(email, password);
      }
      onAuthSuccess?.(res);
      onClose();
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please check details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      onClick={onClose}
      style={{
        backgroundColor: 'rgba(9, 13, 22, 0.76)',
        backdropFilter: 'blur(8px)',
        zIndex: 1085,
      }}
    >
      <div
        className="modal-dialog modal-dialog-centered"
        style={{ maxWidth: '440px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content overflow-hidden border-0 shadow-lg">
          <div
            className="p-3 px-4 text-white d-flex justify-content-between align-items-center"
            style={{
              background: 'linear-gradient(135deg, #1B222C 0%, #B3141C 100%)',
              borderBottom: '2px solid var(--rk-gold)',
            }}
          >
            <div className="d-flex align-items-center gap-2">
              <ShieldIcon size={20} />
              <h5 className="mb-0 fw-bold">
                {mode === 'upgrade'
                  ? 'Upgrade to Email Admin'
                  : mode === 'register'
                  ? 'Create New Room'
                  : 'Sign In to RoomKhata'}
              </h5>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onClose}
              aria-label="Close"
            />
          </div>

          <div className="modal-body p-4">
            {/* Mode Switcher Pills */}
            <div className="rk-segmented-pills mb-3">
              {isAnon && (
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
              <button
                type="button"
                className={`nav-link flex-fill justify-content-center ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Login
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
                Your existing cycles &amp; entries will be safely migrated to your permanent Admin account — zero data loss!
              </div>
            )}

            {error && (
              <div className="alert alert-danger py-2 small mb-3">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
              {(mode === 'upgrade' || mode === 'register') && (
                <>
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold rk-muted mb-1">
                        Room Name
                      </label>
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
                      <label className="form-label small fw-semibold rk-muted mb-1">
                        Your Name (Admin)
                      </label>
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
                <label className="form-label small fw-semibold rk-muted mb-1">Email</label>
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
                <label className="form-label small fw-semibold rk-muted mb-1">
                  Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn rk-btn-emerald w-100 rk-btn-touch mt-1"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'upgrade'
                  ? 'Upgrade & Save All Data'
                  : mode === 'register'
                  ? 'Create Room Admin Account'
                  : 'Sign In (Admin / Roommate)'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
