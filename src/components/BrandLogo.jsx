import { useId } from 'react';

export function RoomKhataCrest({ size = 36, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `rkBg-${uid}`;
  const crimId = `rkCrim-${uid}`;
  const goldId = `rkGold-${uid}`;
  const glowId = `rkGlow-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      className={`flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#222B38" />
          <stop offset="55%" stopColor="#141A24" />
          <stop offset="100%" stopColor="#0B0F15" />
        </linearGradient>
        <linearGradient id={crimId} x1="12" y1="12" x2="52" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D28" />
          <stop offset="100%" stopColor="#9B1018" />
        </linearGradient>
        <linearGradient id={goldId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE082" />
          <stop offset="50%" stopColor="#E8B23A" />
          <stop offset="100%" stopColor="#B7791F" />
        </linearGradient>
        <radialGradient id={glowId} cx="32" cy="39" r="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5CE1FF" stopOpacity="0.45" />
          <stop offset="70%" stopColor="#0A7EA4" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#5CE1FF" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path
        d="M16 4H48L60 16V48L48 60H16L4 48V16L16 4Z"
        fill={`url(#${bgId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="2.6"
      />
      <path
        d="M18.5 8.5H45.5L55.5 18.5V45.5L45.5 55.5H18.5L8.5 45.5V18.5L18.5 8.5Z"
        stroke="#5CE1FF"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <path
        d="M12.5 30.5L32 12.5L51.5 30.5L46.5 35L32 21.5L17.5 35L12.5 30.5Z"
        fill={`url(#${crimId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="39" r="15.5" fill={`url(#${glowId})`} />
      <circle cx="32" cy="39" r="12" fill="#0E1520" stroke="#5CE1FF" strokeWidth="2.4" />
      <circle
        cx="32"
        cy="39"
        r="9.4"
        stroke="#E8B23A"
        strokeOpacity="0.45"
        strokeWidth="0.9"
        strokeDasharray="3.2 2.4"
      />
      <line x1="16.5" y1="39" x2="20" y2="39" stroke="#E8B23A" strokeWidth="2" strokeLinecap="round" />
      <line x1="44" y1="39" x2="47.5" y2="39" stroke="#E8B23A" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M27.6 33.4H36.6M27.6 36.6H36.6M30.8 33.4C34.6 33.4 34.6 39.6 28.2 39.6L35.4 45.4"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BrandLogo({
  size = 36,
  showText = true,
  showSub = false,
  compact = false,
  labelClassName = '',
}) {
  return (
    <span className="d-inline-flex align-items-center gap-2 rk-brand-lockup">
      <RoomKhataCrest size={size} />
      {showText && (
        <span className={`d-flex flex-column lh-1 text-start ${labelClassName}`}>
          <span
            className="rk-wordmark d-inline-flex align-items-baseline"
            style={{ fontSize: compact ? '0.96rem' : size >= 40 ? '1.35rem' : '1.08rem' }}
          >
            <span className="rk-wordmark-room">ROOM</span>
            <span className="rk-text-cyan">KHATA</span>
          </span>
          {showSub && (
            <span
              className="rk-hud-title rk-text-gold mt-1"
              style={{ fontSize: '0.58rem', letterSpacing: '0.16em' }}
            >
              MARK-85 LEDGER
            </span>
          )}
        </span>
      )}
    </span>
  );
}
