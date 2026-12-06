import { useMemo, useState } from 'react';
import CustomDatePicker from '../components/CustomDatePicker.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CopyIcon,
  EditIcon,
  InstallIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  WalletIcon,
} from '../components/Icons.jsx';
import { formatINR, round2 } from '../utils/calculateSplit.js';

export const MY_EXPENSE_CATEGORIES = [
  { id: 'food', label: 'Food & Chai', color: 'var(--rk-gold-text)', edge: 'rk-edge-gold', badgeBg: 'var(--rk-gold-soft)' },
  { id: 'travel', label: 'Travel & Fuel', color: 'var(--rk-cyan)', edge: 'rk-edge-cyan', badgeBg: 'var(--rk-cyan-soft)' },
  { id: 'shopping', label: 'Shopping', color: 'var(--rk-crimson)', edge: 'rk-edge-crimson', badgeBg: 'var(--rk-crimson-soft)' },
  { id: 'bills', label: 'Bills & Recharge', color: 'var(--rk-cyan)', edge: 'rk-edge-cyan', badgeBg: 'var(--rk-cyan-soft)' },
  { id: 'health', label: 'Health & Meds', color: 'var(--rk-alarm)', edge: 'rk-edge-crimson', badgeBg: 'var(--rk-alarm-soft)' },
  { id: 'fun', label: 'Outing & Fun', color: 'var(--rk-gold-text)', edge: 'rk-edge-gold', badgeBg: 'var(--rk-gold-soft)' },
  { id: 'family', label: 'Family & Home', color: 'var(--rk-cyan)', edge: 'rk-edge-cyan', badgeBg: 'var(--rk-cyan-soft)' },
  { id: 'other', label: 'Other Spend', color: 'var(--rk-text-muted)', edge: 'rk-edge-gold', badgeBg: 'var(--rk-surface-elevated)' },
];

export const MY_INCOME_CATEGORIES = [
  { id: 'pocket', label: 'Home / Pocket Money', color: 'var(--rk-cyan)', edge: 'rk-edge-cyan', badgeBg: 'var(--rk-cyan-soft)' },
  { id: 'salary', label: 'Salary / Stipend', color: 'var(--rk-cyan)', edge: 'rk-edge-cyan', badgeBg: 'var(--rk-cyan-soft)' },
  { id: 'freelance', label: 'Side Work / Bonus', color: 'var(--rk-gold-text)', edge: 'rk-edge-gold', badgeBg: 'var(--rk-gold-soft)' },
  { id: 'friend_return', label: 'Udhaar Wapas Mila', color: 'var(--rk-cyan)', edge: 'rk-edge-cyan', badgeBg: 'var(--rk-cyan-soft)' },
  { id: 'cashback', label: 'Refund / Cashback', color: 'var(--rk-gold-text)', edge: 'rk-edge-gold', badgeBg: 'var(--rk-gold-soft)' },
  { id: 'other_in', label: 'Other Income', color: 'var(--rk-text-muted)', edge: 'rk-edge-cyan', badgeBg: 'var(--rk-surface-elevated)' },
];

const PAYMENT_MODES = ['UPI', 'Cash', 'Card'];

const EXPENSE_PRESETS = [
  { label: 'Chai ₹20', title: 'Chai / Snacks', amount: 20, category: 'food', paymentMode: 'UPI' },
  { label: 'Auto ₹50', title: 'Auto / Metro', amount: 50, category: 'travel', paymentMode: 'UPI' },
  { label: 'Meal ₹120', title: 'Lunch / Dinner', amount: 120, category: 'food', paymentMode: 'UPI' },
  { label: 'Grocery ₹250', title: 'Kirana / Grocery', amount: 250, category: 'shopping', paymentMode: 'UPI' },
  { label: 'Petrol ₹500', title: 'Petrol / Fuel', amount: 500, category: 'travel', paymentMode: 'UPI' },
];

const INCOME_PRESETS = [
  { label: 'Ghar Se ₹2,000', title: 'Home / Pocket Money', amount: 2000, category: 'pocket', paymentMode: 'UPI' },
  { label: 'Udhaar Wapas ₹500', title: 'Friend Returned Money', amount: 500, category: 'friend_return', paymentMode: 'UPI' },
  { label: 'Cashback ₹100', title: 'UPI Cashback / Refund', amount: 100, category: 'cashback', paymentMode: 'UPI' },
  { label: 'Salary ₹10,000', title: 'Monthly Salary / Stipend', amount: 10000, category: 'salary', paymentMode: 'Card' },
];

