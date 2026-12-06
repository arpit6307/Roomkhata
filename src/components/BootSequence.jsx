import { useEffect, useState } from 'react';
import { RoomKhataCrest } from './BrandLogo.jsx';

const BOOT_SESSION_KEY = 'roomkhata_suitup_boot_done';

export default function BootSequence() {
  const [visible, setVisible] = useState(() => {
    try {
      if (typeof window === 'undefined') return false;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return false;
      }
      return !sessionStorage.getItem(BOOT_SESSION_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(BOOT_SESSION_KEY, '1');
    } catch {
      // Ignore storage failures in restricted contexts
    }
    const timer = setTimeout(() => setVisible(false), 1200);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="rk-boot-overlay"
      onClick={() => setVisible(false)}
      role="status"
      aria-label="Suit-Up HUD initializing. Tap anywhere to skip."
    >
      <div className="rk-boot-ring-wrap">
        <svg viewBox="0 0 128 128" width="124" height="124" className="position-absolute inset-0" aria-hidden="true">
          <circle
            cx="64"
            cy="64"
            r="59"
            fill="none"
            stroke="rgba(232, 178, 58, 0.34)"
            strokeWidth="1.8"
          />
          <circle
            cx="64"
            cy="64"
            r="52"
            fill="none"
            stroke="#5CE1FF"
            strokeWidth="3"
            strokeDasharray="46 18 16 14"
            className="rk-boot-spin"
            style={{ transformOrigin: '64px 64px' }}
          />
        </svg>
        <RoomKhataCrest size={76} />
      </div>

      <div className="rk-hud-title mt-3 fw-bold" style={{ letterSpacing: '0.16em', fontSize: '0.96rem', color: '#5CE1FF' }}>
        ROOMKHATA // MARK-85
      </div>
      <div className="small mt-1" style={{ color: '#9FB0C4', letterSpacing: '0.07em' }}>
        INITIALIZING SUIT-UP LEDGER
      </div>

      <div className="rk-boot-bar">
        <div className="rk-boot-bar-fill" />
      </div>

      <div className="mt-3" style={{ fontSize: '0.72rem', color: 'rgba(232, 178, 58, 0.78)' }}>
        Tap anywhere to skip
      </div>
    </div>
  );
}
