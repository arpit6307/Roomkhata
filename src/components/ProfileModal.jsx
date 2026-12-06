import { useEffect, useRef, useState } from 'react';
import { adminSendPasswordReset, uploadDpToCloudinary } from '../firebase/config.js';
import { formatINR } from '../utils/calculateSplit.js';
import CustomSelect from './CustomSelect.jsx';
import {
  CheckIcon,
  CopyIcon,
  KeyIcon,
  LogOutIcon,
  ShieldIcon,
  TrashIcon,
  UserIcon,
} from './Icons.jsx';

export default function ProfileModal({
  isOpen,
  onClose,
  isAdmin,
  realIsAdmin,
  impersonatedMember,
  onSwitchMember,
  roomMembers = [],
  summary,
  firebaseUser,
  userProfile,
  roomMeta,
  upiSettings,
  onSaveProfile,
  onResetAllData,
  onLogout,
}) {
  const activeProfile = impersonatedMember || userProfile;

  const [displayName, setDisplayName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bioNote, setBioNote] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [whatsappReminders, setWhatsappReminders] = useState(true);
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [uploadingDp, setUploadingDp] = useState(false);
  const [dpError, setDpError] = useState('');

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [copiedPayUpi, setCopiedPayUpi] = useState(false);

  // Admin Power: Switch & Reset Password
  const memberAccounts = roomMembers.filter((m) => m.role === 'member');
  const [selectedSwitchUid, setSelectedSwitchUid] = useState('');
  const [resetStatus, setResetStatus] = useState('');

  const fileRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setDisplayName(activeProfile?.displayName || (!impersonatedMember ? upiSettings?.displayName : '') || '');
      setWhatsapp(activeProfile?.whatsapp || '');
      setUpiId(upiSettings?.upiId || roomMeta?.upiId || '');
      setBioNote(activeProfile?.bioNote || '');
      setBloodGroup(activeProfile?.bloodGroup || '');
      setEmergencyContact(activeProfile?.emergencyContact || '');
      setWhatsappReminders(activeProfile?.whatsappReminders !== false);
      setPhotoDataUrl(activeProfile?.photoDataUrl || '');
      setSavedToast(false);
      setDpError('');
      setResetStatus('');
      setSelectedSwitchUid(impersonatedMember?.uid || memberAccounts[0]?.uid || '');
    }
  }, [isOpen, activeProfile, impersonatedMember, upiSettings, roomMeta]);

  if (!isOpen) return null;

  const initial = (displayName || activeProfile?.email || 'U').charAt(0).toUpperCase();
  const memberSummaryRow = summary?.rows?.find(
    (r) => r.name.toLowerCase() === (displayName || '').toLowerCase()
  );

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDpError('');
    setUploadingDp(true);
    try {
      const secureUrl = await uploadDpToCloudinary(file);
      setPhotoDataUrl(secureUrl);
    } catch (err) {
      setDpError(err?.message || 'Failed to upload DP to Cloudinary.');
    } finally {
      setUploadingDp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        targetUid: impersonatedMember?.uid || null,
        displayName: displayName.trim() || 'Member',
        whatsapp: whatsapp.trim(),
        upiId: isAdmin && !impersonatedMember ? upiId.trim() : undefined,
        bioNote: bioNote.trim(),
        bloodGroup: bloodGroup.trim(),
        emergencyContact: emergencyContact.trim(),
        whatsappReminders,
        photoDataUrl,
      });
      setSavedToast(true);
      setTimeout(() => {
        setSavedToast(false);
        onClose();
      }, 750);
    } finally {
      setSaving(false);
    }
  };

  const selectedSwitchMember = memberAccounts.find((m) => m.uid === selectedSwitchUid);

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
        className="modal-dialog modal-dialog-centered modal-dialog-scrollable"
        style={{ maxWidth: '500px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content overflow-hidden border-0 shadow-lg">
          {/* Suit-Up Gunmetal-Crimson Banner + Reactor Ring DP */}
          <div
            className="p-4 text-white d-flex justify-content-between align-items-start"
            style={{
              background: 'linear-gradient(135deg, #1B222C 0%, #B3141C 100%)',
              borderBottom: '2px solid var(--rk-gold)',
            }}
          >
            <div className="d-flex align-items-center gap-3">
              <div>
                {photoDataUrl ? (
                  <div className="rk-avatar-ring-lg">
                    <img
                      src={photoDataUrl}
                      alt={displayName}
                      className="w-100 h-100 object-fit-cover"
                    />
                  </div>
                ) : (
                  <div className="rk-avatar-ring-lg">
                    {initial}
                  </div>
                )}
              </div>

              <div>
                <div className="d-flex align-items-center gap-2">
                  <h5 className="mb-0 fw-bold">{displayName || 'User'}</h5>
                  <span
                    className="badge rounded-pill"
                    style={{ backgroundColor: 'rgba(255,255,255,0.22)', fontSize: '0.68rem' }}
                  >
                    {impersonatedMember
                      ? 'ADMIN STEALTH VIEW'
                      : isAdmin
                      ? 'ROOM ADMIN'
                      : 'ROOMMATE'}
                  </span>
                </div>
                <div className="small opacity-75">
                  {activeProfile?.email || firebaseUser?.email}
                </div>
                <div className="d-flex align-items-center gap-2 mt-1">
                  <span className="small opacity-75" style={{ fontSize: '0.72rem' }}>
                    {roomMeta?.roomName || 'My RoomKhata'}
                  </span>
                  {activeProfile?.roomId && (
                    <button
                      type="button"
                      className="btn btn-sm p-0 px-2 rounded-pill text-white border border-white border-opacity-50"
                      style={{ fontSize: '0.66rem', backgroundColor: 'rgba(255,255,255,0.12)' }}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(activeProfile.roomId);
                          setCopiedRoom(true);
                          setTimeout(() => setCopiedRoom(false), 1800);
                        } catch {}
                      }}
                    >
                      {copiedRoom ? (
                        <>
                          <CheckIcon size={11} /> Copied
                        </>
                      ) : (
                        <>
                          <CopyIcon size={11} /> {activeProfile.roomId}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onClose}
              aria-label="Close"
            />
          </div>

          <form onSubmit={handleSubmit} className="d-flex flex-column overflow-hidden">
            <div className="modal-body p-4 d-flex flex-column gap-3" style={{ maxHeight: '66vh', overflowY: 'auto' }}>
              {/* Cloudinary DP Upload */}
              <div className="rk-card-subtle p-2 px-3 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2 small fw-semibold">
                  <UserIcon size={16} style={{ color: 'var(--rk-brand)' }} />
                  <span>{uploadingDp ? 'Uploading DP to Cloudinary...' : 'Profile Photo (DP)'}</span>
                </div>
                <div className="d-flex gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="d-none"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    disabled={uploadingDp}
                    className="btn btn-sm rk-btn-brand"
                    onClick={() => fileRef.current?.click()}
                  >
                    {uploadingDp ? 'Uploading...' : photoDataUrl ? 'Change DP' : 'Upload DP'}
                  </button>
                  {photoDataUrl && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => setPhotoDataUrl('')}
                      title="Remove DP"
                    >
                      <TrashIcon size={14} />
                    </button>
                  )}
                </div>
              </div>

              {dpError && <div className="alert alert-danger py-2 small mb-0">{dpError}</div>}

              {/* Basic Details */}
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold rk-muted mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold rk-muted mb-1">
                    WhatsApp / Phone No.
                  </label>
                  <input
                    type="tel"
                    className="form-control tabular-nums"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="e.g., 919876543210"
                  />
                </div>
              </div>

              {/* ADMIN UPI FIELD vs ROOMMATE 3 USEFUL FEATURES */}
              {isAdmin && !impersonatedMember ? (
                <div>
                  <label className="form-label small fw-semibold rk-muted mb-1">
                    Room Admin UPI ID (for QR Billing)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g., arpit@okicici"
                  />
                </div>
              ) : (
                <>
                  {/* Feature 1: My Monthly Payable & 1-Tap Copy Room UPI */}
                  <div
                    className="p-3 rounded-3 d-flex justify-content-between align-items-center gap-2"
                    style={{ backgroundColor: 'var(--rk-mint-soft)', border: '1px solid var(--rk-mint)' }}
                  >
                    <div>
                      <small className="rk-muted d-block" style={{ fontSize: '0.72rem' }}>
                        My Current Month Payable
                      </small>
                      <div className="fs-5 fw-bold tabular-nums" style={{ color: 'var(--rk-mint)' }}>
                        ₹{formatINR(memberSummaryRow?.totalPayable || 0)}
                        {memberSummaryRow && (
                          <span className="ms-2 badge rounded-pill rk-badge-pending" style={{ fontSize: '0.65rem' }}>
                            {memberSummaryRow.status.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                    {roomMeta?.upiId && (
                      <button
                        type="button"
                        className="btn btn-sm rk-btn-emerald"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(roomMeta.upiId);
                            setCopiedPayUpi(true);
                            setTimeout(() => setCopiedPayUpi(false), 1800);
                          } catch {}
                        }}
                      >
                        {copiedPayUpi ? '✓ Copied UPI' : `Copy UPI`}
                      </button>
                    )}
                  </div>

                  {/* Feature 2: Blood Group & Emergency Contact */}
                  <div className="row g-2">
                    <div className="col-4">
                      <label className="form-label small fw-semibold rk-muted mb-1">Blood Group</label>
                      <input
                        type="text"
                        className="form-control"
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value)}
                        placeholder="e.g., O+"
                      />
                    </div>
                    <div className="col-8">
                      <label className="form-label small fw-semibold rk-muted mb-1">
                        Emergency Home Contact
                      </label>
                      <input
                        type="tel"
                        className="form-control tabular-nums"
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value)}
                        placeholder="Parent / Home mobile no."
                      />
                    </div>
                  </div>

                  {/* Feature 3: WhatsApp Bill Reminder Toggle */}
                  <div className="rk-card-subtle p-2 px-3 d-flex justify-content-between align-items-center">
                    <span className="small fw-medium">WhatsApp Rent &amp; Bill Reminders</span>
                    <div className="form-check form-switch mb-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="wa-rem-switch"
                        checked={whatsappReminders}
                        onChange={(e) => setWhatsappReminders(e.target.checked)}
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="form-label small fw-semibold rk-muted mb-1">
                  Room / Bed / College Note (Optional)
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={bioNote}
                  onChange={(e) => setBioNote(e.target.value)}
                  placeholder="e.g., Window Bed • B.Tech"
                />
              </div>

              {/* SUPER ADMIN POWER PANEL (Only visible to real Admin) */}
              {realIsAdmin && (
                <div
                  className="p-3 rounded-3 d-flex flex-column gap-2"
                  style={{ backgroundColor: 'var(--rk-brand-soft)', border: '1px solid var(--rk-brand)' }}
                >
                  <div className="d-flex align-items-center gap-2 fw-bold small" style={{ color: 'var(--rk-brand)' }}>
                    <ShieldIcon size={16} />
                    <span>Admin Power: Switch Account &amp; Reset Password</span>
                  </div>

                  {impersonatedMember ? (
                    <button
                      type="button"
                      className="btn btn-sm rk-btn-brand w-100"
                      onClick={() => {
                        onSwitchMember?.(null);
                        onClose();
                      }}
                    >
                      Exit Stealth Mode (Back to Admin)
                    </button>
                  ) : memberAccounts.length === 0 ? (
                    <small className="rk-muted">
                      No roommate login accounts created yet. Create logins in Add Expense → Rent &amp; Roster.
                    </small>
                  ) : (
                    <>
                      <CustomSelect
                        value={selectedSwitchUid}
                        onChange={setSelectedSwitchUid}
                        placeholder="Select roommate account"
                        options={memberAccounts.map((m) => ({
                          value: m.uid,
                          label: `${m.displayName || m.memberName} (${m.email})`,
                        }))}
                      />
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          disabled={!selectedSwitchMember}
                          className="btn btn-sm rk-btn-brand flex-fill"
                          onClick={() => {
                            if (!selectedSwitchMember) return;
                            onSwitchMember?.(selectedSwitchMember);
                            onClose();
                          }}
                        >
                          Switch &amp; View Account
                        </button>
                        <button
                          type="button"
                          disabled={!selectedSwitchMember?.email}
                          className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                          onClick={async () => {
                            if (!selectedSwitchMember?.email) return;
                            try {
                              await adminSendPasswordReset(selectedSwitchMember.email);
                              setResetStatus(
                                `Password reset link sent to ${selectedSwitchMember.email}!`
                              );
                            } catch (err) {
                              setResetStatus(err?.message || 'Failed to send reset link.');
                            }
                          }}
                        >
                          <KeyIcon size={14} /> Reset PW
                        </button>
                      </div>
                      {resetStatus && (
                        <small className="fw-semibold" style={{ color: 'var(--rk-mint)' }}>
                          {resetStatus}
                        </small>
                      )}
                    </>
                  )}
                </div>
              )}

              {savedToast && (
                <div
                  className="p-2 px-3 rounded-3 small fw-semibold text-center"
                  style={{ backgroundColor: 'var(--rk-mint-soft)', color: 'var(--rk-mint)' }}
                >
                  ✓ Profile saved!
                </div>
              )}
            </div>

            <div className="modal-footer justify-content-between">
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                  onClick={() => {
                    onClose();
                    onLogout?.();
                  }}
                >
                  <LogOutIcon size={14} /> Logout
                </button>
                {realIsAdmin && !impersonatedMember && onResetAllData && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      if (window.confirm('Clear all local cycles and start fresh?')) {
                        onResetAllData();
                        onClose();
                      }
                    }}
                  >
                    Reset Data
                  </button>
                )}
              </div>

              <button type="submit" disabled={saving || uploadingDp} className="btn rk-btn-emerald btn-sm px-3">
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