function formatMonthLabel(monthKey) {
  if (monthKey === 'all') return 'All Time';
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function getPreviousMonthKey(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return '';
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getCategoryMeta(entryType, categoryId) {
  const list = entryType === 'income' ? MY_INCOME_CATEGORIES : MY_EXPENSE_CATEGORIES;
  return list.find((c) => c.id === categoryId) || list[list.length - 1];
}

export default function MyExpensesPage({
  expenses = [],
  budget = 0,
  userName = 'Me',
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onSaveBudget,
}) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonthKey = todayIso.slice(0, 7);

  const safeBudget = Number.isFinite(Number(budget)) ? Math.max(0, Number(budget)) : 0;

  const safeEntries = useMemo(() => {
    if (!Array.isArray(expenses)) return [];
    return expenses
      .filter((e) => e && typeof e === 'object')
      .map((e, idx) => {
        const rawDate =
          typeof e.date === 'string'
            ? e.date
            : e.date && typeof e.date?.toDate === 'function'
            ? e.date.toDate().toISOString().slice(0, 10)
            : todayIso;
        const entryType = e.entryType === 'income' ? 'income' : 'expense';
        return {
          ...e,
          id: String(e.id || `myexp-row-${idx}`),
          entryType,
          title: String(e.title || (entryType === 'income' ? 'Money Received' : 'Untitled Expense')),
          amount: Number.isFinite(Number(e.amount)) ? Number(e.amount) : 0,
          category:
            typeof e.category === 'string'
              ? e.category
              : entryType === 'income'
              ? 'other_in'
              : 'other',
          paymentMode: typeof e.paymentMode === 'string' ? e.paymentMode : 'UPI',
          date: rawDate,
          note: typeof e.note === 'string' ? e.note : '',
          createdAt: typeof e.createdAt === 'string' ? e.createdAt : '',
        };
      });
  }, [expenses, todayIso]);

  const [selectedPeriod, setSelectedPeriod] = useState(currentMonthKey);
  const [breakdownTab, setBreakdownTab] = useState('expense'); // 'expense' | 'income'
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'expense' | 'income'
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date_desc'); // 'date_desc' | 'amount_desc'
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Mobile progressive disclosure state (< 992px)
  const [showMoreStats, setShowMoreStats] = useState(false);
  const [showFormExtras, setShowFormExtras] = useState(false);
  const [mobileRightTab, setMobileRightTab] = useState('history'); // 'history' | 'breakdown'
  const [showAllHistory, setShowAllHistory] = useState(false);

  // Add Form State
  const [entryType, setEntryType] = useState('expense'); // 'expense' | 'income'
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState('');

  // Budget inline editor
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(safeBudget || ''));

  // Edit entry modal
  const [editingItem, setEditingItem] = useState(null);

  const switchEntryType = (nextType) => {
    setEntryType(nextType);
    setCategory(nextType === 'income' ? 'pocket' : 'food');
  };

  const monthOptions = useMemo(() => {
    const keys = new Set([currentMonthKey]);
    safeEntries.forEach((e) => {
      if (e.date.length >= 7) {
        keys.add(e.date.slice(0, 7));
      }
    });
    const sorted = Array.from(keys).sort((a, b) => b.localeCompare(a));
    return [
      ...sorted.map((k) => ({ value: k, label: formatMonthLabel(k) })),
      { value: 'all', label: 'All Time History' },
    ];
  }, [safeEntries, currentMonthKey]);

  const periodEntries = useMemo(() => {
    if (selectedPeriod === 'all') return safeEntries;
    return safeEntries.filter((e) => e.date.startsWith(selectedPeriod));
  }, [safeEntries, selectedPeriod]);

  const periodExpensesOnly = useMemo(
    () => periodEntries.filter((e) => e.entryType === 'expense'),
    [periodEntries]
  );

  const periodIncomeOnly = useMemo(
    () => periodEntries.filter((e) => e.entryType === 'income'),
    [periodEntries]
  );

  const totalSpent = useMemo(
    () => round2(periodExpensesOnly.reduce((acc, e) => acc + e.amount, 0)),
    [periodExpensesOnly]
  );

  const totalIncome = useMemo(
    () => round2(periodIncomeOnly.reduce((acc, e) => acc + e.amount, 0)),
    [periodIncomeOnly]
  );

  const netBalance = round2(totalIncome - totalSpent);
  const savingsPct = totalIncome > 0 ? Math.round(((totalIncome - totalSpent) / totalIncome) * 100) : null;

  const todaySpent = useMemo(
    () =>
      round2(
        safeEntries
          .filter((e) => e.entryType === 'expense' && e.date === todayIso)
          .reduce((acc, e) => acc + e.amount, 0)
      ),
    [safeEntries, todayIso]
  );

  const todayIncome = useMemo(
    () =>
      round2(
        safeEntries
          .filter((e) => e.entryType === 'income' && e.date === todayIso)
          .reduce((acc, e) => acc + e.amount, 0)
      ),
    [safeEntries, todayIso]
  );

  const prevMonthSpent = useMemo(() => {
    if (selectedPeriod === 'all') return 0;
    const prevKey = getPreviousMonthKey(selectedPeriod);
    return round2(
      safeEntries
        .filter((e) => e.entryType === 'expense' && e.date.startsWith(prevKey))
        .reduce((acc, e) => acc + e.amount, 0)
    );
  }, [safeEntries, selectedPeriod]);

  const momDiffPct =
    selectedPeriod !== 'all' && prevMonthSpent > 0
      ? Math.round(((totalSpent - prevMonthSpent) / prevMonthSpent) * 100)
      : null;

  const buildBreakdown = (targetType) => {
    const categories = targetType === 'income' ? MY_INCOME_CATEGORIES : MY_EXPENSE_CATEGORIES;
    const list = targetType === 'income' ? periodIncomeOnly : periodExpensesOnly;
    const sumTotal = targetType === 'income' ? totalIncome : totalSpent;
    const map = {};
    categories.forEach((c) => {
      map[c.id] = { ...c, total: 0, count: 0 };
    });
    list.forEach((e) => {
      const catId = map[e.category] ? e.category : categories[categories.length - 1].id;
      map[catId].total = round2(map[catId].total + e.amount);
      map[catId].count += 1;
    });
    return Object.values(map)
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total)
      .map((c) => ({
        ...c,
        pct: sumTotal > 0 ? Math.round((c.total / sumTotal) * 100) : 0,
      }));
  };

  const expenseBreakdown = useMemo(
    () => buildBreakdown('expense'),
    [periodExpensesOnly, totalSpent]
  );

  const incomeBreakdown = useMemo(
    () => buildBreakdown('income'),
    [periodIncomeOnly, totalIncome]
  );

  const activeBreakdown = breakdownTab === 'income' ? incomeBreakdown : expenseBreakdown;

  const activePaymentSplit = useMemo(() => {
    const list = breakdownTab === 'income' ? periodIncomeOnly : periodExpensesOnly;
    const split = { UPI: 0, Cash: 0, Card: 0 };
    list.forEach((e) => {
      const mode = PAYMENT_MODES.includes(e.paymentMode) ? e.paymentMode : 'UPI';
      split[mode] = round2(split[mode] + e.amount);
    });
    return split;
  }, [breakdownTab, periodIncomeOnly, periodExpensesOnly]);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodEntries
      .filter((e) => typeFilter === 'all' || e.entryType === typeFilter)
      .filter((e) => selectedCategoryFilter === 'all' || e.category === selectedCategoryFilter)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.note.toLowerCase().includes(q) ||
          e.paymentMode.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === 'amount_desc') {
          return b.amount - a.amount;
        }
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [periodEntries, typeFilter, selectedCategoryFilter, searchQuery, sortBy]);

  const handleSubmitAdd = (e) => {
    e.preventDefault();
    const numericAmount = round2(amount);
    if (!title.trim() || numericAmount <= 0) return;

    onAddExpense({
      entryType,
      title: title.trim(),
      amount: numericAmount,
      category,
      paymentMode,
      date: date || todayIso,
      note: note.trim(),
    });

    setTitle('');
    setAmount('');
    setNote('');
  };

  const handleStepMonth = (delta) => {
    const base = selectedPeriod === 'all' ? currentMonthKey : selectedPeriod;
    const [y, m] = base.split('-').map(Number);
    const nextDate = new Date(y, m - 1 + delta, 1);
    const nextKey = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
    setSelectedPeriod(nextKey);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingItem) return;
    const numericAmount = round2(editingItem.amount);
    if (!editingItem.title.trim() || numericAmount <= 0) return;
    onEditExpense({
      ...editingItem,
      entryType: editingItem.entryType === 'income' ? 'income' : 'expense',
      title: editingItem.title.trim(),
      amount: numericAmount,
      note: (editingItem.note || '').trim(),
    });
    setEditingItem(null);
  };

  const handleExportCsv = () => {
    if (visibleEntries.length === 0) return;
    const header = ['Date', 'Type', 'Title', 'Category', 'Payment Mode', 'Amount (INR)', 'Note'];
    const esc = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = visibleEntries.map((e) => {
      const cat = getCategoryMeta(e.entryType, e.category);
      return [
        e.date,
        e.entryType === 'income' ? 'Aaya (+)' : 'Kharch (-)',
        e.title,
        cat.label,
        e.paymentMode,
        round2(e.amount).toFixed(2),
        e.note || '',
      ]
        .map(esc)
        .join(',');
    });
    const csvContent = `\uFEFF${header.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MyWallet_${selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    const lines = [
      `*${userName} — Personal Hisaab (${formatMonthLabel(selectedPeriod)})*`,
      `Aaya (+ Income): ₹${formatINR(totalIncome)} (${periodIncomeOnly.length} entries)`,
      `Kharch (- Spent): ₹${formatINR(totalSpent)} (${periodExpensesOnly.length} entries)`,
      `Net Balance: ${netBalance >= 0 ? `+₹${formatINR(netBalance)} Bacha` : `-₹${formatINR(Math.abs(netBalance))} Extra Kharch`}`,
      safeBudget > 0 && selectedPeriod !== 'all'
        ? `Monthly Budget: ₹${formatINR(safeBudget)} | ${
            safeBudget - totalSpent >= 0
              ? `Remaining: ₹${formatINR(safeBudget - totalSpent)}`
              : `Overspent by ₹${formatINR(totalSpent - safeBudget)}`
          }`
        : null,
      incomeBreakdown.length > 0 ? '' : null,
      incomeBreakdown.length > 0 ? 'Aaya Sources:' : null,
      ...incomeBreakdown.map((c) => `+ ${c.label}: ₹${formatINR(c.total)} (${c.pct}%)`),
      expenseBreakdown.length > 0 ? '' : null,
      expenseBreakdown.length > 0 ? 'Kharch Breakdown:' : null,
      ...expenseBreakdown.map((c) => `- ${c.label}: ₹${formatINR(c.total)} (${c.pct}%)`),
    ].filter((l) => l !== null);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const budgetPct =
    safeBudget > 0 && selectedPeriod !== 'all'
      ? Math.min(100, Math.round((totalSpent / safeBudget) * 100))
      : 0;
  const budgetLeft = safeBudget > 0 ? round2(safeBudget - totalSpent) : 0;

  const activeCategoryOptions =
    entryType === 'income' ? MY_INCOME_CATEGORIES : MY_EXPENSE_CATEGORIES;
  const activePresets = entryType === 'income' ? INCOME_PRESETS : EXPENSE_PRESETS;

  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      {/* Header + Period Controls */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 gap-md-3">
        <div className="min-w-0">
          <h4 className="mb-0 rk-heading d-flex align-items-center gap-2">
            <WalletIcon size={20} className="rk-text-cyan flex-shrink-0" />
            <span className="text-truncate">My Personal Hisaab</span>
          </h4>
          <small className="rk-muted d-none d-sm-block">
            Kitna paisa aaya aur kaha kaha kitna kharch kiya — aapka private wallet tracker
          </small>
        </div>

        <div className="d-flex align-items-center gap-1 gap-sm-2 w-100 w-md-auto justify-content-between justify-content-md-end">
          <div className="d-flex align-items-center gap-1 flex-grow-1 flex-md-grow-0 min-w-0">
            <button
              type="button"
              className="rk-topbar-btn justify-content-center px-2 flex-shrink-0"
              onClick={() => handleStepMonth(-1)}
              title="Previous Month"
              aria-label="Previous Month"
            >
              <ChevronLeftIcon size={16} />
            </button>
            <div className="flex-grow-1 flex-md-grow-0 min-w-0" style={{ minWidth: '132px', maxWidth: '220px' }}>
              <CustomSelect
                compact
                value={selectedPeriod}
                onChange={(val) => {
                  setSelectedPeriod(val);
                  setSelectedCategoryFilter('all');
                }}
                options={monthOptions}
              />
            </div>
            <button
              type="button"
              className="rk-topbar-btn justify-content-center px-2 flex-shrink-0"
              onClick={() => handleStepMonth(1)}
              title="Next Month"
              aria-label="Next Month"
            >
              <ChevronRightIcon size={16} />
            </button>
          </div>

          <div className="d-flex align-items-center gap-1 flex-shrink-0">
            <button
              type="button"
              className="btn btn-sm rk-btn-hud-outline d-inline-flex align-items-center gap-1 px-2"
              onClick={handleCopySummary}
              disabled={periodEntries.length === 0}
              title="Copy WhatsApp Summary"
            >
              {copiedSummary ? <CheckIcon size={14} className="rk-text-cyan" /> : <CopyIcon size={14} />}
              <span className="d-none d-sm-inline">{copiedSummary ? 'Copied' : 'Copy Hisaab'}</span>
            </button>

            <button
              type="button"
              className="btn btn-sm rk-btn-cyan d-inline-flex align-items-center gap-1 px-2"
              onClick={handleExportCsv}
              disabled={visibleEntries.length === 0}
              title="Export CSV"
            >
              <InstallIcon size={14} />
              <span className="d-none d-sm-inline">CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* DESKTOP & EXPANDED KPI CARDS (on mobile < 992px: first 2 cards upfront, 2 secondary cards behind Show More) */}
      <div className="d-flex flex-column gap-2">
        <div className="row g-2 g-lg-3">
          {/* Card 1: Total Aaya (Always Visible) */}
          <div className="col-6 col-xl-3">
            <div className="rk-card rk-edge-cyan p-2 p-md-3 h-100">
              <div className="d-flex justify-content-between align-items-center gap-1 mb-1">
                <span className="small rk-muted fw-semibold text-truncate" style={{ fontSize: '0.73rem' }}>
                  Total Aaya (+)
                </span>
                {todayIncome > 0 && (
                  <span className="rk-badge-paid d-none d-sm-inline-block" style={{ fontSize: '0.62rem', padding: '0.12rem 0.45rem' }}>
                    Today +₹{formatINR(todayIncome)}
                  </span>
                )}
              </div>
              <div className="fs-4 fs-md-3 fw-bold tabular-nums rk-text-cyan text-truncate">
                +₹{formatINR(totalIncome)}
              </div>
              <small className="rk-muted tabular-nums d-block text-truncate" style={{ fontSize: '0.7rem' }}>
                {periodIncomeOnly.length} in • Net: {netBalance >= 0 ? `₹${formatINR(netBalance)}` : `-₹${formatINR(Math.abs(netBalance))}`}
              </small>
            </div>
          </div>

          {/* Card 2: Total Kharch (Always Visible) */}
          <div className="col-6 col-xl-3">
            <div className="rk-card rk-edge-crimson p-2 p-md-3 h-100">
              <div className="d-flex justify-content-between align-items-center gap-1 mb-1">
                <span className="small rk-muted fw-semibold text-truncate" style={{ fontSize: '0.73rem' }}>
                  Total Kharch (-)
                </span>
                {momDiffPct !== null && (
                  <span
                    className={`${momDiffPct > 0 ? 'rk-badge-pending' : 'rk-badge-paid'} d-none d-sm-inline-block`}
                    style={{ fontSize: '0.62rem', padding: '0.12rem 0.45rem' }}
                  >
                    {momDiffPct > 0 ? `+${momDiffPct}%` : `${momDiffPct}%`}
                  </span>
                )}
              </div>
              <div className="fs-4 fs-md-3 fw-bold tabular-nums rk-text-crimson text-truncate">
                ₹{formatINR(totalSpent)}
              </div>
              <small className="rk-muted tabular-nums d-block text-truncate" style={{ fontSize: '0.7rem' }}>
                Today: ₹{formatINR(todaySpent)} • {periodExpensesOnly.length} spends
              </small>
            </div>
          </div>

          {/* Card 3: Net Balance (Collapsed on <992px unless Show More Stats is open) */}
          <div className={`col-6 col-xl-3 ${showMoreStats ? 'd-block' : 'd-none d-lg-block'}`}>
            <div className={`rk-card ${netBalance >= 0 ? 'rk-edge-gold' : 'rk-edge-crimson'} p-2 p-md-3 h-100`}>
              <div className="d-flex justify-content-between align-items-center gap-1 mb-1">
                <span className="small rk-muted fw-semibold text-truncate" style={{ fontSize: '0.73rem' }}>
                  Net Balance
                </span>
                {savingsPct !== null && (
                  <span
                    className={`${netBalance >= 0 ? 'rk-badge-paid' : 'rk-badge-pending'} d-none d-sm-inline-block`}
                    style={{ fontSize: '0.62rem', padding: '0.12rem 0.45rem' }}
                  >
                    {savingsPct}% saved
                  </span>
                )}
              </div>
              <div
                className="fs-4 fs-md-3 fw-bold tabular-nums text-truncate"
                style={{ color: netBalance >= 0 ? 'var(--rk-gold-text)' : 'var(--rk-alarm)' }}
              >
                {netBalance >= 0 ? `₹${formatINR(netBalance)}` : `-₹${formatINR(Math.abs(netBalance))}`}
              </div>
              <small className="rk-muted d-block text-truncate" style={{ fontSize: '0.7rem' }}>
                {netBalance >= 0 ? 'Balance left' : 'Over Aaya limit'}
              </small>
            </div>
          </div>

          {/* Card 4: Monthly Kharch Limit (Collapsed on <992px unless Show More Stats is open) */}
          <div className={`col-6 col-xl-3 ${showMoreStats ? 'd-block' : 'd-none d-lg-block'}`}>
            <div className="rk-card rk-edge-gold p-2 p-md-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="small rk-muted fw-semibold text-truncate" style={{ fontSize: '0.73rem' }}>
                  Kharch Limit
                </span>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold rk-text-gold flex-shrink-0"
                  style={{ fontSize: '0.72rem', minHeight: 'auto' }}
                  onClick={() => {
                    setBudgetInput(String(safeBudget || ''));
                    setEditingBudget((p) => !p);
                  }}
                >
                  {editingBudget ? 'Cancel' : safeBudget > 0 ? 'Edit' : 'Set'}
                </button>
              </div>

              {editingBudget ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onSaveBudget(Math.max(0, round2(budgetInput)));
                    setEditingBudget(false);
                  }}
                  className="d-flex gap-1 mt-1"
                >
                  <input
                    type="number"
                    min="0"
                    step="100"
                    className="form-control form-control-sm tabular-nums"
                    placeholder="10000"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                  />
                  <button type="submit" className="btn btn-sm rk-btn-crimson px-2">
                    Save
                  </button>
                </form>
              ) : safeBudget > 0 ? (
                <>
                  <div className="fs-5 fs-md-4 fw-bold tabular-nums text-truncate" style={{ color: budgetLeft >= 0 ? 'var(--rk-gold-text)' : 'var(--rk-alarm)' }}>
                    {budgetLeft >= 0 ? `₹${formatINR(budgetLeft)} left` : `-₹${formatINR(Math.abs(budgetLeft))} over`}
                  </div>
                  <div className="rk-energy-bar mt-1 mb-1">
                    <div className="rk-energy-fill" style={{ width: `${budgetPct}%` }} />
                  </div>
                  <small className="rk-muted tabular-nums d-block text-truncate" style={{ fontSize: '0.68rem' }}>
                    Cap: ₹{formatINR(safeBudget)} ({budgetPct}%)
                  </small>
                </>
              ) : (
                <>
                  <div className="fs-5 fw-bold rk-text-gold">Not Set</div>
                  <small className="rk-muted d-block text-truncate" style={{ fontSize: '0.7rem' }}>
                    Tap Set for monthly cap
                  </small>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="rk-show-more-btn d-lg-none"
          onClick={() => setShowMoreStats((p) => !p)}
          aria-expanded={showMoreStats}
        >
          <span>{showMoreStats ? 'Hide Net & Monthly Limit' : 'Show Net Balance & Budget Limit'}</span>
          {showMoreStats ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="row g-3 g-lg-4">
        {/* Left: Add Aaya (+ Income) or Kharch (- Expense) */}
        <div className="col-12 col-lg-5">
          <div className="rk-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5 className="rk-heading mb-0">Add Entry</h5>
              <span className={entryType === 'income' ? 'rk-badge-paid' : 'rk-badge-pending'}>
                {entryType === 'income' ? '+ AAYA (IN)' : '- KHARCH (OUT)'}
              </span>
            </div>

            {/* Entry Type Switch: Kharch vs Aaya */}
            <div className="rk-segmented-pills mb-3">
              <button
                type="button"
                className={`rk-pill-tab ${entryType === 'expense' ? 'active' : ''}`}
                onClick={() => switchEntryType('expense')}
              >
                Kharch Kiya (-)
              </button>
              <button
                type="button"
                className={`rk-pill-tab ${entryType === 'income' ? 'active' : ''}`}
                style={
                  entryType === 'income'
                    ? { backgroundColor: '#0A7EA4', borderColor: '#5CE1FF', boxShadow: 'inset 0 -2px 0 #5CE1FF' }
                    : undefined
                }
                onClick={() => switchEntryType('income')}
              >
                Paisa Aaya (+)
              </button>
            </div>

            {/* Quick 1-tap Presets: collapsed on mobile unless expanded */}
            <div className={`mb-3 ${showFormExtras ? 'd-block' : 'd-none d-lg-block'}`}>
              <div className="small rk-muted fw-semibold mb-1" style={{ fontSize: '0.74rem' }}>
                Quick Fill Presets:
              </div>
              <div className="d-flex flex-wrap gap-1">
                {activePresets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="rk-bay-toggle py-1 px-2"
                    style={{ fontSize: '0.75rem', minHeight: 32 }}
                    onClick={() => {
                      setTitle(p.title);
                      setAmount(String(p.amount));
                      setCategory(p.category);
                      setPaymentMode(p.paymentMode);
                    }}
                  >
                    + {p.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmitAdd} className="d-flex flex-column gap-2 gap-lg-3">
              <div>
                <label className="form-label small fw-semibold rk-muted mb-1">
                  {entryType === 'income'
                    ? 'Kaha se / Kisne paisa diya? *'
                    : 'Kaha / Kis chiz par kharch kiya? *'}
                </label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder={
                    entryType === 'income'
                      ? 'e.g., Ghar se papa ne bheja, Salary...'
                      : 'e.g., Chai & Samosa, Metro, Petrol...'
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold rk-muted mb-1">Amount (₹) *</label>
                  <div className="input-group">
                    <span className="input-group-text">₹</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      className="form-control tabular-nums fw-bold"
                      placeholder={entryType === 'income' ? '2000' : '150'}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold rk-muted mb-1">Date</label>
                  <CustomDatePicker value={date} onChange={setDate} />
                </div>
              </div>

              <div>
                <label className="form-label small fw-semibold rk-muted mb-1">
                  {entryType === 'income' ? 'Income Source Category' : 'Kharch Category'}
                </label>
                <CustomSelect
                  value={category}
                  onChange={setCategory}
                  options={activeCategoryOptions.map((c) => ({
                    value: c.id,
                    label: c.label,
                  }))}
                />
              </div>

              {/* Payment Mode + Note: always visible on Desktop >= 992px, expandable on Mobile */}
              <div className={showFormExtras ? 'd-flex flex-column gap-2' : 'd-none d-lg-flex flex-lg-column gap-3'}>
                <div>
                  <label className="form-label small fw-semibold rk-muted mb-1">
                    {entryType === 'income' ? 'Kis mode mein aaya?' : 'Payment Mode'}
                  </label>
                  <div className="rk-segmented-pills">
                    {PAYMENT_MODES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`rk-pill-tab ${paymentMode === m ? 'active' : ''}`}
                        onClick={() => setPaymentMode(m)}
                        style={{ minHeight: 36, minWidth: 70 }}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-semibold rk-muted mb-1">Note (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={
                      entryType === 'income'
                        ? 'Extra detail (e.g., Monthly kharche ke liye)'
                        : 'Extra detail (e.g., Dosto ke sath, Sector 62)'
                    }
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="button"
                className="rk-show-more-btn d-lg-none"
                onClick={() => setShowFormExtras((p) => !p)}
                aria-expanded={showFormExtras}
              >
                <span>
                  {showFormExtras
                    ? 'Hide Presets, Mode & Note'
                    : `+ Presets, Payment (${paymentMode}) & Note`}
                </span>
                {showFormExtras ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
              </button>

              <button
                type="submit"
                className={`btn w-100 rk-btn-touch mt-1 ${
                  entryType === 'income' ? 'rk-btn-cyan' : 'rk-btn-brand'
                }`}
              >
                <PlusIcon size={18} />
                <span>{entryType === 'income' ? 'Save Paisa Aaya (+)' : 'Save Kharcha (-)'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right: Category Breakdown + Personal Ledger Feed */}
        <div className="col-12 col-lg-7 d-flex flex-column gap-3 gap-lg-4">
          {/* Mobile Sub-Switcher: History vs Category Breakdown (< 992px) */}
          <div className="rk-segmented-pills d-lg-none">
            <button
              type="button"
              className={`rk-pill-tab ${mobileRightTab === 'history' ? 'active' : ''}`}
              onClick={() => setMobileRightTab('history')}
            >
              History ({visibleEntries.length})
            </button>
            <button
              type="button"
              className={`rk-pill-tab ${mobileRightTab === 'breakdown' ? 'active' : ''}`}
              onClick={() => setMobileRightTab('breakdown')}
            >
              Breakdown ({activeBreakdown.length})
            </button>
          </div>

          {/* Kaha Se Aaya & Kaha Kharch Hua Breakdown */}
          <div className={`rk-card p-3 p-md-4 ${mobileRightTab === 'breakdown' ? 'd-block' : 'd-none d-lg-block'}`}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h6 className="rk-heading mb-0">
                  {breakdownTab === 'income'
                    ? 'Kaha Se Kitna Aaya'
                    : 'Kaha Kaha Kitna Kharcha Hua'}
                </h6>
                <small className="rk-muted d-none d-sm-block">Click any category to filter history below</small>
              </div>

              <div className="d-flex align-items-center gap-2">
                {selectedCategoryFilter !== 'all' && (
                  <button
                    type="button"
                    className="btn btn-sm rk-btn-hud-outline py-1 px-2"
                    style={{ minHeight: 30, fontSize: '0.73rem' }}
                    onClick={() => setSelectedCategoryFilter('all')}
                  >
                    Clear ×
                  </button>
                )}
                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className={`btn ${breakdownTab === 'expense' ? 'rk-btn-brand' : 'rk-btn-hud-outline'}`}
                    onClick={() => {
                      setBreakdownTab('expense');
                      setSelectedCategoryFilter('all');
                    }}
                    style={{ minHeight: 32 }}
                  >
                    Kharch ({expenseBreakdown.length})
                  </button>
                  <button
                    type="button"
                    className={`btn ${breakdownTab === 'income' ? 'rk-btn-cyan' : 'rk-btn-hud-outline'}`}
                    onClick={() => {
                      setBreakdownTab('income');
                      setSelectedCategoryFilter('all');
                    }}
                    style={{ minHeight: 32 }}
                  >
                    Aaya ({incomeBreakdown.length})
                  </button>
                </div>
              </div>
            </div>

            {activeBreakdown.length === 0 ? (
              <div className="rk-card-subtle p-4 text-center small rk-muted">
                {breakdownTab === 'income'
                  ? 'Is period mein abhi koi Aaya (Income) entry nahi hai.'
                  : 'Is period mein abhi koi Kharch entry nahi hai.'}
              </div>
            ) : (
              <>
                <div className="d-flex flex-column gap-2">
                  {activeBreakdown.map((cat) => {
                    const isFiltered = selectedCategoryFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategoryFilter(isFiltered ? 'all' : cat.id);
                          setMobileRightTab('history');
                        }}
                        className={`rk-card-subtle ${cat.edge} p-2 px-3 text-start w-100`}
                        style={{
                          borderColor: isFiltered ? 'var(--rk-cyan)' : undefined,
                          boxShadow: isFiltered ? '0 0 12px var(--rk-cyan-soft)' : undefined,
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                          <div className="d-flex align-items-center gap-2 min-w-0">
                            <span className="fw-bold small text-truncate" style={{ color: cat.color }}>
                              {cat.label}
                            </span>
                            <span className="rk-tag-chip tabular-nums flex-shrink-0" style={{ fontSize: '0.68rem' }}>
                              {cat.count}x
                            </span>
                          </div>
                          <div className="tabular-nums small fw-bold flex-shrink-0">
                            ₹{formatINR(cat.total)}{' '}
                            <span className="rk-muted fw-normal">({cat.pct}%)</span>
                          </div>
                        </div>
                        <div className="rk-energy-bar" style={{ height: 6 }}>
                          <div className="rk-energy-fill" style={{ width: `${cat.pct}%` }} />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="d-flex flex-wrap gap-2 mt-3 pt-2 border-top" style={{ borderColor: 'var(--rk-border)' }}>
                  {PAYMENT_MODES.map((mode) => (
                    <span key={mode} className="rk-tag-chip tabular-nums">
                      <span className="rk-muted">{mode}:</span>{' '}
                      <strong>₹{formatINR(activePaymentSplit[mode])}</strong>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Searchable Personal Hisaab Ledger */}
          <div className={`rk-card p-3 p-md-4 flex-grow-1 ${mobileRightTab === 'history' ? 'd-flex' : 'd-none d-lg-flex'} flex-column`}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 mb-lg-3">
              <div className="d-flex align-items-center gap-2">
                <h6 className="rk-heading mb-0">
                  History ({visibleEntries.length})
                </h6>
                {selectedCategoryFilter !== 'all' && (
                  <button
                    type="button"
                    className="btn btn-sm rk-btn-cyan py-0 px-2"
                    style={{ minHeight: 26, fontSize: '0.68rem' }}
                    onClick={() => setSelectedCategoryFilter('all')}
                  >
                    Filtered ×
                  </button>
                )}
              </div>

              <div className="d-flex flex-wrap gap-1 gap-sm-2">
                <div className="btn-group btn-group-sm">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'income', label: 'Aaya' },
                    { id: 'expense', label: 'Kharch' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`btn ${typeFilter === f.id ? 'rk-btn-brand' : 'rk-btn-hud-outline'}`}
                      onClick={() => setTypeFilter(f.id)}
                      style={{ minHeight: 32 }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className={`btn ${sortBy === 'date_desc' ? 'rk-btn-cyan' : 'rk-btn-hud-outline'}`}
                    onClick={() => setSortBy('date_desc')}
                    style={{ minHeight: 32 }}
                  >
                    New
                  </button>
                  <button
                    type="button"
                    className={`btn ${sortBy === 'amount_desc' ? 'rk-btn-cyan' : 'rk-btn-hud-outline'}`}
                    onClick={() => setSortBy('amount_desc')}
                    style={{ minHeight: 32 }}
                  >
                    Top ₹
                  </button>
                </div>
              </div>
            </div>

            <div className="input-group input-group-sm mb-3">
              <span className="input-group-text">
                <SearchIcon size={14} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by source, item, note, or UPI/Cash..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {visibleEntries.length === 0 ? (
              <div className="rk-card-subtle p-4 text-center my-auto small rk-muted">
                No transactions match this filter.
              </div>
            ) : (
              <>
                <div className="d-flex flex-column gap-2" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                  {visibleEntries.map((exp, idx) => {
                    const isInc = exp.entryType === 'income';
                    const cat = getCategoryMeta(exp.entryType, exp.category);
                    const hideMobileExtra = idx >= 6 && !showAllHistory;

                    return (
                      <div
                        key={exp.id}
                        className={`rk-card-subtle ${isInc ? 'rk-edge-cyan' : cat.edge} p-2 px-3 ${
                          hideMobileExtra ? 'd-none d-lg-flex' : 'd-flex'
                        } justify-content-between align-items-center gap-2`}
                      >
                        <div className="min-w-0">
                          <div className="d-flex flex-wrap align-items-center gap-1 gap-sm-2">
                            <span
                              className={isInc ? 'rk-badge-paid' : 'rk-badge-pending'}
                              style={{ fontSize: '0.58rem', padding: '0.1rem 0.4rem' }}
                            >
                              {isInc ? 'AAYA' : 'KHARCH'}
                            </span>
                            <span className="fw-bold text-truncate small">{exp.title}</span>
                            <span
                              className="rk-tag-chip d-none d-sm-inline-flex"
                              style={{
                                fontSize: '0.67rem',
                                backgroundColor: cat.badgeBg,
                                color: cat.color,
                              }}
                            >
                              {cat.label}
                            </span>
                            <span className="rk-tag-chip" style={{ fontSize: '0.63rem' }}>
                              {exp.paymentMode}
                            </span>
                          </div>
                          <small className="rk-muted tabular-nums d-block text-truncate" style={{ fontSize: '0.72rem' }}>
                            {exp.date}
                            {exp.note ? ` • ${exp.note}` : ''}
                          </small>
                        </div>

                        <div className="d-flex align-items-center gap-1 gap-sm-2 flex-shrink-0">
                          <span
                            className="fw-bold tabular-nums small"
                            style={{ color: isInc ? 'var(--rk-cyan)' : 'var(--rk-text)' }}
                          >
                            {isInc ? `+₹${formatINR(exp.amount)}` : `-₹${formatINR(exp.amount)}`}
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary py-0 px-1"
                            style={{ minHeight: 28 }}
                            onClick={() => setEditingItem({ ...exp })}
                            title="Edit entry"
                          >
                            <EditIcon size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger py-0 px-1"
                            style={{ minHeight: 28 }}
                            onClick={() => {
                              if (window.confirm(`Delete "${exp.title}" (₹${formatINR(exp.amount)})?`)) {
                                onDeleteExpense(exp.id);
                              }
                            }}
                            title="Delete entry"
                          >
                            <TrashIcon size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {visibleEntries.length > 6 && (
                  <button
                    type="button"
                    className="rk-show-more-btn d-lg-none mt-2"
                    onClick={() => setShowAllHistory((p) => !p)}
                  >
                    <span>
                      {showAllHistory
                        ? 'Show Recent 6 Entries Only'
                        : `Show All Entries (${visibleEntries.length - 6} more)`}
                    </span>
                    {showAllHistory ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Edit Transaction Modal */}
      {editingItem && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(8, 11, 16, 0.72)', zIndex: 1085 }}
          onClick={() => setEditingItem(null)}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            style={{ maxWidth: '440px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSaveEdit} className="modal-content overflow-hidden">
              <div
                className="p-3 px-4 text-white d-flex justify-content-between align-items-center"
                style={{
                  background: 'linear-gradient(135deg, #1B222C 0%, #B3141C 100%)',
                  borderBottom: '2px solid var(--rk-gold)',
                }}
              >
                <h6 className="mb-0 fw-bold">
                  Edit {editingItem.entryType === 'income' ? 'Aaya (+ Income)' : 'Kharch (- Expense)'}
                </h6>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setEditingItem(null)}
                  aria-label="Close"
                />
              </div>

              <div className="modal-body p-4 d-flex flex-column gap-3">
                <div className="rk-segmented-pills">
                  <button
                    type="button"
                    className={`rk-pill-tab ${editingItem.entryType !== 'income' ? 'active' : ''}`}
                    onClick={() =>
                      setEditingItem((p) => ({
                        ...p,
                        entryType: 'expense',
                        category: MY_EXPENSE_CATEGORIES.some((c) => c.id === p.category) ? p.category : 'food',
                      }))
                    }
                    style={{ minHeight: 36 }}
                  >
                    Kharch (-)
                  </button>
                  <button
                    type="button"
                    className={`rk-pill-tab ${editingItem.entryType === 'income' ? 'active' : ''}`}
                    onClick={() =>
                      setEditingItem((p) => ({
                        ...p,
                        entryType: 'income',
                        category: MY_INCOME_CATEGORIES.some((c) => c.id === p.category) ? p.category : 'pocket',
                      }))
                    }
                    style={{ minHeight: 36 }}
                  >
                    Aaya (+)
                  </button>
                </div>

                <div>
                  <label className="form-label small fw-semibold rk-muted">Title *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={editingItem.title}
                    onChange={(e) => setEditingItem((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-semibold rk-muted">Amount (₹) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      className="form-control tabular-nums"
                      value={editingItem.amount}
                      onChange={(e) => setEditingItem((p) => ({ ...p, amount: e.target.value }))}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-semibold rk-muted">Date</label>
                    <CustomDatePicker
                      value={editingItem.date}
                      onChange={(val) => setEditingItem((p) => ({ ...p, date: val }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold rk-muted">Category</label>
                  <CustomSelect
                    value={editingItem.category}
                    onChange={(val) => setEditingItem((p) => ({ ...p, category: val }))}
                    options={(editingItem.entryType === 'income'
                      ? MY_INCOME_CATEGORIES
                      : MY_EXPENSE_CATEGORIES
                    ).map((c) => ({ value: c.id, label: c.label }))}
                  />
                </div>
                <div>
                  <label className="form-label small fw-semibold rk-muted">Payment Mode</label>
                  <div className="rk-segmented-pills">
                    {PAYMENT_MODES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`rk-pill-tab ${editingItem.paymentMode === m ? 'active' : ''}`}
                        onClick={() => setEditingItem((p) => ({ ...p, paymentMode: m }))}
                        style={{ minHeight: 36, minWidth: 70 }}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold rk-muted">Note</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingItem.note || ''}
                    onChange={(e) => setEditingItem((p) => ({ ...p, note: e.target.value }))}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm rk-btn-hud-outline"
                  onClick={() => setEditingItem(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm rk-btn-crimson px-3">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
