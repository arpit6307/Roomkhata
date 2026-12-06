import { useEffect, useId, useMemo, useState } from 'react';
import { calculateSplit, formatINR, round2 } from '../utils/calculateSplit.js';
import { AuditIcon, ChevronDownIcon, ChevronUpIcon, TrendIcon } from './Icons.jsx';

function formatCompactINR(val) {
  const n = Number(val) || 0;
  if (n >= 100000) {
    return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (n >= 1000) {
    return `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `₹${Math.round(n)}`;
}

function getNiceCeiling(rawMax) {
  if (rawMax <= 1000) return 1000;
  const step =
    rawMax <= 5000 ? 1000 : rawMax <= 20000 ? 4000 : rawMax <= 50000 ? 10000 : 25000;
  return Math.ceil(rawMax / step) * step;
}

export default function TrendAndAudit({ cycles = [], activeCycle }) {
  const uid = useId().replace(/:/g, '');
  const rentGradId = `rkRentGrad-${uid}`;
  const shopGradId = `rkShopGrad-${uid}`;

  const [chartMode, setChartMode] = useState('grouped'); // 'grouped' | 'stacked'
  const [showMobileStats, setShowMobileStats] = useState(false);
  const [showMobileAudit, setShowMobileAudit] = useState(false);

  const recentCycles = useMemo(() => (Array.isArray(cycles) ? cycles.slice(-6) : []), [cycles]);

  const chartData = useMemo(
    () =>
      recentCycles.map((c) => {
        const s = calculateSplit(c);
        const shopTotal = round2(s.totalSharedShop + s.totalPersonal);
        const combined = round2(s.totalRent + shopTotal);
        return {
          id: c.id,
          shortLabel: (c.monthLabel || c.id).split(' ')[0].slice(0, 3),
          fullLabel: c.monthLabel || c.id,
          rent: s.totalRent,
          shop: shopTotal,
          combined,
        };
      }),
    [recentCycles]
  );

  const [selectedCycleId, setSelectedCycleId] = useState(
    () => activeCycle?.id || chartData[chartData.length - 1]?.id || null
  );

  useEffect(() => {
    if (activeCycle?.id && chartData.some((d) => d.id === activeCycle.id)) {
      setSelectedCycleId(activeCycle.id);
    } else if (chartData.length > 0 && !chartData.some((d) => d.id === selectedCycleId)) {
      setSelectedCycleId(chartData[chartData.length - 1].id);
    }
  }, [activeCycle?.id, chartData, selectedCycleId]);

  const selectedData =
    chartData.find((d) => d.id === selectedCycleId) ||
    chartData[chartData.length - 1] ||
    null;

  const periodTotalRent = round2(chartData.reduce((acc, d) => acc + d.rent, 0));
  const periodTotalShop = round2(chartData.reduce((acc, d) => acc + d.shop, 0));
  const periodGrandTotal = round2(periodTotalRent + periodTotalShop);
  const avgMonthly = chartData.length > 0 ? round2(periodGrandTotal / chartData.length) : 0;
  const rentSharePct = periodGrandTotal > 0 ? Math.round((periodTotalRent / periodGrandTotal) * 100) : 0;
  const shopSharePct = periodGrandTotal > 0 ? 100 - rentSharePct : 0;

  const rawMax =
    chartMode === 'grouped'
      ? Math.max(1000, ...chartData.map((d) => Math.max(d.rent, d.shop)))
      : Math.max(1000, ...chartData.map((d) => d.combined));
  const yCeiling = getNiceCeiling(rawMax * 1.08);

  // SVG Layout geometry
  const svgW = 540;
  const svgH = 250;
  const padL = 54;
  const padR = 18;
  const padT = 22;
  const padB = 40;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const baseY = padT + plotH;

  const colCount = Math.max(1, chartData.length);
  const slotW = plotW / colCount;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  // Trendline points for combined spend
  const trendPoints = chartData
    .map((d, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const val = chartMode === 'grouped' ? Math.max(d.rent, d.shop) : d.combined;
      const cy = baseY - (val / yCeiling) * plotH;
      return `${cx},${cy}`;
    })
    .join(' ');

  const auditLogs = activeCycle?.auditLogs || [];

  return (
    <section id="zone-analytics" aria-label="Analytics and Audit Trail">
      <div className="row g-4">
        {/* Left 7 cols: Enhanced 6-Month Rent vs. Grocery/Shop Chart */}
        <div className="col-12 col-lg-7">
          <div className="rk-card p-3 p-md-4 h-100 d-flex flex-column gap-3">
            {/* Title + Mode Toggle */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center gap-2">
                <TrendIcon size={20} className="rk-text-cyan" />
                <div>
                  <h6 className="rk-section-title mb-0">6-Month Rent vs. Grocery Spend</h6>
                  <small className="rk-muted" style={{ fontSize: '0.74rem' }}>
                    Tap ya hover karein kisi bhi month par detailed breakdown ke liye
                  </small>
                </div>
              </div>

              <div className="btn-group btn-group-sm">
                <button
                  type="button"
                  className={`btn ${chartMode === 'grouped' ? 'rk-btn-brand' : 'rk-btn-hud-outline'}`}
                  onClick={() => setChartMode('grouped')}
                  style={{ minHeight: 32 }}
                >
                  Side-by-Side
                </button>
                <button
                  type="button"
                  className={`btn ${chartMode === 'stacked' ? 'rk-btn-brand' : 'rk-btn-hud-outline'}`}
                  onClick={() => setChartMode('stacked')}
                  style={{ minHeight: 32 }}
                >
                  Stacked
                </button>
              </div>
            </div>

            {/* Top Summary Ratio Strip (Collapsible on mobile < 992px, always shown on desktop) */}
            <div className={`row g-2 ${showMobileStats ? 'd-flex' : 'd-none d-lg-flex'}`}>
              <div className="col-4">
                <div className="rk-card-subtle rk-edge-crimson p-2 px-2 px-sm-3">
                  <div className="rk-muted" style={{ fontSize: '0.68rem' }}>Period Total</div>
                  <div className="fw-bold tabular-nums small text-truncate">₹{formatINR(periodGrandTotal)}</div>
                </div>
              </div>
              <div className="col-4">
                <div className="rk-card-subtle rk-edge-gold p-2 px-2 px-sm-3">
                  <div className="rk-muted" style={{ fontSize: '0.68rem' }}>Avg / Month</div>
                  <div className="fw-bold tabular-nums small rk-text-gold text-truncate">₹{formatINR(avgMonthly)}</div>
                </div>
              </div>
              <div className="col-4">
                <div className="rk-card-subtle rk-edge-cyan p-2 px-2 px-sm-3">
                  <div className="rk-muted" style={{ fontSize: '0.68rem' }}>Rent vs Shop</div>
                  <div className="fw-bold tabular-nums small rk-text-cyan text-truncate">
                    {rentSharePct}% / {shopSharePct}%
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="rk-show-more-btn d-lg-none"
              onClick={() => setShowMobileStats((p) => !p)}
              aria-expanded={showMobileStats}
            >
              <span>{showMobileStats ? 'Hide 6-Month Summary Totals' : 'Show 6-Month Totals & Average'}</span>
              {showMobileStats ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
            </button>

            {/* Interactive SVG Chart */}
            <div className="rk-card-subtle p-2 p-sm-3">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 px-1">
                <div className="d-flex align-items-center gap-3 small">
                  <span className="d-inline-flex align-items-center gap-1 fw-semibold" style={{ fontSize: '0.78rem' }}>
                    <span
                      className="d-inline-block"
                      style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: 'var(--rk-crimson)' }}
                    />
                    Rent
                  </span>
                  <span className="d-inline-flex align-items-center gap-1 fw-semibold" style={{ fontSize: '0.78rem' }}>
                    <span
                      className="d-inline-block"
                      style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: 'var(--rk-cyan)' }}
                    />
                    Shop &amp; Udhaar
                  </span>
                </div>
                {chartMode === 'stacked' && chartData.length >= 2 && (
                  <span className="d-inline-flex align-items-center gap-1 small rk-muted" style={{ fontSize: '0.72rem' }}>
                    <span
                      className="d-inline-block"
                      style={{ width: 14, height: 2, backgroundColor: 'var(--rk-gold)' }}
                    />
                    Total Trend
                  </span>
                )}
              </div>

              {chartData.length === 0 ? (
                <div className="py-5 text-center small rk-muted">
                  No monthly cycle data available yet.
                </div>
              ) : (
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-100 d-block"
                  role="img"
                  aria-label="6-month Rent vs Grocery Spend chart"
                >
                  <defs>
                    <linearGradient id={rentGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#DC2626" />
                      <stop offset="100%" stopColor="#8F1016" />
                    </linearGradient>
                    <linearGradient id={shopGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5CE1FF" />
                      <stop offset="100%" stopColor="#0A7EA4" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Y-Axis Gridlines + Labels */}
                  {yTicks.map((ratio) => {
                    const y = baseY - ratio * plotH;
                    const tickVal = yCeiling * ratio;
                    return (
                      <g key={ratio}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={svgW - padR}
                          y2={y}
                          stroke="var(--rk-border)"
                          strokeWidth={ratio === 0 ? '1.3' : '0.8'}
                          strokeDasharray={ratio === 0 ? undefined : '4 4'}
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fontFamily="Chakra Petch, sans-serif"
                          fill="var(--rk-text-muted)"
                        >
                          {formatCompactINR(tickVal)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Month Slots & Bars */}
                  {chartData.map((d, idx) => {
                    const slotX = padL + idx * slotW;
                    const centerX = slotX + slotW / 2;
                    const isSelected = selectedData?.id === d.id;
                    const isActiveCycle = activeCycle?.id === d.id;

                    // Grouped vs Stacked Geometry
                    const singleBarW = Math.min(28, Math.max(14, slotW * 0.28));
                    const gapBetween = 4;
                    const stackedBarW = Math.min(42, Math.max(22, slotW * 0.44));

                    const rentH = d.rent > 0 ? Math.max(4, (d.rent / yCeiling) * plotH) : 0;
                    const shopH = d.shop > 0 ? Math.max(4, (d.shop / yCeiling) * plotH) : 0;
                    const totalH = d.combined > 0 ? Math.max(4, (d.combined / yCeiling) * plotH) : 0;

                    return (
                      <g
                        key={d.id}
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={() => setSelectedCycleId(d.id)}
                        onClick={() => setSelectedCycleId(d.id)}
                      >
                        {/* Subtle Highlight Band Behind Selected Month */}
                        <rect
                          x={slotX + 3}
                          y={padT - 6}
                          width={Math.max(10, slotW - 6)}
                          height={plotH + 10}
                          rx="6"
                          fill={isSelected ? 'var(--rk-cyan-soft)' : 'transparent'}
                          stroke={isSelected ? 'var(--rk-border-cyan)' : 'transparent'}
                          strokeWidth="1"
                        />

                        {chartMode === 'grouped' ? (
                          <>
                            {/* Rent Bar */}
                            {rentH > 0 ? (
                              <>
                                <rect
                                  x={centerX - singleBarW - gapBetween / 2}
                                  y={baseY - rentH}
                                  width={singleBarW}
                                  height={rentH}
                                  rx="4"
                                  fill={`url(#${rentGradId})`}
                                />
                                <text
                                  x={centerX - singleBarW / 2 - gapBetween / 2}
                                  y={baseY - rentH - 5}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fontWeight="700"
                                  fontFamily="Chakra Petch, sans-serif"
                                  fill="var(--rk-text)"
                                >
                                  {formatCompactINR(d.rent)}
                                </text>
                              </>
                            ) : (
                              <rect
                                x={centerX - singleBarW - gapBetween / 2}
                                y={baseY - 3}
                                width={singleBarW}
                                height="3"
                                rx="1.5"
                                fill="var(--rk-border)"
                              />
                            )}

                            {/* Shop Bar */}
                            {shopH > 0 ? (
                              <>
                                <rect
                                  x={centerX + gapBetween / 2}
                                  y={baseY - shopH}
                                  width={singleBarW}
                                  height={shopH}
                                  rx="4"
                                  fill={`url(#${shopGradId})`}
                                />
                                <text
                                  x={centerX + singleBarW / 2 + gapBetween / 2}
                                  y={baseY - shopH - 5}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fontWeight="700"
                                  fontFamily="Chakra Petch, sans-serif"
                                  fill="var(--rk-cyan)"
                                >
                                  {formatCompactINR(d.shop)}
                                </text>
                              </>
                            ) : (
                              <rect
                                x={centerX + gapBetween / 2}
                                y={baseY - 3}
                                width={singleBarW}
                                height="3"
                                rx="1.5"
                                fill="var(--rk-border)"
                              />
                            )}
                          </>
                        ) : (
                          <>
                            {/* Stacked Mode */}
                            {rentH > 0 && (
                              <rect
                                x={centerX - stackedBarW / 2}
                                y={baseY - rentH}
                                width={stackedBarW}
                                height={rentH}
                                rx={shopH > 0 ? 0 : 4}
                                fill={`url(#${rentGradId})`}
                              />
                            )}
                            {shopH > 0 && (
                              <rect
                                x={centerX - stackedBarW / 2}
                                y={baseY - rentH - shopH}
                                width={stackedBarW}
                                height={shopH}
                                rx="4"
                                fill={`url(#${shopGradId})`}
                              />
                            )}
                            {totalH === 0 && (
                              <rect
                                x={centerX - stackedBarW / 2}
                                y={baseY - 3}
                                width={stackedBarW}
                                height="3"
                                rx="1.5"
                                fill="var(--rk-border)"
                              />
                            )}
                            {totalH > 0 && (
                              <text
                                x={centerX}
                                y={baseY - rentH - shopH - 6}
                                textAnchor="middle"
                                fontSize="9.5"
                                fontWeight="700"
                                fontFamily="Chakra Petch, sans-serif"
                                fill="var(--rk-gold-text)"
                              >
                                {formatCompactINR(d.combined)}
                              </text>
                            )}
                          </>
                        )}

                        {/* X-Axis Month Label */}
                        <text
                          x={centerX}
                          y={baseY + 17}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={isSelected ? '700' : '500'}
                          fontFamily="Chakra Petch, sans-serif"
                          fill={isSelected ? 'var(--rk-cyan)' : 'var(--rk-text-muted)'}
                        >
                          {d.shortLabel}
                        </text>

                        {isActiveCycle && (
                          <rect
                            x={centerX - 10}
                            y={baseY + 23}
                            width="20"
                            height="3"
                            rx="1.5"
                            fill="var(--rk-gold)"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Overlay Gold Trend Line in Stacked Mode */}
                  {chartMode === 'stacked' && chartData.length >= 2 && (
                    <g pointerEvents="none">
                      <polyline
                        fill="none"
                        stroke="var(--rk-gold)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={trendPoints}
                      />
                      {chartData.map((d, idx) => {
                        const cx = padL + slotW * idx + slotW / 2;
                        const cy = baseY - (d.combined / yCeiling) * plotH;
                        return (
                          <circle
                            key={`pt-${d.id}`}
                            cx={cx}
                            cy={cy}
                            r="3.5"
                            fill="var(--rk-surface)"
                            stroke="var(--rk-gold)"
                            strokeWidth="2"
                          />
                        );
                      })}
                    </g>
                  )}
                </svg>
              )}
            </div>

            {/* Selected Month Detailed Inspection Bar */}
            {selectedData && (
              <div className="rk-bay-card settled p-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="fw-bold small rk-heading">{selectedData.fullLabel}</span>
                  {selectedData.id === activeCycle?.id && (
                    <span className="rk-badge-paid" style={{ fontSize: '0.62rem', padding: '0.12rem 0.5rem' }}>
                      ACTIVE
                    </span>
                  )}
                </div>

                <div className="d-flex flex-wrap align-items-center gap-3 small tabular-nums">
                  <span>
                    <span className="rk-muted">Rent:</span>{' '}
                    <strong className="rk-text-crimson">₹{formatINR(selectedData.rent)}</strong>
                  </span>
                  <span>
                    <span className="rk-muted">Shop:</span>{' '}
                    <strong className="rk-text-cyan">₹{formatINR(selectedData.shop)}</strong>
                  </span>
                  <span>
                    <span className="rk-muted">Total:</span>{' '}
                    <strong className="rk-text-gold">₹{formatINR(selectedData.combined)}</strong>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 cols: Chronological Vertical Audit Timeline */}
        <div className="col-12 col-lg-5">
          <div className="rk-card p-3 p-md-4 h-100 shadow-sm d-flex flex-column">
            <div className="d-flex align-items-center justify-content-between gap-2 mb-2 mb-lg-3">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <AuditIcon className="flex-shrink-0" style={{ color: 'var(--rk-gold)' }} />
                <h6 className="rk-section-title mb-0 text-truncate">Flight-Log Audit</h6>
              </div>
              <span className="rk-tag-chip tabular-nums text-nowrap flex-shrink-0" style={{ fontSize: '0.7rem' }}>
                {auditLogs.length} events
              </span>
            </div>

            <button
              type="button"
              className="rk-show-more-btn d-lg-none mb-2"
              onClick={() => setShowMobileAudit((p) => !p)}
              aria-expanded={showMobileAudit}
            >
              <span>{showMobileAudit ? 'Hide Audit Logs' : `Show Audit Logs (${auditLogs.length})`}</span>
              {showMobileAudit ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
            </button>

            <div className={showMobileAudit ? 'd-block' : 'd-none d-lg-block'}>
              {auditLogs.length === 0 ? (
                <div className="rk-card-subtle p-4 text-center small rk-muted my-auto">
                  No edits recorded in this billing cycle yet.
                </div>
              ) : (
                <div style={{ maxHeight: '340px', overflowY: 'auto' }} className="pe-1">
                  <div className="rk-timeline">
                    {auditLogs.slice(0, 25).map((log) => (
                      <div key={log.id} className="rk-timeline-item">
                        <div className="d-flex justify-content-between align-items-center">
                          <span className="fw-semibold small">{log.action}</span>
                          <small className="rk-muted" style={{ fontSize: '0.7rem' }}>
                            {new Date(log.timestamp).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </small>
                        </div>
                        <div className="small rk-muted tabular-nums">
                          {log.field}:{' '}
                          <span className="text-decoration-line-through">{String(log.oldValue)}</span>{' '}
                          → <strong style={{ color: 'var(--rk-cyan)' }}>{String(log.newValue)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
