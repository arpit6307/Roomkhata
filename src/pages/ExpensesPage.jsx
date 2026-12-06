import { useState } from 'react';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  KeyIcon,
  PersonalIcon,
  PlusIcon,
  RentIcon,
  SearchIcon,
  ShareIcon,
  ShopIcon,
  TrashIcon,
  UsersIcon,
} from '../components/Icons.jsx';
import CustomDatePicker from '../components/CustomDatePicker.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { formatINR, round2 } from '../utils/calculateSplit.js';

export default function ExpensesPage({
  cycle,
  summary,
  isAdmin = true,
  currentUid = null,
  roomId = null,
  initialTab = null,
  onCreateMemberLogin,
  onUpdateRent,
  onToggleMemberActive,
  onAddMember,
  onRemoveMember,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) {
  const resolvedDefaultTab =
    initialTab && (isAdmin || initialTab !== 'rent') ? initialTab : isAdmin ? 'rent' : 'shop';
  const [activeTab, setActiveTab] = useState(resolvedDefaultTab);
  const [mobileView, setMobileView] = useState('form'); // 'form' | 'receipts'
  const [showAllReceipts, setShowAllReceipts] = useState(false);
  const [credModal, setCredModal] = useState(null); // { member, email, password, created, error, loading }

  // Rent & Roster state
  const [rentInput, setRentInput] = useState(cycle.totalRent);
  const [splitInput, setSplitInput] = useState(cycle.splitCount);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');

  // Shared Shop state
  const activeMembers = (cycle.members || []).filter((m) => m.active !== false);
  const activeMemberNames = activeMembers.map((m) => m.name);
  const [shopAmount, setShopAmount] = useState('');
  const [shopNote, setShopNote] = useState('');
  const [shopDate, setShopDate] = useState(new Date().toISOString().slice(0, 10));
  const [shopPaidBy, setShopPaidBy] = useState(''); // '' = Room Pool / Dukaan Khata
  const [shopSplitMembers, setShopSplitMembers] = useState(null); // null = all active members

  const selectedShopPaidBy =
    shopPaidBy && activeMembers.some((m) => m.name === shopPaidBy) ? shopPaidBy : '';

  const effectiveShopMembers =
    shopSplitMembers === null
      ? activeMemberNames
      : shopSplitMembers.filter((name) => activeMemberNames.includes(name));

  const toggleShopMember = (name) => {
    const base = effectiveShopMembers;
    if (base.includes(name)) {
      if (base.length <= 1) return; // keep at least 1 selected
      setShopSplitMembers(base.filter((n) => n !== name));
    } else {
      setShopSplitMembers([...base, name]);
    }
  };

  // Personal Credit state
  const [personalMember, setPersonalMember] = useState(activeMembers[0]?.name || '');
  const [personalAmount, setPersonalAmount] = useState('');
  const [personalDate, setPersonalDate] = useState(new Date().toISOString().slice(0, 10));
  const [personalSource, setPersonalSource] = useState('shop');
  const [personalNote, setPersonalNote] = useState('');

  // Receipt Feed filter & edit state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [editingExp, setEditingExp] = useState(null);

  const selectedPersonalMember = activeMembers.some((m) => m.name === personalMember)
    ? personalMember
    : activeMembers[0]?.name || '';

  const handleSaveRent = (e) => {
    e.preventDefault();
    onUpdateRent(Number(rentInput || 0), Number(splitInput || 1));
  };

  const handleCreateMember = (e) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    onAddMember({ name: newMemberName.trim(), whatsapp: newMemberPhone.trim() });
    setNewMemberName('');
    setNewMemberPhone('');
  };

  const handleAddSharedShop = (e) => {
    e.preventDefault();
    const amt = round2(shopAmount);
    if (amt <= 0) return;
    onAddExpense({
      type: 'shared_shop',
      amount: amt,
      note: shopNote.trim() || 'Shared Shop Bill',
      paidBy: selectedShopPaidBy,
      splitMembers: effectiveShopMembers,
      createdAt: shopDate,
    });
    setShopAmount('');
    setShopNote('');
    setShopPaidBy('');
  };

  const handleAddPersonal = (e) => {
    e.preventDefault();
    const amt = round2(personalAmount);
    const target = selectedPersonalMember || activeMembers[0]?.name;
    if (amt <= 0 || !target) return;
    onAddExpense({
      type: 'personal',
      source: personalSource,
      amount: amt,
      member: target,
      note:
        personalNote.trim() ||
        (personalSource === 'shop' ? 'Personal Shop Udhaar' : 'Personal Udhaar'),
      createdAt: personalDate,
    });
    setPersonalAmount('');
    setPersonalNote('');
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingExp) return;
    const patch = {
      amount: round2(editingExp.amount),
      note: editingExp.note.trim() || 'Expense',
      createdAt: editingExp.createdAt,
    };
    if (editingExp.type === 'shared_shop') {
      patch.paidBy = editingExp.paidBy || '';
    }
    onEditExpense(editingExp.id, patch);
    setEditingExp(null);
  };

  const filteredExpenses = [...(cycle.expenses || [])]
    .reverse()
    .filter((exp) => {
      if (filterType !== 'all' && exp.type !== filterType) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (exp.note || '').toLowerCase().includes(q) ||
        (exp.member || '').toLowerCase().includes(q) ||
        (exp.paidBy || '').toLowerCase().includes(q)
      );
    });

  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      <div>
        <h4 className="mb-0 rk-heading">Rent &amp; Shop Khata</h4>
        <small className="rk-muted d-none d-sm-block">
          Manage room rent, roommate roster, daily shared groceries, and personal udhaar
        </small>
      </div>

      {/* Mobile Primary Workspace Switcher (< 992px) */}
      <div className="rk-segmented-pills d-lg-none">
        <button
          type="button"
          className={`rk-pill-tab ${mobileView === 'form' ? 'active' : ''}`}
          onClick={() => setMobileView('form')}
        >
          Log Entry / Rent
        </button>
        <button
          type="button"
          className={`rk-pill-tab ${mobileView === 'receipts' ? 'active' : ''}`}
          onClick={() => setMobileView('receipts')}
        >
          Receipts ({filteredExpenses.length})
        </button>
      </div>

      <div className="row g-4">
        {/* LEFT: Segmented Form */}
        <div className={`col-12 col-lg-6 ${mobileView === 'form' ? 'd-block' : 'd-none d-lg-block'}`}>
          <div className="rk-card p-3 p-md-4 h-100">
            <ul className="nav rk-segmented-pills mb-3" role="tablist">
              {isAdmin && (
                <li className="nav-item flex-fill text-center">
                  <button
                    type="button"
                    className={`nav-link w-100 justify-content-center px-1 ${activeTab === 'rent' ? 'active' : ''}`}
                    onClick={() => setActiveTab('rent')}
                  >
                    <RentIcon size={15} /> <span className="text-truncate">Rent</span>
                  </button>
                </li>
              )}
              <li className="nav-item flex-fill text-center">
                <button
                  type="button"
                  className={`nav-link w-100 justify-content-center px-1 ${activeTab === 'shop' ? 'active' : ''}`}
                  onClick={() => setActiveTab('shop')}
                >
                  <ShopIcon size={15} /> <span className="text-truncate">Shared Shop</span>
                </button>
              </li>
              <li className="nav-item flex-fill text-center">
                <button
                  type="button"
                  className={`nav-link w-100 justify-content-center px-1 ${activeTab === 'personal' ? 'active' : ''}`}
                  onClick={() => setActiveTab('personal')}
                >
                  <PersonalIcon size={15} /> <span className="text-truncate">Udhaar</span>
                </button>
              </li>
            </ul>

            {isAdmin && activeTab === 'rent' && (
              <div className="d-flex flex-column gap-3">
                <form onSubmit={handleSaveRent} className="rk-card-subtle p-3">
                  <div className="fw-semibold small mb-2">Monthly Room Rent</div>
                  <div className="row g-2 mb-3">
                    <div className="col-7">
                      <label className="form-label small rk-muted mb-1">Total Rent (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control tabular-nums"
                        value={rentInput}
                        onChange={(e) => setRentInput(e.target.value)}
                      />
                    </div>
                    <div className="col-5">
                      <label className="form-label small rk-muted mb-1">Split Count</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control tabular-nums"
                        value={splitInput}
                        onChange={(e) => setSplitInput(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <small className="rk-muted tabular-nums">
                      Per head:{' '}
                      <strong>
                        ₹{formatINR(Number(rentInput || 0) / Math.max(Number(splitInput || 1), 1))}
                      </strong>
                    </small>
                    <button type="submit" className="btn btn-sm rk-btn-brand px-3 rk-btn-touch">
                      Update Rent
                    </button>
                  </div>
                </form>

                <div className="rk-card-subtle p-3">
                  <div className="fw-semibold small d-flex align-items-center gap-2 mb-2">
                    <UsersIcon size={16} />
                    <span>Roommate Roster ({summary.activeCount} Active)</span>
                  </div>
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {(cycle.members || []).length === 0 ? (
                      <small className="rk-muted">No roommates added yet. Add below!</small>
                    ) : (
                      (cycle.members || []).map((m) => (
                        <div
                          key={m.id || m.name}
                          className="d-flex align-items-center gap-2 px-2 px-sm-3 py-1 rounded-pill"
                          style={{
                            backgroundColor: 'var(--rk-card)',
                            border: '1px solid var(--rk-border)',
                          }}
                        >
                          <div className="form-check form-switch m-0 p-0 d-flex align-items-center gap-2">
                            <input
                              className="form-check-input m-0"
                              type="checkbox"
                              checked={m.active !== false}
                              onChange={() => onToggleMemberActive(m.name)}
                              id={`exp-toggle-${m.name}`}
                            />
                            <label className="form-check-label small fw-medium mb-0" htmlFor={`exp-toggle-${m.name}`}>
                              {m.name}
                            </label>
                          </div>
                          {onCreateMemberLogin && (
                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0"
                              style={{ color: 'var(--rk-brand)' }}
                              onClick={() =>
                                setCredModal({
                                  member: m,
                                  email: `${m.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@roomkhata.app`,
                                  password: '',
                                  created: false,
                                  error: '',
                                  loading: false,
                                })
                              }
                              title={`Create login for ${m.name}`}
                            >
                              <KeyIcon size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-danger"
                            onClick={() => onRemoveMember(m.name)}
                            title={`Remove ${m.name}`}
                          >
                            <TrashIcon size={13} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleCreateMember} className="row g-2">
                    <div className="col-6 col-sm-5">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Name"
                        value={newMemberName}
                        onChange={(e) => setNewMemberName(e.target.value)}
                      />
                    </div>
                    <div className="col-6 col-sm-4">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="WhatsApp"
                        value={newMemberPhone}
                        onChange={(e) => setNewMemberPhone(e.target.value)}
                      />
                    </div>
                    <div className="col-12 col-sm-3 d-grid">
                      <button type="submit" className="btn btn-sm rk-btn-emerald">
                        <PlusIcon size={14} /> Add
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'shop' && (
              <form onSubmit={handleAddSharedShop} className="rk-card-subtle p-3">
                <div className="fw-semibold small mb-3">Add Shared Shop / Grocery Bill</div>
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label className="form-label small rk-muted mb-1">Amount (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      className="form-control tabular-nums"
                      placeholder="e.g., 374"
                      value={shopAmount}
                      onChange={(e) => setShopAmount(e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small rk-muted mb-1">Date</label>
                    <CustomDatePicker value={shopDate} onChange={setShopDate} />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small rk-muted mb-1">Note / Items</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Gas Cylinder, Milk, Bread & Sabzi"
                    value={shopNote}
                    onChange={(e) => setShopNote(e.target.value)}
                  />
                </div>

                {/* Paid By (Kisne Paisa Diya?) */}
                <div className="mb-3">
                  <label className="form-label small rk-muted mb-1">
                    Paid By (Kisne Paisa Diya?)
                  </label>
                  <CustomSelect
                    value={selectedShopPaidBy}
                    onChange={setShopPaidBy}
                    options={[
                      { value: '', label: 'Room Pool / Dukaan Khata (Common)' },
                      ...activeMembers.map((m) => ({
                        value: m.name,
                        label: `${m.name} (Apni Jeb Se Diya)`,
                      })),
                    ]}
                  />
                  {selectedShopPaidBy && (
                    <small className="d-block mt-1 rk-text-cyan tabular-nums" style={{ fontSize: '0.73rem' }}>
                      {selectedShopPaidBy} ko credit milega: split ke baad{' '}
                      {Number(shopAmount) > 0
                        ? `₹${formatINR(shopAmount)} unke bill mein se minus ho jayega.`
                        : 'unke diya hua amount unke bill mein se minus ho jayega.'}
                    </small>
                  )}
                </div>

                {/* Custom Split Between Selector */}
                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label small rk-muted mb-0">
                      Split Between ({effectiveShopMembers.length} {effectiveShopMembers.length === 1 ? 'person' : 'people'})
                    </label>
                    {activeMemberNames.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                        style={{ color: 'var(--rk-brand)', fontSize: '0.75rem' }}
                        onClick={() => setShopSplitMembers(null)}
                      >
                        Select All ({activeMemberNames.length})
                      </button>
                    )}
                  </div>
                  {activeMemberNames.length === 0 ? (
                    <small className="rk-muted d-block">
                      No roommates added yet — will split equally once roommates are added.
                    </small>
                  ) : (
                    <div className="d-flex flex-wrap gap-2">
                      {activeMemberNames.map((name) => {
                        const isSelected = effectiveShopMembers.includes(name);
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => toggleShopMember(name)}
                            className={`rk-bay-toggle ${isSelected ? 'selected' : ''}`}
                          >
                            <span>{isSelected ? '✓' : '+'}</span>
                            <span>{name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button type="submit" className="btn rk-btn-emerald w-100 rk-btn-touch">
                  + Add Shared Bill (÷ {Math.max(effectiveShopMembers.length, 1)}
                  {Number(shopAmount) > 0 && effectiveShopMembers.length > 0
                    ? ` = ₹${formatINR(Number(shopAmount) / effectiveShopMembers.length)}/head`
                    : ''}
                  )
                </button>
              </form>
            )}

            {activeTab === 'personal' && (
              <form onSubmit={handleAddPersonal} className="rk-card-subtle p-3">
                <div className="fw-semibold small mb-3">Tag Individual Udhaar / Credit</div>
                {activeMembers.length === 0 && (
                  <div
                    className="p-2 px-3 rounded-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
                    style={{ backgroundColor: 'var(--rk-amber-soft)', border: '1px solid var(--rk-amber)' }}
                  >
                    <small className="fw-semibold" style={{ color: 'var(--rk-amber)' }}>
                      No roommates in this month yet. Add a roommate first:
                    </small>
                    <button
                      type="button"
                      className="btn btn-sm rk-btn-brand"
                      onClick={() => setActiveTab('rent')}
                    >
                      + Add Roommate
                    </button>
                  </div>
                )}
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label className="form-label small rk-muted mb-1">Member</label>
                    <CustomSelect
                      value={selectedPersonalMember}
                      onChange={setPersonalMember}
                      placeholder="Select roommate"
                      options={activeMembers.map((m) => ({
                        value: m.name,
                        label: m.name,
                      }))}
                      footerAction={{
                        label: 'Add New Roommate',
                        onClick: () => setActiveTab('rent'),
                      }}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small rk-muted mb-1">Amount (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      className="form-control tabular-nums"
                      placeholder="e.g., 397"
                      value={personalAmount}
                      onChange={(e) => setPersonalAmount(e.target.value)}
                    />
                  </div>
                </div>
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label className="form-label small rk-muted mb-1">Date</label>
                    <CustomDatePicker value={personalDate} onChange={setPersonalDate} />
                  </div>
                  <div className="col-6">
                    <label className="form-label small rk-muted mb-1">Udhaar Type</label>
                    <CustomSelect
                      value={personalSource}
                      onChange={setPersonalSource}
                      options={[
                        { value: 'shop', label: 'Shop / Dukaan' },
                        { value: 'other', label: 'Other Personal' },
                      ]}
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small rk-muted mb-1">
                    {personalSource === 'shop' ? 'Shop Item / Saman Note' : 'Reason / Note'}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={
                      personalSource === 'shop'
                        ? 'e.g., Dukaan se Biscuit, Cold Drink, Soap'
                        : 'e.g., Personal Udhaar'
                    }
                    value={personalNote}
                    onChange={(e) => setPersonalNote(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn rk-btn-brand w-100 rk-btn-touch"
                  disabled={activeMembers.length === 0}
                >
                  + Add Personal Credit
                </button>
              </form>
            )}
          </div>
        </div>

        {/* RIGHT: Filterable Receipt Feed with Search & Edit */}
        <div className={`col-12 col-lg-6 ${mobileView === 'receipts' ? 'd-block' : 'd-none d-lg-block'}`}>
          <div className="rk-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h6 className="rk-heading mb-0">Receipt Feed ({filteredExpenses.length})</h6>
              <div className="btn-group btn-group-sm">
                {['all', 'shared_shop', 'personal'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`btn ${filterType === t ? 'rk-btn-brand' : 'btn-outline-secondary'}`}
                    onClick={() => setFilterType(t)}
                  >
                    {t === 'all' ? 'All' : t === 'shared_shop' ? 'Shared' : 'Personal'}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group input-group-sm mb-3">
              <span className="input-group-text">
                <SearchIcon size={14} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search receipts by note or roommate..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="rk-card-subtle p-4 text-center my-auto small rk-muted">
                No matching receipts found.
              </div>
            ) : (
              <>
                <div className="d-flex flex-column gap-2" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                  {filteredExpenses.map((exp, idx) => {
                    const hideMobileExtra = idx >= 6 && !showAllReceipts;
                    return (
                      <div
                        key={exp.id}
                        className={`rk-card-subtle ${
                          exp.type === 'shared_shop' ? 'rk-edge-gold' : 'rk-edge-crimson'
                        } p-2 px-3 ${hideMobileExtra ? 'd-none d-lg-flex' : 'd-flex'} justify-content-between align-items-center gap-2`}
                      >
                        <div className="min-w-0">
                          <div className="d-flex flex-wrap align-items-center gap-1 gap-sm-2">
                            <span
                              className={`badge ${
                                exp.type === 'shared_shop' ? 'rk-badge-pending' : 'rk-badge-deduction'
                              }`}
                              style={{ fontSize: '0.68rem' }}
                            >
                              {exp.type === 'shared_shop' ? 'Shared' : exp.member}
                            </span>
                            {exp.type === 'personal' && exp.source === 'shop' && (
                              <span className="badge rk-badge-pending" style={{ fontSize: '0.65rem' }}>
                                Shop
                              </span>
                            )}
                            {exp.type === 'shared_shop' && exp.paidBy && (
                              <span className="badge rk-badge-paid" style={{ fontSize: '0.63rem' }}>
                                Paid: {exp.paidBy}
                              </span>
                            )}
                            <span className="fw-medium small text-truncate">{exp.note}</span>
                          </div>
                          <small className="rk-muted d-block text-truncate" style={{ fontSize: '0.72rem' }}>
                            {exp.createdAt}
                            {exp.type === 'shared_shop' && Array.isArray(exp.splitMembers) && exp.splitMembers.length > 0 && (
                              <span>
                                {' '}• Split ({exp.splitMembers.length}): {exp.splitMembers.join(', ')}
                              </span>
                            )}
                            {exp.addedBy && <span> • By {exp.addedBy}</span>}
                          </small>
                        </div>
                        <div className="d-flex align-items-center gap-1 gap-sm-2 flex-shrink-0">
                          <span className="fw-bold tabular-nums small">₹{formatINR(exp.amount)}</span>
                          {(isAdmin || (currentUid && exp.addedByUid === currentUid)) && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary py-0 px-1"
                                style={{ minHeight: 28 }}
                                onClick={() => setEditingExp({ ...exp })}
                                title="Edit receipt"
                              >
                                <EditIcon size={13} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger py-0 px-1"
                                style={{ minHeight: 28 }}
                                onClick={() => {
                                  if (window.confirm(`Delete "${exp.note}" (₹${formatINR(exp.amount)})?`)) {
                                    onDeleteExpense(exp.id);
                                  }
                                }}
                                title="Delete receipt"
                              >
                                <TrashIcon size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredExpenses.length > 6 && (
                  <button
                    type="button"
                    className="rk-show-more-btn d-lg-none mt-2"
                    onClick={() => setShowAllReceipts((p) => !p)}
                  >
                    <span>
                      {showAllReceipts
                        ? 'Show Recent 6 Receipts Only'
                        : `Show All Receipts (${filteredExpenses.length - 6} more)`}
                    </span>
                    {showAllReceipts ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Edit Receipt Modal */}
      {editingExp && (
        <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(9, 13, 22, 0.72)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={handleSaveEdit}>
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">Edit Receipt</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setEditingExp(null)}
                  />
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Amount (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      className="form-control tabular-nums"
                      value={editingExp.amount}
                      onChange={(e) => setEditingExp({ ...editingExp, amount: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Note / Description</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editingExp.note}
                      onChange={(e) => setEditingExp({ ...editingExp, note: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Date</label>
                    <CustomDatePicker
                      value={editingExp.createdAt || ''}
                      onChange={(val) => setEditingExp({ ...editingExp, createdAt: val })}
                    />
                  </div>
                  {editingExp.type === 'shared_shop' && (
                    <div>
                      <label className="form-label small fw-semibold">Paid By (Kisne Paisa Diya?)</label>
                      <CustomSelect
                        value={editingExp.paidBy || ''}
                        onChange={(val) => setEditingExp({ ...editingExp, paidBy: val })}
                        options={[
                          { value: '', label: 'Room Pool / Dukaan Khata (Common)' },
                          ...activeMembers.map((m) => ({
                            value: m.name,
                            label: `${m.name} (Apni Jeb Se Diya)`,
                          })),
                        ]}
                      />
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setEditingExp(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn rk-btn-emerald btn-sm">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Create Roommate Login Modal (Admin Only) */}
      {credModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(9, 13, 22, 0.75)', backdropFilter: 'blur(6px)', zIndex: 1085 }}
        >
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '420px' }}>
            <div className="modal-content overflow-hidden border-0 shadow-lg">
              <div
                className="p-3 px-4 text-white d-flex justify-content-between align-items-center"
                style={{
                  background: 'linear-gradient(135deg, #1B222C 0%, #B3141C 100%)',
                  borderBottom: '2px solid var(--rk-gold)',
                }}
              >
                <div className="d-flex align-items-center gap-2">
                  <KeyIcon size={18} />
                  <h5 className="mb-0 fw-bold">Login for {credModal.member.name}</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setCredModal(null)}
                />
              </div>

              <div className="modal-body p-4">
                {!roomId ? (
                  <div className="alert alert-warning py-2 small mb-0">
                    Please upgrade your Admin account to Email first (click <strong>Login / Upgrade</strong> in the top bar) before creating roommate logins.
                  </div>
                ) : credModal.created ? (
                  <div className="text-center">
                    <div
                      className="p-3 rounded-3 mb-3 text-start small"
                      style={{ backgroundColor: 'var(--rk-mint-soft)', border: '1px solid var(--rk-mint)' }}
                    >
                      <div className="fw-bold mb-1" style={{ color: 'var(--rk-mint)' }}>
                        Account Created for {credModal.member.name}!
                      </div>
                      <div><strong>Email:</strong> {credModal.email}</div>
                      <div><strong>Password:</strong> {credModal.password}</div>
                    </div>
                    <button
                      type="button"
                      className="btn rk-btn-emerald w-100 d-inline-flex align-items-center justify-content-center gap-2"
                      onClick={() => {
                        const msg = encodeURIComponent(
                          `Hi ${credModal.member.name}, RoomKhata par aapka login ban gaya hai!\n\nApp Link: ${window.location.origin}\nEmail: ${credModal.email}\nPassword: ${credModal.password}\n\nIsse login karke aap apna hisab, shared rashan, personal udhaar, aur room chat use kar sakte ho.`
                        );
                        const phone = (credModal.member.whatsapp || '').replace(/\D/g, '');
                        window.open(
                          phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`,
                          '_blank',
                          'noopener,noreferrer'
                        );
                      }}
                    >
                      <ShareIcon size={16} /> Share Login on WhatsApp
                    </button>
                  </div>
                ) : (
                  <form
                    className="d-flex flex-column gap-3"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setCredModal({ ...credModal, loading: true, error: '' });
                      try {
                        await onCreateMemberLogin({
                          memberName: credModal.member.name,
                          email: credModal.email,
                          password: credModal.password,
                        });
                        setCredModal((prev) => ({ ...prev, loading: false, created: true }));
                      } catch (err) {
                        setCredModal((prev) => ({
                          ...prev,
                          loading: false,
                          error: err?.message || 'Failed to create login',
                        }));
                      }
                    }}
                  >
                    {credModal.error && (
                      <div className="alert alert-danger py-2 small mb-0">{credModal.error}</div>
                    )}
                    <div>
                      <label className="form-label small fw-semibold rk-muted mb-1">
                        Roommate Email
                      </label>
                      <input
                        type="email"
                        required
                        className="form-control"
                        value={credModal.email}
                        onChange={(e) => setCredModal({ ...credModal, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label small fw-semibold rk-muted mb-1">
                        Password (min 6 chars)
                      </label>
                      <div className="input-group">
                        <input
                          type={credModal.showPw ? 'text' : 'password'}
                          required
                          minLength={6}
                          className="form-control"
                          placeholder="Set a password to share"
                          value={credModal.password}
                          onChange={(e) => setCredModal({ ...credModal, password: e.target.value })}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary d-flex align-items-center"
                          onClick={() => setCredModal({ ...credModal, showPw: !credModal.showPw })}
                          aria-label={credModal.showPw ? 'Hide password' : 'Show password'}
                        >
                          {credModal.showPw ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={credModal.loading}
                      className="btn rk-btn-brand w-100 rk-btn-touch"
                    >
                      {credModal.loading ? 'Creating...' : 'Create Roommate Login'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
