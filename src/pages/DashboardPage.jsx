import { useState } from 'react';
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LedgerIcon,
  PdfIcon,
  PlusIcon,
  PoolIcon,
  QrIcon,
  RentIcon,
  ShopIcon,
  TrendIcon,
  WalletIcon,
} from '../components/Icons.jsx';
import ReactorRing from '../components/ReactorRing.jsx';
import { formatINR, round2 } from '../utils/calculateSplit.js';

export default function DashboardPage({
  cycle,
  summary,
  isAdmin = true,
  onNavigate,
  onCloneNextMonth,
  onTogglePaymentStatus,
}) {
  const [expandedBayId, setExpandedBayId] = useState(null);
  const [showMoreKpis, setShowMoreKpis] = useState(false);
  const [showMoreTools, setShowMoreTools] = useState(false);
  const [showAllBays, setShowAllBays] = useState(false);

  const totalShopAndPersonal = round2(summary.totalSharedShop + summary.totalPersonal);
  const activeRows = summary.rows.filter((r) => r.active);
  const orderedMobileRows = [...activeRows].sort(
    (a, b) => Number(a.status === 'paid') - Number(b.status === 'paid')
  );

  const cards = [
    {
      label: 'Total Rent',
      value: `₹${formatINR(summary.totalRent)}`,
      sub: `÷ ${summary.splitCount} = ₹${formatINR(summary.baseRentPerHead)} / head`,
      icon: <RentIcon size={18} style={{ color: 'var(--rk-crimson)' }} />,
      badgeBg: 'var(--rk-crimson-soft)',
      accent: 'var(--rk-text)',
      edgeClass: 'rk-edge-crimson',
    },
    {
      label: 'Shop & Udhaar',
      value: `₹${formatINR(totalShopAndPersonal)}`,
      sub:
        summary.totalPaidByMembers > 0
          ? `Shared: ₹${formatINR(summary.totalSharedShop)} • Direct Paid: ₹${formatINR(summary.totalPaidByMembers)}`
          : `Shared: ₹${formatINR(summary.totalSharedShop)} • Udhaar: ₹${formatINR(summary.totalPersonal)}`,
      icon: <ShopIcon size={18} style={{ color: 'var(--rk-gold-text)' }} />,
      badgeBg: 'var(--rk-gold-soft)',
      accent: 'var(--rk-gold-text)',
      edgeClass: 'rk-edge-gold',
    },
    {
      label: 'Exit Pool Net',
      value: `₹${formatINR(summary.netExitPool)}`,
      sub: `Allocated: ₹${formatINR(summary.totalPoolAllocated)}`,
      icon: <PoolIcon size={18} style={{ color: 'var(--rk-gold-text)' }} />,
      badgeBg: 'var(--rk-gold-soft)',
      accent: 'var(--rk-text)',
      edgeClass: 'rk-edge-gold',
    },
    {
      label: 'Grand Payable',
      value: `₹${formatINR(summary.grandTotalPayable)}`,
      sub: `Paid: ₹${formatINR(summary.totalPaid)} • Pending: ₹${formatINR(summary.totalPending)}`,
      icon: <QrIcon size={18} style={{ color: 'var(--rk-cyan)' }} />,
      badgeBg: 'var(--rk-cyan-soft)',
      accent: 'var(--rk-cyan)',
      edgeClass: 'rk-edge-cyan',
      highlight: true,
    },
  ];

  const shortcuts = [
    { path: '/expenses', label: 'Add Rent / Shop', shortLabel: 'Rent / Shop', icon: <PlusIcon size={15} />, cls: 'rk-btn-crimson' },
    { path: '/my-expenses', label: 'My Kharcha', shortLabel: 'My Kharcha', icon: <WalletIcon size={15} />, cls: 'rk-btn-gold' },
    { path: '/exit-pool', label: 'Exit Pool Split', shortLabel: 'Exit Pool', icon: <PoolIcon size={15} />, cls: 'rk-btn-hud-outline' },
    { path: '/settlements', label: 'Settlements', shortLabel: 'Settlements', icon: <LedgerIcon size={15} />, cls: 'rk-btn-hud-outline' },
    { path: '/pdf-studio', label: 'PDF & UPI Slips', shortLabel: 'PDF & Slips', icon: <PdfIcon size={15} />, cls: 'rk-btn-cyan' },
    { path: '/analytics', label: 'Trends & Logs', shortLabel: 'Trends & Logs', icon: <TrendIcon size={15} />, cls: 'rk-btn-hud-outline' },
  ];

  const renderKpiPlate = (card, compact = false) => (
    <div
      key={card.label}
      className={`rk-card ${card.edgeClass} ${compact ? 'p-2 px-3' : 'p-3'} h-100 ${card.highlight ? 'rk-card-mint-highlight' : ''}`}
    >
      <div className="d-flex justify-content-between align-items-center mb-1">
        <span className="rk-hud-title rk-muted fw-semibold text-uppercase text-truncate" style={{ fontSize: compact ? '0.68rem' : '0.73rem' }}>
          {card.label}
        </span>
        <span
          className="d-flex align-items-center justify-content-center flex-shrink-0"
          style={{ width: compact ? 26 : 34, height: compact ? 26 : 34, borderRadius: 6, backgroundColor: card.badgeBg }}
        >
          {card.icon}
        </span>
      </div>
      <div className={`${compact ? 'fs-5' : 'fs-4'} fw-bold tabular-nums mb-1 text-truncate`} style={{ color: card.accent }}>
        {card.value}
      </div>
      <div className="rk-muted tabular-nums text-truncate" style={{ fontSize: compact ? '0.7rem' : '0.75rem' }}>
        {card.sub}
      </div>
    </div>
  );

  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      {/* Header Telemetry Bar */}
      <div className="d-flex justify-content-between align-items-center gap-2 min-w-0">
        <div className="min-w-0 flex-grow-1 overflow-hidden">
          <div className="rk-hud-title d-none d-lg-block small fw-bold rk-text-gold" style={{ fontSize: '0.7rem', letterSpacing: '0.1em' }}>
            TELEMETRY DECK // {isAdmin ? 'COMMAND ACCESS' : 'SUIT BAY VIEW'}
          </div>
          <h4 className="mb-0 rk-heading text-truncate">
            <span className="d-none d-sm-inline">Armor </span>Overview — {cycle.monthLabel || cycle.id}
          </h4>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-sm rk-btn-cyan d-inline-flex align-items-center gap-1 px-2 px-md-3 flex-shrink-0"
            onClick={onCloneNextMonth}
          >
            <PlusIcon size={15} />
            <span className="d-none d-sm-inline">Clone Month</span>
            <span className="d-sm-none">Clone</span>
          </button>
        )}
      </div>

      {/* DESKTOP HOLO-TABLE COCKPIT (>= 992px) */}
      <div className="rk-card rk-hero-plate p-4 d-none d-lg-block">
        <div className="rk-holo-cockpit">
          <div className="d-flex flex-column gap-3">
            {renderKpiPlate(cards[0])}
            {renderKpiPlate(cards[1])}
          </div>

          <div className="px-3 text-center">
            <ReactorRing summary={summary} size={208} />
            <div className="mt-2 d-flex justify-content-center gap-2 flex-wrap">
              <span className="rk-tag-chip tabular-nums">
                Active Bays: <strong>{summary.activeCount}</strong>
              </span>
              <span className="rk-tag-chip tabular-nums rk-text-cyan">
                Collected: <strong>₹{formatINR(summary.totalPaid)}</strong>
              </span>
            </div>
          </div>

          <div className="d-flex flex-column gap-3">
            {renderKpiPlate(cards[2])}
            {renderKpiPlate(cards[3])}
          </div>
        </div>
      </div>

      {/* MOBILE POCKET HUD (< 992px): Compact Horizontal Hero + 2 Primary KPIs + Show More */}
      <div className="d-flex flex-column gap-2 d-lg-none">
        <div className="rk-card rk-hero-plate rk-mobile-hero">
          <ReactorRing summary={summary} size={96} />
          <div className="flex-grow-1 min-w-0 d-flex flex-column gap-1">
            <div className="d-flex justify-content-between align-items-center gap-2">
              <span className="rk-hud-title small rk-muted text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '0.07em' }}>
                {summary.totalPending > 0 ? 'Pending Collection' : 'Cycle Status'}
              </span>
              <span className="rk-tag-chip tabular-nums" style={{ fontSize: '0.68rem' }}>
                {summary.activeCount} Bays
              </span>
            </div>
            <div
              className="fs-4 fw-bold tabular-nums lh-1 text-truncate"
              style={{ color: summary.totalPending > 0 ? 'var(--rk-alarm)' : 'var(--rk-cyan)' }}
            >
              {summary.totalPending > 0 ? `₹${formatINR(summary.totalPending)}` : 'All Cleared'}
            </div>
            <div className="small rk-muted tabular-nums text-truncate" style={{ fontSize: '0.74rem' }}>
              Collected: <strong className="rk-text-cyan">₹{formatINR(summary.totalPaid)}</strong>
            </div>
          </div>
        </div>

        {/* Upfront 2 Primary Metrics (Grand Payable & Total Rent) */}
        <div className="rk-mobile-grid-2">
          {renderKpiPlate(cards[3], true)}
          {renderKpiPlate(cards[0], true)}
        </div>

        {showMoreKpis && (
          <div className="rk-mobile-grid-2">
            {renderKpiPlate(cards[1], true)}
            {renderKpiPlate(cards[2], true)}
          </div>
        )}

        <button
          type="button"
          className="rk-show-more-btn"
          onClick={() => setShowMoreKpis((p) => !p)}
          aria-expanded={showMoreKpis}
        >
          <span>{showMoreKpis ? 'Hide Shop & Pool Breakdown' : 'Show More Metrics (Shop & Pool)'}</span>
          {showMoreKpis ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
        </button>
      </div>

      {/* Command Shortcuts */}
      <div className="rk-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-2 mb-lg-3">
          <h6 className="rk-heading mb-0 text-uppercase small rk-text-gold" style={{ letterSpacing: '0.08em' }}>
            Quick Actions
          </h6>
        </div>

        {/* Desktop Shortcuts (>= 992px) */}
        <div className="d-none d-lg-flex flex-wrap gap-2">
          {shortcuts.map((s) => (
            <button
              key={s.path}
              type="button"
              className={`btn btn-sm ${s.cls} d-inline-flex align-items-center justify-content-between gap-2 px-3 rk-btn-touch`}
              onClick={() => onNavigate(s.path)}
            >
              <span className="d-inline-flex align-items-center gap-2 text-truncate">
                {s.icon}
                <span className="text-truncate">{s.label}</span>
              </span>
              <ArrowRightIcon size={14} className="flex-shrink-0" />
            </button>
          ))}
        </div>

        {/* Mobile Non-Overlapping 2-Col Shortcuts + Show More Tools (< 992px) */}
        <div className="d-lg-none d-flex flex-column gap-2">
          <div className="rk-mobile-grid-2">
            {(showMoreTools ? shortcuts : shortcuts.slice(0, 2)).map((s) => (
              <button
                key={s.path}
                type="button"
                className={`btn btn-sm ${s.cls} w-100 overflow-hidden d-flex align-items-center justify-content-between gap-1 px-2 rk-btn-touch`}
                onClick={() => onNavigate(s.path)}
              >
                <span className="d-inline-flex align-items-center gap-1 min-w-0">
                  <span className="flex-shrink-0">{s.icon}</span>
                  <span className="text-truncate" style={{ fontSize: '0.78rem' }}>{s.shortLabel}</span>
                </span>
                <ArrowRightIcon size={13} className="flex-shrink-0" />
              </button>
            ))}
          </div>

          <button
            type="button"
            className="rk-show-more-btn"
            onClick={() => setShowMoreTools((p) => !p)}
            aria-expanded={showMoreTools}
          >
            <span>{showMoreTools ? 'Show Less Shortcuts' : `Show More Actions (${shortcuts.length - 2} more)`}</span>
            {showMoreTools ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
          </button>
        </div>
      </div>

      {/* Roommate Armor Bays */}
      <div className="rk-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-2 mb-lg-3">
          <h6 className="rk-heading mb-0 text-uppercase small rk-text-cyan" style={{ letterSpacing: '0.08em' }}>
            Roommate Status ({activeRows.length})
          </h6>
          <button
            type="button"
            className="btn btn-link btn-sm text-decoration-none fw-semibold p-0 rk-text-gold"
            onClick={() => onNavigate('/settlements')}
          >
            Full Ledger →
          </button>
        </div>

        {activeRows.length === 0 ? (
          <div className="rk-card-subtle p-4 text-center">
            <div className="rk-hud-title fw-bold mb-1">Roommates abhi nahi jude</div>
            <small className="rk-muted d-block mb-3">
              Start by adding your roommates and monthly rent in the Expenses console.
            </small>
            <button
              type="button"
              className="btn btn-sm rk-btn-crimson px-3 rk-btn-touch"
              onClick={() => onNavigate('/expenses')}
            >
              + Add Roommates &amp; Rent
            </button>
          </div>
        ) : (
          <>
            <div className="rk-bays-grid">
              {orderedMobileRows.map((row, idx) => {
                const isPaid = row.status === 'paid';
                const isOpen = expandedBayId === row.id;
                const hideMobileExtra = idx >= 4 && !showAllBays;

                return (
                  <div
                    key={row.id}
                    className={`rk-bay-card ${isPaid ? 'settled' : 'pending'} p-2 p-md-3 ${hideMobileExtra ? 'd-none d-lg-flex' : 'd-flex'} flex-column gap-2`}
                  >
                    <div className="d-flex justify-content-between align-items-center gap-2">
                      <div
                        className="d-flex align-items-center gap-2 flex-grow-1 min-w-0"
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedBayId(isOpen ? null : row.id)}
                      >
                        <div
                          className="rk-avatar-ring flex-shrink-0"
                          style={{ width: 32, height: 32, fontSize: '0.8rem' }}
                        >
                          {row.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="fw-bold text-truncate">{row.name}</div>
                          <div className="fs-6 fs-md-5 fw-bold tabular-nums lh-1" style={{ color: isPaid || row.refundCredit > 0 ? 'var(--rk-cyan)' : 'var(--rk-gold-text)' }}>
                            {row.refundCredit > 0
                              ? `Get ₹${formatINR(row.refundCredit)}`
                              : `₹${formatINR(row.totalPayable)}`}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => isAdmin && onTogglePaymentStatus(row.name)}
                          className={`btn btn-sm px-2 px-md-3 ${isPaid ? 'rk-badge-paid' : 'rk-badge-pending'}`}
                          title={isAdmin ? 'Click to toggle Paid/Pending' : 'Admin controls payment status'}
                        >
                          {isPaid ? 'PAID' : 'PENDING'}
                        </button>

                        <button
                          type="button"
                          className="btn btn-sm d-lg-none p-1 rk-muted border-0 bg-transparent"
                          onClick={() => setExpandedBayId(isOpen ? null : row.id)}
                          aria-label={`Inspect ${row.name} breakdown`}
                        >
                          {isOpen ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Desktop always visible compact strip; Mobile expands on tap */}
                    <div className={`${isOpen ? 'd-flex' : 'd-none d-lg-flex'} flex-wrap gap-1 pt-2 border-top`} style={{ borderColor: 'var(--rk-border)' }}>
                      <span className="rk-tag-chip tabular-nums" style={{ fontSize: '0.72rem' }}>
                        Base: ₹{formatINR(row.baseRent)}
                      </span>
                      <span className="rk-tag-chip tabular-nums" style={{ fontSize: '0.72rem' }}>
                        Shop: ₹{formatINR(row.sharedShop)}
                      </span>
                      {row.personalCredit > 0 && (
                        <span className="rk-tag-chip tabular-nums" style={{ fontSize: '0.72rem' }}>
                          Udhaar: ₹{formatINR(row.personalCredit)}
                        </span>
                      )}
                      {row.paidByCredit > 0 && (
                        <span className="rk-tag-chip tabular-nums rk-text-cyan" style={{ fontSize: '0.72rem' }}>
                          Paid: -₹{formatINR(row.paidByCredit)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {orderedMobileRows.length > 4 && (
              <button
                type="button"
                className="rk-show-more-btn d-lg-none mt-2"
                onClick={() => setShowAllBays((p) => !p)}
              >
                <span>
                  {showAllBays
                    ? 'Show Fewer Roommates'
                    : `Show All Roommates (${orderedMobileRows.length - 4} more)`}
                </span>
                {showAllBays ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
