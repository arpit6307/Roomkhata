import { useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '../components/Icons.jsx';
import { formatINR, round2 } from '../utils/calculateSplit.js';

export default function SettlementsPage({
  cycle,
  summary,
  isAdmin = true,
  onTogglePaymentStatus,
  onUpdatePartialPaid,
}) {
  const [expandedMember, setExpandedMember] = useState(null);
  const partialPayments = cycle.partialPayments || {};
  const activeRows = summary.rows.filter((r) => r.active);

  const settledCount = activeRows.filter((r) => r.status === 'paid').length;
  const settledPct = activeRows.length > 0 ? Math.round((settledCount / activeRows.length) * 100) : 0;

  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      <div className="rk-card rk-edge-cyan p-3 p-md-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div>
            <div className="rk-hud-title small fw-bold rk-text-gold" style={{ fontSize: '0.7rem', letterSpacing: '0.1em' }}>
              SETTLEMENT TELEMETRY
            </div>
            <h4 className="mb-0 rk-heading">Member Settlement Ledger</h4>
            <small className="rk-muted">
              {cycle.monthLabel || cycle.id} • Paid &amp; Pending collection tracker
            </small>
          </div>
          <span className="rk-badge-paid px-3 py-2 tabular-nums">
            {settledCount} / {activeRows.length} Settled ({settledPct}%)
          </span>
        </div>
        <div className="rk-energy-bar">
          <div className="rk-energy-fill" style={{ width: `${settledPct}%` }} />
        </div>
        <div className="rk-mobile-grid-2 d-md-none mt-2">
          <div className="rk-mobile-kpi-card-clean rk-edge-cyan">
            <div className="rk-muted" style={{ fontSize: '0.68rem' }}>Collected</div>
            <div className="fw-bold tabular-nums rk-text-cyan">₹{formatINR(summary.totalPaid)}</div>
          </div>
          <div className="rk-mobile-kpi-card-clean rk-edge-gold">
            <div className="rk-muted" style={{ fontSize: '0.68rem' }}>Pending</div>
            <div className="fw-bold tabular-nums rk-text-gold">₹{formatINR(summary.totalPending)}</div>
          </div>
        </div>
      </div>

      <div className="rk-card p-3 p-md-4">
        {summary.rows.length === 0 ? (
          <div className="rk-card-subtle p-4 text-center small rk-muted">
            No roommates in this cycle yet. Add roommates in <strong>Add Expense</strong>.
          </div>
        ) : (
          <>
            {/* Desktop Instrument Table */}
            <div className="table-responsive d-none d-md-block">
              <table className="table rk-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Roommate</th>
                    <th className="text-end">Base Rent</th>
                    <th className="text-end">Pool Adj.</th>
                    <th className="text-end">Shared Shop</th>
                    <th className="text-end">Personal</th>
                    {summary.totalPaidByMembers > 0 && <th className="text-end">Paid Direct</th>}
                    <th className="text-end">Total Payable</th>
                    <th className="text-end">Partial Paid (₹)</th>
                    <th className="text-end">Balance Due</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.rows.map((row) => {
                    const partial = row.status === 'paid' ? row.totalPayable : round2(partialPayments[row.name] || 0);
                    const due = round2(Math.max(0, row.totalPayable - partial));
                    return (
                      <tr key={row.id} style={{ opacity: row.active ? 1 : 0.5 }}>
                        <td>
                          <div className="fw-semibold">{row.name}</div>
                          {!row.active && <small className="rk-muted">Inactive</small>}
                        </td>
                        <td className="text-end tabular-nums">₹{formatINR(row.baseRent)}</td>
                        <td className="text-end tabular-nums">₹{formatINR(row.poolAdjustment)}</td>
                        <td className="text-end tabular-nums">₹{formatINR(row.sharedShop)}</td>
                        <td className="text-end tabular-nums">₹{formatINR(row.personalCredit)}</td>
                        {summary.totalPaidByMembers > 0 && (
                          <td className="text-end tabular-nums fw-semibold" style={{ color: row.paidByCredit > 0 ? 'var(--rk-cyan)' : 'var(--rk-text-muted)' }}>
                            {row.paidByCredit > 0 ? `-₹${formatINR(row.paidByCredit)}` : '—'}
                          </td>
                        )}
                        <td className="text-end tabular-nums fw-bold">
                          {row.refundCredit > 0 ? (
                            <span className="rk-text-cyan">Get ₹{formatINR(row.refundCredit)}</span>
                          ) : (
                            `₹${formatINR(row.totalPayable)}`
                          )}
                        </td>
                        <td className="text-end" style={{ width: '120px' }}>
                          {row.active && (
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              disabled={!isAdmin || row.status === 'paid'}
                              className="form-control form-control-sm text-end tabular-nums"
                              value={partial}
                              onChange={(e) => onUpdatePartialPaid(row.name, Number(e.target.value || 0))}
                            />
                          )}
                        </td>
                        <td className="text-end tabular-nums fw-bold" style={{ color: due > 0 ? 'var(--rk-gold-text)' : 'var(--rk-cyan)' }}>
                          ₹{formatINR(due)}
                        </td>
                        <td className="text-center">
                          {row.active ? (
                            <button
                              type="button"
                              disabled={!isAdmin}
                              onClick={() => isAdmin && onTogglePaymentStatus(row.name)}
                              className={`btn btn-sm px-3 ${
                                row.status === 'paid' ? 'rk-badge-paid' : 'rk-badge-pending'
                              }`}
                            >
                              {row.status === 'paid' ? 'PAID' : 'PENDING'}
                            </button>
                          ) : (
                            <span className="rk-tag-chip">INACTIVE</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Expandable Suit Bay Cards (Pending first) */}
            <div className="d-md-none d-flex flex-column gap-2">
              {[...summary.rows]
                .sort((a, b) => Number(b.active) - Number(a.active) || Number(a.status === 'paid') - Number(b.status === 'paid'))
                .map((row) => {
                const isOpen = expandedMember === row.id;
                const partial = row.status === 'paid' ? row.totalPayable : round2(partialPayments[row.name] || 0);
                const due = round2(Math.max(0, row.totalPayable - partial));
                return (
                  <div
                    key={row.id}
                    className={`rk-bay-card ${row.status === 'paid' ? 'settled' : 'pending'} p-2 px-3`}
                    style={{ opacity: row.active ? 1 : 0.55 }}
                  >
                    <div className="d-flex justify-content-between align-items-center gap-2">
                      <button
                        type="button"
                        className="btn btn-link p-0 text-decoration-none d-flex align-items-center gap-2 flex-grow-1 text-start"
                        style={{ color: 'var(--rk-text)' }}
                        onClick={() => setExpandedMember(isOpen ? null : row.id)}
                      >
                        <span className="fw-bold">{row.name}</span>
                        {isOpen ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />}
                      </button>
                      <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        <span className="fw-bold tabular-nums" style={{ color: due > 0 ? 'var(--rk-gold-text)' : 'var(--rk-cyan)' }}>
                          ₹{formatINR(due)}
                        </span>
                        {row.active && (
                          <button
                            type="button"
                            disabled={!isAdmin}
                            onClick={() => isAdmin && onTogglePaymentStatus(row.name)}
                            className={`btn btn-sm px-2 ${
                              row.status === 'paid' ? 'rk-badge-paid' : 'rk-badge-pending'
                            }`}
                          >
                            {row.status === 'paid' ? 'PAID' : 'PENDING'}
                          </button>
                        )}
                      </div>
                    </div>

                    {isOpen && (
                      <div className="mt-2 pt-2 border-top small" style={{ borderColor: 'var(--rk-border)' }}>
                        <div className="d-flex justify-content-between py-1">
                          <span className="rk-muted">Base Rent</span>
                          <span className="tabular-nums">₹{formatINR(row.baseRent)}</span>
                        </div>
                        <div className="d-flex justify-content-between py-1">
                          <span className="rk-muted">Pool Adjustment</span>
                          <span className="tabular-nums">₹{formatINR(row.poolAdjustment)}</span>
                        </div>
                        <div className="d-flex justify-content-between py-1">
                          <span className="rk-muted">Shared Shop</span>
                          <span className="tabular-nums">₹{formatINR(row.sharedShop)}</span>
                        </div>
                        <div className="d-flex justify-content-between py-1">
                          <span className="rk-muted">Personal Udhaar</span>
                          <span className="tabular-nums">₹{formatINR(row.personalCredit)}</span>
                        </div>
                        {row.paidByCredit > 0 && (
                          <div className="d-flex justify-content-between py-1">
                            <span className="rk-text-cyan fw-semibold">Paid Direct Credit (-)</span>
                            <span className="tabular-nums fw-semibold rk-text-cyan">
                              -₹{formatINR(row.paidByCredit)}
                            </span>
                          </div>
                        )}
                        {row.refundCredit > 0 && (
                          <div className="d-flex justify-content-between py-1">
                            <span className="rk-text-cyan fw-bold">Room Refund Due</span>
                            <span className="tabular-nums fw-bold rk-text-cyan">
                              +₹{formatINR(row.refundCredit)}
                            </span>
                          </div>
                        )}
                        {row.active && row.status !== 'paid' && isAdmin && (
                          <div className="d-flex justify-content-between align-items-center pt-2 mt-1 border-top" style={{ borderColor: 'var(--rk-border)' }}>
                            <span className="rk-muted">Partial Paid (₹)</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              className="form-control form-control-sm text-end tabular-nums"
                              style={{ width: '115px' }}
                              value={partial}
                              onChange={(e) => onUpdatePartialPaid(row.name, Number(e.target.value || 0))}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
