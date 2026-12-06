import { useState } from 'react';
import { PoolIcon } from '../components/Icons.jsx';
import { formatINR, round2 } from '../utils/calculateSplit.js';

export default function ExitPoolPage({ cycle, isAdmin = true, onUpdateExitPool }) {
  const activeMembers = (cycle.members || []).filter((m) => m.active !== false);
  const [poolName, setPoolName] = useState(cycle.exitPool?.name || '');
  const [poolGiven, setPoolGiven] = useState(cycle.exitPool?.given ?? 0);
  const [poolLoan, setPoolLoan] = useState(cycle.exitPool?.loan ?? 0);
  const [allocations, setAllocations] = useState(cycle.exitPool?.allocations || {});

  const netPool = round2(Number(poolGiven || 0) - Number(poolLoan || 0));
  const totalAllocated = round2(
    activeMembers.reduce((sum, m) => sum + Number(allocations[m.name] || 0), 0)
  );
  const unallocated = round2(netPool - totalAllocated);

  const handleAllocationChange = (memberName, rawVal) => {
    const val = rawVal === '' ? 0 : round2(rawVal);
    const updated = { ...allocations, [memberName]: val };
    const others = activeMembers.filter((m) => m.name !== memberName);
    if (others.length === 1) {
      updated[others[0].name] = round2(Math.max(0, netPool - val));
    }
    setAllocations(updated);
  };

  const handleAutoBalance = (targetName) => {
    const otherSum = activeMembers
      .filter((m) => m.name !== targetName)
      .reduce((sum, m) => sum + Number(allocations[m.name] || 0), 0);
    setAllocations({ ...allocations, [targetName]: round2(Math.max(0, netPool - otherSum)) });
  };

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateExitPool({
      name: poolName.trim(),
      given: round2(poolGiven),
      loan: round2(poolLoan),
      allocations,
    });
  };

  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      <div>
        <h4 className="mb-0 rk-heading">Exit Pool &amp; Loan Splitter</h4>
        <small className="rk-muted">
          Handle mid-month roommate exits with auto-balancing pool allocations
        </small>
      </div>

      <form onSubmit={handleSave} className="rk-card p-3 p-md-4 d-flex flex-column gap-4">
        <fieldset disabled={!isAdmin} className="d-flex flex-column gap-4 border-0 p-0 m-0">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-3">
              <label className="form-label small fw-semibold rk-muted">Exited Roommate Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Aaradhya / Rohit"
                value={poolName}
                onChange={(e) => setPoolName(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label small fw-semibold rk-muted">Deposit Given (₹)</label>
              <input
                type="number"
                step="0.01"
                className="form-control tabular-nums"
                value={poolGiven}
                onChange={(e) => setPoolGiven(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label small fw-semibold rk-muted">Old Loan Deducted (₹)</label>
              <input
                type="number"
                step="0.01"
                className="form-control tabular-nums text-danger"
                value={poolLoan}
                onChange={(e) => setPoolLoan(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-3">
              <div
                className="rk-card-subtle rk-edge-cyan p-2 px-3 d-flex d-md-block justify-content-between align-items-center text-md-center"
                style={{ borderColor: 'var(--rk-border-cyan)' }}
              >
                <div className="rk-hud-title small rk-muted text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '0.08em' }}>
                  Net Pool Reactor
                </div>
                <div className="fs-4 fw-bold tabular-nums rk-text-cyan">
                  ₹{formatINR(netPool)}
                </div>
              </div>
            </div>
          </div>

          <div className="rk-card-subtle p-2 p-sm-3">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="d-flex align-items-center gap-2 fw-semibold small rk-hud-title">
                <PoolIcon size={18} style={{ color: 'var(--rk-crimson)' }} />
                <span>Pool Allocation Split</span>
              </div>
              <span
                className={`tabular-nums ${
                  unallocated === 0 ? 'rk-badge-paid' : 'rk-badge-gold'
                }`}
              >
                {unallocated === 0 ? 'Balanced (₹0 left)' : `Left: ₹${formatINR(unallocated)}`}
              </span>
            </div>

            {activeMembers.length === 0 ? (
              <p className="rk-muted small mb-0">
                Add active roommates in <strong>Add Expense</strong> first to allocate the exit pool.
              </p>
            ) : (
              <div className="d-flex flex-column gap-2 gap-md-3">
                {activeMembers.map((m) => {
                  const val = Number(allocations[m.name] || 0);
                  const pct = netPool > 0 ? Math.min(100, Math.round((val / netPool) * 100)) : 0;
                  return (
                    <div key={m.name} className="rk-bay-card p-2 p-sm-3">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-bold">{m.name}</span>
                          <span className="rk-tag-chip tabular-nums" style={{ fontSize: '0.7rem' }}>
                            {pct}%
                          </span>
                        </div>
                        <div className="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-between justify-content-sm-end">
                          <div className="input-group input-group-sm flex-grow-1" style={{ maxWidth: '175px' }}>
                            <span className="input-group-text">₹</span>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control tabular-nums"
                              value={val}
                              onChange={(e) => handleAllocationChange(m.name, e.target.value)}
                            />
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm rk-btn-hud-outline flex-shrink-0"
                            onClick={() => handleAutoBalance(m.name)}
                          >
                            Fill Bal
                          </button>
                        </div>
                      </div>

                      <input
                        type="range"
                        className="form-range mb-2"
                        min="0"
                        max={Math.max(100, netPool)}
                        step="1"
                        value={val}
                        onChange={(e) => handleAllocationChange(m.name, e.target.value)}
                      />
                      <div className="rk-energy-bar">
                        <div
                          className="rk-energy-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </fieldset>

        <div className="d-flex justify-content-end">
          {isAdmin ? (
            <button type="submit" className="btn rk-btn-emerald w-100 w-md-auto px-4 rk-btn-touch">
              Save Exit Pool Allocation
            </button>
          ) : (
            <span className="badge rk-badge-pending px-3 py-2 text-wrap text-center">
              View Only — Only Room Admin can edit Exit Pool
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
