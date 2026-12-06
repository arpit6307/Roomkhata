import { useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  InstallIcon,
  KeyIcon,
  SendIcon,
  ShareIcon,
  ShieldIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
} from '../components/Icons.jsx';
import { buildHinglishExplanationDisplay, formatINR } from '../utils/calculateSplit.js';

export default function AdminHubPage({
  cycles,
  activeCycle,
  summary,
  roomMembers = [],
  upiSettings,
  onSwitchMember,
  onToggleMemberDisabled,
  onDeleteMemberAccount,
  onSaveMemberPassword,
  onBroadcastAnnouncement,
  onRefreshMembers,
}) {
  const [expandedUid, setExpandedUid] = useState(null);
  const [revealedPasswords, setRevealedPasswords] = useState({});
  const [editingPwUid, setEditingPwUid] = useState(null);
  const [editingPwVal, setEditingPwVal] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [broadcastSent, setBroadcastSent] = useState(false);

  const memberAccounts = roomMembers.filter((m) => m.role === 'member');
  const disabledCount = memberAccounts.filter((m) => m.disabled).length;
  const pendingRows = (summary?.rows || []).filter((r) => r.active && r.status !== 'paid');

  const toggleReveal = (uid) => {
    setRevealedPasswords((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  const handleCopy = async (id, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {}
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'RoomKhata v2.0',
      cycles,
      memberAccounts: memberAccounts.map(({ savedPassword, ...rest }) => rest),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RoomKhata_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!announcement.trim()) return;
    await onBroadcastAnnouncement?.(`📢 [ANNOUNCEMENT] ${announcement.trim()}`);
    setAnnouncement('');
    setBroadcastSent(true);
    setTimeout(() => setBroadcastSent(false), 2500);
  };

  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="mb-0 rk-heading d-flex align-items-center gap-2">
            <ShieldIcon size={22} style={{ color: 'var(--rk-brand)' }} />
            <span>Admin Command Hub</span>
          </h4>
          <small className="rk-muted">
            Inspect roommate profiles, view saved passwords, disable/delete accounts, and broadcast notices
          </small>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={onRefreshMembers}
          >
            Refresh List
          </button>
          <button
            type="button"
            className="btn btn-sm rk-btn-brand d-inline-flex align-items-center gap-1"
            onClick={handleDownloadBackup}
          >
            <InstallIcon size={15} />
            <span>Backup JSON</span>
          </button>
        </div>
      </div>

      {/* Admin Quick Stats */}
      <div className="row g-3">
        <div className="col-6 col-md-3">
          <div className="rk-card rk-edge-crimson p-3">
            <small className="rk-muted rk-hud-title fw-semibold text-uppercase" style={{ fontSize: '0.72rem' }}>Roommate Logins</small>
            <div className="fs-3 fw-bold tabular-nums rk-text-crimson">
              {memberAccounts.length}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="rk-card rk-edge-cyan p-3">
            <small className="rk-muted rk-hud-title fw-semibold text-uppercase" style={{ fontSize: '0.72rem' }}>Active Accounts</small>
            <div className="fs-3 fw-bold tabular-nums rk-text-cyan">
              {memberAccounts.length - disabledCount}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="rk-card rk-edge-crimson p-3">
            <small className="rk-muted rk-hud-title fw-semibold text-uppercase" style={{ fontSize: '0.72rem' }}>Disabled Accounts</small>
            <div className="fs-3 fw-bold tabular-nums rk-text-alarm">
              {disabledCount}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="rk-card rk-edge-gold p-3">
            <small className="rk-muted rk-hud-title fw-semibold text-uppercase" style={{ fontSize: '0.72rem' }}>Pending Payments</small>
            <div className="fs-3 fw-bold tabular-nums rk-text-gold">
              {pendingRows.length}
            </div>
          </div>
        </div>
      </div>

      {/* Roommate Accounts & Credentials Vault (Preserved per A1) */}
      <div className="rk-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="rk-heading mb-0 d-flex align-items-center gap-2">
            <UsersIcon size={19} className="rk-text-cyan" />
            <span>Roommate Accounts &amp; Password Vault</span>
          </h5>
        </div>

        {memberAccounts.length === 0 ? (
          <div className="rk-card-subtle p-4 text-center small rk-muted">
            No roommate login accounts found yet. Go to <strong>Add Expense → Rent &amp; Roster</strong> and click the <strong>Key (🔑)</strong> icon next to a roommate to create their login.
          </div>
        ) : (
          <div className="row g-3">
            {memberAccounts.map((m) => {
              const name = m.displayName || m.memberName || 'Member';
              const initial = name.charAt(0).toUpperCase();
              const isExpanded = expandedUid === m.uid;
              const isRevealed = Boolean(revealedPasswords[m.uid]);
              const row = summary?.rows?.find(
                (r) => r.name.toLowerCase() === name.toLowerCase()
              );

              return (
                <div key={m.uid} className="col-12 col-lg-6">
                  <div
                    className={`rk-bay-card ${m.disabled ? 'exited' : 'settled'} p-3 h-100 d-flex flex-column justify-content-between gap-2 gap-md-3`}
                    style={{ opacity: m.disabled ? 0.72 : 1 }}
                  >
                    {/* Header: Avatar + Name + Status */}
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
                        {m.photoDataUrl ? (
                          <div className="rk-avatar-ring flex-shrink-0" style={{ width: 42, height: 42 }}>
                            <img
                              src={m.photoDataUrl}
                              alt={name}
                              className="w-100 h-100 object-fit-cover"
                            />
                          </div>
                        ) : (
                          <div
                            className="rk-avatar-ring flex-shrink-0"
                            style={{ width: 42, height: 42, fontSize: '1rem' }}
                          >
                            {initial}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="d-flex align-items-center gap-2">
                            <span className="fw-bold text-truncate">{name}</span>
                            <span
                              className={`flex-shrink-0 ${
                                m.disabled ? 'rk-badge-pending' : 'rk-badge-paid'
                              }`}
                              style={{ fontSize: '0.62rem' }}
                            >
                              {m.disabled ? 'DISABLED' : 'ACTIVE'}
                            </span>
                          </div>
                          <small className="rk-muted d-block text-truncate">{m.email}</small>
                          {m.whatsapp && (
                            <small className="rk-muted tabular-nums d-block text-truncate" style={{ fontSize: '0.72rem' }}>
                              WhatsApp: {m.whatsapp}
                            </small>
                          )}
                        </div>
                      </div>

                      {row && (
                        <div className="text-end flex-shrink-0">
                          <div className="fw-bold tabular-nums" style={{ color: 'var(--rk-mint)' }}>
                            {row.refundCredit > 0
                              ? `Get ₹${formatINR(row.refundCredit)}`
                              : `₹${formatINR(row.totalPayable)}`}
                          </div>
                          <span
                            className={`badge rounded-pill ${
                              row.status === 'paid' ? 'rk-badge-paid' : 'rk-badge-pending'
                            }`}
                            style={{ fontSize: '0.6rem' }}
                          >
                            {row.status.toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="rk-show-more-btn d-md-none"
                      onClick={() => setExpandedUid(isExpanded ? null : m.uid)}
                      aria-expanded={isExpanded}
                    >
                      <span>{isExpanded ? 'Hide Profile, Password & Controls' : 'Manage Account & Password'}</span>
                      {isExpanded ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
                    </button>

                    {/* Expandable on Mobile (< 768px), always open on Desktop/Tablet */}
                    <div className={isExpanded ? 'd-flex flex-column gap-2' : 'd-none d-md-flex flex-md-column gap-3'}>
                      {/* Extra Profile Details */}
                      {(m.bloodGroup || m.emergencyContact || m.bioNote) && (
                        <div className="small rk-muted d-flex flex-wrap gap-3 px-1" style={{ fontSize: '0.75rem' }}>
                          {m.bloodGroup && <span>🩸 {m.bloodGroup}</span>}
                          {m.emergencyContact && <span>📞 Home: {m.emergencyContact}</span>}
                          {m.bioNote && <span>📝 {m.bioNote}</span>}
                        </div>
                      )}

                      {/* Password Vault Row */}
                      <div
                        className="p-2 px-3 rounded-3 d-flex justify-content-between align-items-center gap-2"
                        style={{ backgroundColor: 'var(--rk-card)', border: '1px solid var(--rk-border)' }}
                      >
                        {editingPwUid === m.uid ? (
                          <form
                            className="d-flex align-items-center gap-2 w-100"
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!editingPwVal.trim()) return;
                              await onSaveMemberPassword?.(m.uid, editingPwVal.trim());
                              setEditingPwUid(null);
                              setEditingPwVal('');
                            }}
                          >
                            <input
                              type="text"
                              className="form-control form-control-sm tabular-nums"
                              placeholder="Enter password to save in vault"
                              value={editingPwVal}
                              onChange={(e) => setEditingPwVal(e.target.value)}
                              autoFocus
                            />
                            <button type="submit" className="btn btn-sm rk-btn-emerald py-0 px-2">
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary py-0 px-2"
                              onClick={() => setEditingPwUid(null)}
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <>
                            <div className="d-flex align-items-center gap-2 small min-w-0">
                              <KeyIcon size={14} className="flex-shrink-0" style={{ color: 'var(--rk-brand)' }} />
                              <span className="rk-muted flex-shrink-0">Password:</span>
                              <span className="fw-bold tabular-nums text-truncate">
                                {m.savedPassword
                                  ? isRevealed
                                    ? m.savedPassword
                                    : '••••••••'
                                  : 'Not stored (legacy)'}
                              </span>
                            </div>
                            <div className="d-flex gap-1 flex-shrink-0">
                              {m.savedPassword && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary py-0 px-2"
                                    onClick={() => toggleReveal(m.uid)}
                                    title={isRevealed ? 'Hide password' : 'Show password'}
                                  >
                                    {isRevealed ? <EyeOffIcon size={13} /> : <EyeIcon size={13} />}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary py-0 px-2"
                                    onClick={() => handleCopy(m.uid, m.savedPassword)}
                                    title="Copy password"
                                  >
                                    {copiedId === m.uid ? (
                                      <CheckIcon size={13} className="text-success" />
                                    ) : (
                                      <CopyIcon size={13} />
                                    )}
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary py-0 px-2"
                                onClick={() => {
                                  setEditingPwUid(m.uid);
                                  setEditingPwVal(m.savedPassword || '');
                                }}
                                title="Save or update password in vault"
                              >
                                <EditIcon size={13} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Action Buttons: View Profile, Payment Nudge, Disable/Enable, Permanent Delete */}
                      <div className="d-flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-sm rk-btn-brand flex-fill d-inline-flex align-items-center justify-content-center gap-1"
                          onClick={() => onSwitchMember?.(m)}
                        >
                          <UserIcon size={14} />
                          <span>View Profile</span>
                        </button>

                        {row && row.status !== 'paid' && (
                          <button
                            type="button"
                            className="btn btn-sm rk-btn-emerald d-inline-flex align-items-center gap-1"
                            onClick={() => {
                              const msg = encodeURIComponent(
                                `Hi ${name}, ${activeCycle.monthLabel || activeCycle.id} ka payment pending hai.\n${buildHinglishExplanationDisplay(row)}${
                                  upiSettings?.upiId ? `\nPay via UPI: ${upiSettings.upiId}` : ''
                                }`
                              );
                              const phone = (m.whatsapp || '').replace(/\D/g, '');
                              window.open(
                                phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`,
                                '_blank',
                                'noopener,noreferrer'
                              );
                            }}
                          >
                            <ShareIcon size={14} /> Nudge
                          </button>
                        )}

                        <button
                          type="button"
                          className={`btn btn-sm ${
                            m.disabled ? 'btn-outline-success' : 'btn-outline-warning'
                          }`}
                          onClick={() => onToggleMemberDisabled?.(m)}
                        >
                          {m.disabled ? 'Enable' : 'Disable'}
                        </button>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Permanently delete ${name} (${m.email}) from RoomKhata?`
                              )
                            ) {
                              onDeleteMemberAccount?.(m);
                            }
                          }}
                        >
                          <TrashIcon size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Broadcast Announcement to Room Chat */}
      <div className="rk-card p-3 p-md-4">
        <h6 className="rk-heading mb-1">Broadcast Room Announcement</h6>
        <small className="rk-muted d-block mb-3">
          Send an official notice directly to the Room Group Chat for all roommates
        </small>
        <form onSubmit={handleBroadcast} className="d-flex flex-column flex-sm-row gap-2">
          <input
            type="text"
            className="form-control"
            placeholder="e.g., Sab log 5 tarikh tak November ka rent UPI kar dein!"
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
          />
          <button
            type="submit"
            disabled={!announcement.trim()}
            className="btn rk-btn-emerald px-3 d-inline-flex align-items-center justify-content-center gap-1 flex-shrink-0 rk-btn-touch"
          >
            <SendIcon size={15} />
            <span>{broadcastSent ? 'Sent!' : 'Broadcast'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
