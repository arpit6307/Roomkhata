import { formatINR } from '../utils/calculateSplit.js';

export default function ReactorRing({ summary, size = 196 }) {
  const totalDataset = Math.max(0, Number(summary?.exactDatasetTotal) || 0);
  const totalPaid = Math.max(0, Number(summary?.totalPaid) || 0);
  const totalPending = Math.max(0, Number(summary?.totalPending) || 0);

  const ratio = totalDataset > 0 ? Math.min(1, totalPaid / totalDataset) : 0;
  const pct = Math.round(ratio * 100);

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center position-relative mx-auto"
      style={{ width: size, height: size }}
      aria-label={`Collection Progress ${pct}% — Pending ${formatINR(totalPending)}`}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} className="overflow-visible">
        <defs>
          <linearGradient id="rkReactorArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E8B23A" />
            <stop offset="55%" stopColor="#5CE1FF" />
            <stop offset="100%" stopColor="#0A7EA4" />
          </linearGradient>
        </defs>

        {/* Outer Titanium ticks */}
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="none"
          stroke="var(--rk-border)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />

        {/* Pending base ring */}
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="var(--rk-surface-elevated)"
          stroke="var(--rk-crimson-soft)"
          strokeWidth="13"
        />

        {/* Paid reactor arc */}
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="url(#rkReactorArcGrad)"
          strokeWidth="13"
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 100 100)"
          style={{ transition: 'stroke-dashoffset 0.45s ease' }}
        />

        {/* Inner reticle circle */}
        <circle
          cx="100"
          cy="100"
          r="59"
          fill="none"
          stroke="var(--rk-border-cyan)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
      </svg>

      {/* Center Digital Readout */}
      <div
        className="position-absolute top-50 start-50 translate-middle text-center px-1"
        style={{ width: size * 0.68 }}
      >
        {size <= 125 ? (
          <>
            <div
              className="tabular-nums fw-bold lh-1"
              style={{
                fontSize: '1.15rem',
                color: pct >= 100 || totalPending <= 0 ? 'var(--rk-cyan)' : 'var(--rk-gold-text)',
              }}
            >
              {pct}%
            </div>
            <div
              className="rk-hud-title text-uppercase fw-bold mt-1"
              style={{ fontSize: '0.54rem', letterSpacing: '0.08em', color: 'var(--rk-text-muted)' }}
            >
              {totalPending <= 0 && totalDataset > 0 ? 'CLEARED' : 'PAID'}
            </div>
          </>
        ) : (
          <>
            <div
              className="rk-hud-title text-uppercase fw-bold"
              style={{ fontSize: '0.62rem', letterSpacing: '0.09em', color: 'var(--rk-text-muted)' }}
            >
              {totalPending <= 0 && totalDataset > 0 ? 'ALL CLEARED' : 'PENDING POOL'}
            </div>
            <div
              className="tabular-nums fw-bold lh-1 mt-1"
              style={{
                fontSize: size >= 180 ? '1.18rem' : '1.02rem',
                color: totalPending > 0 ? 'var(--rk-alarm)' : 'var(--rk-cyan)',
              }}
            >
              ₹{formatINR(totalPending)}
            </div>
            <div
              className="tabular-nums fw-semibold mt-1"
              style={{ fontSize: '0.72rem', color: 'var(--rk-cyan)' }}
            >
              {pct}% PAID
            </div>
          </>
        )}
      </div>
    </div>
  );
}
