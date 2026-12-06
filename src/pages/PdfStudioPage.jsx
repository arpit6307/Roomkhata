import { useEffect, useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  PdfIcon,
  QrIcon,
  ShareIcon,
} from '../components/Icons.jsx';
import {
  buildHinglishExplanationDisplay,
  buildWhatsAppSummary,
  formatINR,
} from '../utils/calculateSplit.js';
import {
  generateMasterReportPdf,
  generateMemberHinglishPdf,
  shareMemberHinglishPdfViaWhatsApp,
} from '../utils/pdfGenerator.js';
import { buildUpiUri, generateUpiQrDataUrl } from '../utils/upiQrHelper.js';

export default function PdfStudioPage({ cycle, summary, upiSettings, onSaveUpiSettings }) {
  const [copied, setCopied] = useState(false);
  const [copiedUpiLink, setCopiedUpiLink] = useState(false);
  const [quickUpi, setQuickUpi] = useState('');
  const [qrPreviews, setQrPreviews] = useState({});
  const [qrModal, setQrModal] = useState(null);
  const [showPaidSlips, setShowPaidSlips] = useState(false);
  const [expandedFormulaName, setExpandedFormulaName] = useState(null);

  const activeRows = summary.rows.filter((r) => r.active);
  const unpaidRows = activeRows.filter((r) => r.status !== 'paid');
  const paidRows = activeRows.filter((r) => r.status === 'paid');
  const orderedSlipRows = [...unpaidRows, ...paidRows];

  useEffect(() => {
    let cancelled = false;
    async function buildPreviews() {
      if (!upiSettings.upiId || activeRows.length === 0) {
        setQrPreviews({});
        return;
      }
      const next = {};
      for (const row of activeRows) {
        if (row.totalPayable > 0) {
          next[row.name] = await generateUpiQrDataUrl({
            upiId: upiSettings.upiId,
            payeeName: upiSettings.displayName || 'RoomKhata',
            amount: row.totalPayable,
            note: `RoomKhata ${cycle.id} ${row.name}`,
          });
        }
      }
      if (!cancelled) setQrPreviews(next);
    }
    buildPreviews();
    return () => {
      cancelled = true;
    };
  }, [upiSettings.upiId, upiSettings.displayName, cycle.id, summary.exactDatasetTotal, activeRows.length]);

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppSummary(cycle, summary, upiSettings.upiId);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      alert(text);
    }
  };

  const [shareHint, setShareHint] = useState('');

  const handleOpenMemberWhatsApp = async (row) => {
    const res = await shareMemberHinglishPdfViaWhatsApp({
      row,
      cycle,
      summary,
      upiId: upiSettings.upiId,
      adminName: upiSettings.displayName,
    });
    if (res?.method === 'download-and-whatsapp') {
      setShareHint(
        `Detailed PDF downloaded for ${row.name}! Drag & drop it into the opened WhatsApp chat.`
      );
      setTimeout(() => setShareHint(''), 5500);
    }
  };

  const handleOpenQrModal = async (row) => {
    const uri = buildUpiUri({
      upiId: upiSettings.upiId || 'admin@upi',
      payeeName: upiSettings.displayName || 'RoomKhata',
      amount: row.totalPayable,
      note: `RoomKhata ${cycle.id} ${row.name}`,
    });
    const qrDataUrl =
      qrPreviews[row.name] ||
      (await generateUpiQrDataUrl({
        upiId: upiSettings.upiId || 'admin@upi',
        payeeName: upiSettings.displayName || 'RoomKhata',
        amount: row.totalPayable,
        note: `RoomKhata ${cycle.id} ${row.name}`,
      }));
    setQrModal({
      row,
      uri,
      qrDataUrl,
      hinglish: buildHinglishExplanationDisplay(row),
    });
  };

  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      <div>
        <h4 className="mb-0 rk-heading">PDF &amp; UPI QR Studio</h4>
        <small className="rk-muted">
          1-Click Master Report PDF &amp; individual Hinglish payment slips with dynamic UPI QR codes
        </small>
      </div>

      {shareHint && (
        <div
          className="alert py-2 px-3 mb-0 small fw-semibold"
          style={{
            backgroundColor: 'var(--rk-mint-soft)',
            color: 'var(--rk-mint)',
            border: '1px solid var(--rk-mint)',
            borderRadius: '12px',
          }}
        >
          {shareHint}
        </div>
      )}

      {/* Master Cycle PDF Card */}
      <div className="rk-card p-3 p-md-4 rk-card-mint-highlight">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3">
          <div className="min-w-0">
            <h5 className="rk-heading mb-1 text-truncate">Master Report — {cycle.monthLabel || cycle.id}</h5>
            <small className="rk-muted d-none d-sm-block">
              Full ledger table, itemized shop receipts, exit pool notes, and settlement status summary
            </small>
          </div>
          <div className="rk-mobile-grid-2 d-md-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-1 px-2 px-md-3 rk-btn-touch"
              onClick={handleCopyWhatsApp}
            >
              {copied ? <CheckIcon size={15} className="text-success flex-shrink-0" /> : <CopyIcon size={15} className="flex-shrink-0" />}
              <span className="text-truncate">{copied ? 'Copied!' : 'WhatsApp'}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm rk-btn-emerald d-inline-flex align-items-center justify-content-center gap-1 px-2 px-md-3 rk-btn-touch"
              onClick={() =>
                generateMasterReportPdf({
                  cycle,
                  summary,
                  upiId: upiSettings.upiId,
                  adminName: upiSettings.displayName,
                })
              }
            >
              <PdfIcon size={15} className="flex-shrink-0" />
              <span className="text-truncate">Master PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Individual Roommate Slip Cards */}
      {activeRows.length === 0 ? (
        <div className="rk-card p-4 text-center small rk-muted">
          Add roommates in <strong>Add Expense</strong> to generate individual Hinglish PDF slips &amp; UPI QR codes.
        </div>
      ) : (
        <>
          <div className="row g-3">
            {orderedSlipRows.map((row) => {
              const isPaid = row.status === 'paid';
              const hidePaidOnMobile = !showPaidSlips && isPaid && unpaidRows.length > 0;
              const isFormulaOpen = expandedFormulaName === row.name;

              return (
                <div
                  key={row.id}
                  className={`col-12 col-md-6 col-xl-4 ${hidePaidOnMobile ? 'd-none d-lg-block' : ''}`}
                >
                  <div className="rk-card p-3 h-100 d-flex flex-column justify-content-between gap-2 gap-md-3">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="min-w-0">
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <span className="fw-bold text-truncate">{row.name}</span>
                          <span
                            className={`badge rounded-pill flex-shrink-0 ${
                              isPaid ? 'rk-badge-paid' : 'rk-badge-pending'
                            }`}
                            style={{ fontSize: '0.66rem' }}
                          >
                            {row.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="fs-4 fw-bold tabular-nums" style={{ color: 'var(--rk-mint)' }}>
                          {row.refundCredit > 0 ? `Get ₹${formatINR(row.refundCredit)}` : `₹${formatINR(row.totalPayable)}`}
                        </div>
                        {row.paidByCredit > 0 && (
                          <div className="small rk-text-cyan tabular-nums fw-semibold" style={{ fontSize: '0.7rem' }}>
                            Paid upfront: -₹{formatINR(row.paidByCredit)}
                          </div>
                        )}

                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-decoration-none d-sm-none rk-muted mt-1"
                          style={{ fontSize: '0.72rem', minHeight: 'auto' }}
                          onClick={() => setExpandedFormulaName(isFormulaOpen ? null : row.name)}
                        >
                          {isFormulaOpen ? 'Hide split formula ▴' : 'View split formula ▾'}
                        </button>

                        <small
                          className={`rk-muted mt-1 ${isFormulaOpen ? 'd-block' : 'd-none d-sm-block'}`}
                          style={{ fontSize: '0.74rem' }}
                        >
                          {buildHinglishExplanationDisplay(row)}
                        </small>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenQrModal(row)}
                        className="btn p-1 rounded-3 bg-white border flex-shrink-0"
                        title="Enlarge UPI QR"
                        style={{ width: 62, height: 62 }}
                      >
                        {qrPreviews[row.name] ? (
                          <img src={qrPreviews[row.name]} alt={`QR ${row.name}`} className="img-fluid" />
                        ) : (
                          <QrIcon size={28} className="text-secondary" />
                        )}
                      </button>
                    </div>

                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm rk-btn-emerald flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1 rk-btn-touch"
                        onClick={() =>
                          generateMemberHinglishPdf({
                            row,
                            cycle,
                            summary,
                            upiId: upiSettings.upiId,
                            adminName: upiSettings.displayName,
                          })
                        }
                      >
                        <PdfIcon size={16} />
                        <span>Hinglish Slip</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-1 px-3 rk-btn-touch"
                        onClick={() => handleOpenMemberWhatsApp(row)}
                      >
                        <ShareIcon size={16} />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {unpaidRows.length > 0 && paidRows.length > 0 && (
            <button
              type="button"
              className="rk-show-more-btn d-lg-none"
              onClick={() => setShowPaidSlips((p) => !p)}
            >
              <span>
                {showPaidSlips
                  ? 'Hide Paid Roommate Slips'
                  : `Show Paid / Settled Slips (${paidRows.length})`}
              </span>
              {showPaidSlips ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
            </button>
          )}
        </>
      )}

      {qrModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          onClick={() => setQrModal(null)}
          style={{
            backgroundColor: 'rgba(9, 13, 22, 0.75)',
            backdropFilter: 'blur(8px)',
            zIndex: 1080,
          }}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            style={{ maxWidth: '410px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content overflow-hidden border-0 shadow-lg">
              {/* Suit-Up Targeting Header */}
              <div
                className="p-3 px-4 text-white d-flex justify-content-between align-items-center"
                style={{
                  background: 'linear-gradient(135deg, #1B222C 0%, #B3141C 100%)',
                  borderBottom: '2px solid var(--rk-gold)',
                }}
              >
                <div>
                  <div className="rk-hud-title small fw-semibold" style={{ fontSize: '0.7rem', letterSpacing: '0.1em', color: '#E8B23A' }}>
                    SUIT-UP VERIFIED UPI TARGET
                  </div>
                  <h5 className="mb-0 fw-bold">
                    {qrModal.row.name} • {cycle.monthLabel || cycle.id}
                  </h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setQrModal(null)}
                  aria-label="Close"
                />
              </div>

              <div className="modal-body p-4 text-center">
                {upiSettings.upiId ? (
                  <div className="mb-3">
                    <span className="rk-badge-paid px-3 py-1">
                      Payee UPI: {upiSettings.upiId}
                    </span>
                  </div>
                ) : (
                  <div className="alert alert-warning py-2 small mb-3">
                    Admin UPI ID not set yet. Open <strong>Admin Settings</strong> (top-right) to save your UPI ID.
                  </div>
                )}

                {/* Suit-Up Targeting-Frame QR Card */}
                {qrModal.qrDataUrl && (
                  <div
                    className="d-inline-block p-3 bg-white shadow-sm mb-3 position-relative"
                    style={{
                      border: '2px solid var(--rk-cyan)',
                      borderRadius: '6px',
                      boxShadow: '0 0 22px var(--rk-cyan-soft)',
                    }}
                  >
                    <img
                      src={qrModal.qrDataUrl}
                      alt={`UPI QR for ${qrModal.row.name}`}
                      className="img-fluid d-block"
                      style={{ width: '195px', height: '195px' }}
                    />
                    <div className="mt-2 pt-2 border-top d-flex justify-content-center gap-2 fw-semibold" style={{ fontSize: '0.68rem', color: '#475569' }}>
                      <span>GPay</span>
                      <span>•</span>
                      <span>PhonePe</span>
                      <span>•</span>
                      <span>Paytm</span>
                      <span>•</span>
                      <span>BHIM</span>
                    </div>
                  </div>
                )}

                {/* Amount & Breakdown */}
                <div className="fs-3 fw-bold tabular-nums mb-1" style={{ color: 'var(--rk-mint)' }}>
                  ₹{formatINR(qrModal.row.totalPayable)}
                </div>
                <div className="small rk-card-subtle p-2 px-3 text-start mb-3" style={{ fontSize: '0.78rem' }}>
                  {qrModal.hinglish}
                </div>

                {/* Primary + Secondary Actions */}
                <div className="d-flex flex-column gap-2">
                  <a href={qrModal.uri} className="btn rk-btn-emerald w-100 rk-btn-touch">
                    Pay ₹{formatINR(qrModal.row.totalPayable)} (Choose UPI App)
                  </a>
                  <div className="d-flex flex-wrap gap-2">
                    {qrModal.qrDataUrl && (
                      <button
                        type="button"
                        className="btn btn-sm rk-btn-brand flex-fill d-inline-flex align-items-center justify-content-center gap-1"
                        onClick={async () => {
                          const shareText = `${qrModal.hinglish}\nScan QR or tap link to pay ₹${formatINR(qrModal.row.totalPayable)}:\n${qrModal.uri}`;
                          try {
                            const res = await fetch(qrModal.qrDataUrl);
                            const blob = await res.blob();
                            const file = new File([blob], `RoomKhata_QR_${qrModal.row.name}.png`, {
                              type: 'image/png',
                            });
                            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                              await navigator.share({
                                title: `Pay ₹${formatINR(qrModal.row.totalPayable)} — RoomKhata`,
                                text: shareText,
                                files: [file],
                              });
                              return;
                            }
                          } catch (err) {
                            if (err?.name === 'AbortError') return;
                          }
                          // Desktop fallback: download QR PNG + open WhatsApp
                          const a = document.createElement('a');
                          a.href = qrModal.qrDataUrl;
                          a.download = `RoomKhata_QR_${qrModal.row.name}.png`;
                          a.click();
                          const phone = (qrModal.row.whatsapp || '').replace(/\D/g, '');
                          const url = phone
                            ? `https://wa.me/${phone}?text=${encodeURIComponent(shareText)}`
                            : `https://wa.me/?text=${encodeURIComponent(shareText)}`;
                          window.open(url, '_blank', 'noopener,noreferrer');
                        }}
                      >
                        <ShareIcon size={14} />
                        <span>Share QR</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary flex-fill"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(qrModal.uri);
                          setCopiedUpiLink(true);
                          setTimeout(() => setCopiedUpiLink(false), 2000);
                        } catch {}
                      }}
                    >
                      {copiedUpiLink ? '✓ Copied Link' : 'Copy UPI Link'}
                    </button>
                    {qrModal.qrDataUrl && (
                      <a
                        href={qrModal.qrDataUrl}
                        download={`RoomKhata_QR_${qrModal.row.name}.png`}
                        className="btn btn-sm btn-outline-secondary flex-fill"
                      >
                        Save PNG
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
