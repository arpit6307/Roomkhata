import { useEffect, useMemo, useState } from 'react';
import AuthModal from './components/AuthModal.jsx';
import BootSequence from './components/BootSequence.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import Navbar, { CreatorFooter, MobileBottomBar } from './components/Navbar.jsx';
import RoomChatDrawer from './components/RoomChatDrawer.jsx';
import RouteErrorBoundary from './components/RouteErrorBoundary.jsx';
import { APP_ROUTES } from './utils/routes.jsx';
import {
  appendAuditLogToFirestore,
  createMemberAccount,
  deleteExpenseFromFirestore,
  deleteMemberProfileDoc,
  fetchRoomMemberProfiles,
  fetchUserProfile,
  isFirebaseConfigured,
  logoutUser,
  saveMemberVaultPassword,
  sendRoomMessage,
  setMemberDisabledStatus,
  subscribeAuthUser,
  subscribeToCycles,
  subscribeToRoomMessages,
  subscribeToRoomMeta,
  syncCycleToFirestore,
  syncExpenseToFirestore,
  syncRoomMeta,
  syncUserPersonalTracker,
  syncUserProfile,
} from './firebase/config.js';
import AdminHubPage from './pages/AdminHubPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExitPoolPage from './pages/ExitPoolPage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
import MyExpensesPage from './pages/MyExpensesPage.jsx';
import PdfStudioPage from './pages/PdfStudioPage.jsx';
import SettlementsPage from './pages/SettlementsPage.jsx';
import { calculateSplit, formatINR, round2 } from './utils/calculateSplit.js';

const STORAGE_CYCLES_KEY = 'roomkhata_cycles_v2';
const STORAGE_UPI_KEY = 'roomkhata_upi_v2';
const STORAGE_THEME_KEY = 'roomkhata_theme_v2';

function getInitialRoute() {
  const path = window.location.pathname;
  if (APP_ROUTES.some((r) => r.path === path)) return path;
  return '/dashboard';
}

function createEmptyCurrentCycle() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const id = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return {
    id,
    monthLabel,
    totalRent: 0,
    splitCount: 1,
    members: [],
    expenses: [],
    exitPool: { name: '', given: 0, loan: 0, allocations: {} },
    paymentStatus: {},
    partialPayments: {},
    auditLogs: [],
  };
}

function getNextMonthIdAndLabel(currentId) {
  const [yStr, mStr] = (currentId || createEmptyCurrentCycle().id).split('-');
  let year = Number(yStr);
  let month = Number(mStr) + 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  const nextId = `${year}-${String(month).padStart(2, '0')}`;
  const dateObj = new Date(year, month - 1, 1);
  const monthLabel = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return { nextId, monthLabel };
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState(getInitialRoute);

  const [cycles, setCycles] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CYCLES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return [createEmptyCurrentCycle()];
    } catch {
      return [createEmptyCurrentCycle()];
    }
  });

  const [activeCycleId, setActiveCycleId] = useState(
    () => cycles[cycles.length - 1]?.id || createEmptyCurrentCycle().id
  );

  const [upiSettings, setUpiSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_UPI_KEY);
      return saved ? JSON.parse(saved) : { upiId: '', displayName: '' };
    } catch {
      return { upiId: '', displayName: '' };
    }
  });

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('roomkhata_theme_v2') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [railPinned, setRailPinned] = useState(() => {
    try {
      const saved = localStorage.getItem('roomkhata_sidebar_open');
      return saved === null ? true : saved !== 'false';
    } catch {
      return true;
    }
  });
  const [expenseInitialTab, setExpenseInitialTab] = useState(null);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(() => Date.now());
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [userProfile, setUserProfile] = useState(null);
  const [roomMeta, setRoomMeta] = useState(null);
  const [roomMembers, setRoomMembers] = useState([]);
  const [impersonatedMember, setImpersonatedMember] = useState(null);
  const [roomMessages, setRoomMessages] = useState([]);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  const personalUid = firebaseUser?.uid || 'local';
  const [myExpenses, setMyExpenses] = useState([]);
  const [myBudget, setMyBudget] = useState(0);

  const roomId = userProfile?.roomId || null;
  const realIsAdmin = userProfile?.role !== 'member';
  const isAdmin = realIsAdmin && !impersonatedMember;

  // Hydrate personal expense tracker when signed-in user changes
  useEffect(() => {
    try {
      const cachedItems = localStorage.getItem(`roomkhata_my_expenses_${personalUid}`);
      const parsedItems = cachedItems ? JSON.parse(cachedItems) : [];
      const cachedBudget = Number(localStorage.getItem(`roomkhata_my_budget_${personalUid}`) || 0);
      const cloudItems = Array.isArray(userProfile?.personalExpenses)
        ? userProfile.personalExpenses
        : null;
      const cloudBudget =
        userProfile?.personalBudget !== undefined ? Number(userProfile.personalBudget || 0) : null;

      setMyExpenses(cloudItems !== null ? cloudItems : Array.isArray(parsedItems) ? parsedItems : []);
      setMyBudget(cloudBudget !== null ? cloudBudget : cachedBudget);
    } catch {
      setMyExpenses([]);
      setMyBudget(0);
    }
  }, [personalUid, userProfile?.personalExpenses, userProfile?.personalBudget]);

  const navigateTo = (path) => {
    if (path !== activeRoute) {
      window.history.pushState({}, '', path);
      setActiveRoute(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const savePersonalList = (updater) => {
    setMyExpenses((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(`roomkhata_my_expenses_${personalUid}`, JSON.stringify(next));
      } catch {}
      setUserProfile((up) => (up ? { ...up, personalExpenses: next } : up));
      if (firebaseUser && !firebaseUser.isAnonymous) {
        triggerCloudSync(syncUserPersonalTracker(firebaseUser.uid, { personalExpenses: next }));
      }
      return next;
    });
  };

  const handleAddMyExpense = (item) => {
    const newEntry = {
      id: `myexp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      ...item,
    };
    savePersonalList((prev) => [newEntry, ...prev]);
  };

  const handleEditMyExpense = (updated) => {
    savePersonalList((prev) => prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e)));
  };

  const handleDeleteMyExpense = (id) => {
    savePersonalList((prev) => prev.filter((e) => e.id !== id));
  };

  const handleSaveMyBudget = (nextBudget) => {
    setMyBudget(nextBudget);
    try {
      localStorage.setItem(`roomkhata_my_budget_${personalUid}`, String(nextBudget));
    } catch {}
    setUserProfile((up) => (up ? { ...up, personalBudget: nextBudget } : up));
    if (firebaseUser && !firebaseUser.isAnonymous) {
      triggerCloudSync(syncUserPersonalTracker(firebaseUser.uid, { personalBudget: nextBudget }));
    }
  };

  useEffect(() => {
    const onPopState = () => setActiveRoute(getInitialRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CYCLES_KEY, JSON.stringify(cycles));
  }, [cycles]);

  useEffect(() => {
    localStorage.setItem(STORAGE_UPI_KEY, JSON.stringify(upiSettings));
  }, [upiSettings]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    let unsubAuth = () => {};
    if (isFirebaseConfigured) {
      unsubAuth = subscribeAuthUser(async (u) => {
        setFirebaseUser(u);
        if (u && !u.isAnonymous) {
          const prof = await fetchUserProfile(u.uid);
          setUserProfile(prof);
        } else {
          setUserProfile(null);
          setRoomMeta(null);
          setRoomMessages([]);
        }
        setAuthReady(true);
      });
    }

    return () => {
      unsubAuth();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseUser) return undefined;
    const unsubCycles = subscribeToCycles((cloudCycles) => {
      if (cloudCycles.length > 0) {
        setCycles(cloudCycles);
        setActiveCycleId((prev) =>
          cloudCycles.some((c) => c.id === prev) ? prev : cloudCycles[cloudCycles.length - 1].id
        );
        setLastSyncAt(Date.now());
      }
    }, roomId);

    const unsubMeta = roomId
      ? subscribeToRoomMeta(roomId, (meta) => {
          setRoomMeta(meta);
          if (meta?.upiId !== undefined) {
            setUpiSettings((prev) => ({
              upiId: meta.upiId || prev.upiId,
              displayName: meta.adminName || prev.displayName,
            }));
          }
        })
      : () => {};

    const unsubChat = roomId
      ? subscribeToRoomMessages(roomId, (msgs) => setRoomMessages(msgs))
      : () => {};

    if (roomId && realIsAdmin) {
      fetchRoomMemberProfiles(roomId)
        .then((list) => {
          const legacyVault = {
            'monu@roomkhata.app': 'Monu1432@569',
            'addy@roomkhata.app': 'Addy1432@569',
          };
          const updated = list.map((m) => {
            const emailKey = (m.email || '').toLowerCase();
            if (!m.savedPassword && legacyVault[emailKey]) {
              saveMemberVaultPassword(m.uid, legacyVault[emailKey]).catch(() => {});
              return { ...m, savedPassword: legacyVault[emailKey] };
            }
            return m;
          });
          setRoomMembers(updated);
        })
        .catch(() => {});
    }

    return () => {
      unsubCycles();
      unsubMeta();
      unsubChat();
    };
  }, [firebaseUser, roomId, realIsAdmin]);

  const activeCycle = useMemo(
    () => cycles.find((c) => c.id === activeCycleId) || cycles[cycles.length - 1],
    [cycles, activeCycleId]
  );

  const summary = useMemo(() => calculateSplit(activeCycle), [activeCycle]);
  const syncState = !isOnline ? 'offline' : isSyncing ? 'syncing' : 'synced';

  const triggerCloudSync = (promise) => {
    if (!isFirebaseConfigured || !isOnline) return;
    setIsSyncing(true);
    Promise.resolve(promise)
      .then(() => setLastSyncAt(Date.now()))
      .catch(() => {})
      .finally(() => setTimeout(() => setIsSyncing(false), 350));
  };

  const updateActiveCycle = (updater, auditEntry = null) => {
    setCycles((prev) =>
      prev.map((c) => {
        if (c.id !== activeCycle.id) return c;
        const nextCycle = updater(c);
        // Zero audit logs when Admin is in Stealth / Switch mode
        if (auditEntry && !impersonatedMember) {
          const fullLog = {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            ...auditEntry,
          };
          nextCycle.auditLogs = [fullLog, ...(nextCycle.auditLogs || [])];
          appendAuditLogToFirestore(c.id, fullLog, roomId).catch(() => {});
        }
        triggerCloudSync(syncCycleToFirestore(nextCycle, roomId));
        return nextCycle;
      })
    );
  };

  const handleCloneNextMonth = () => {
    if (!isAdmin) return;
    const { nextId, monthLabel } = getNextMonthIdAndLabel(activeCycle.id);
    if (cycles.some((c) => c.id === nextId)) {
      setActiveCycleId(nextId);
      return;
    }
    const activeMembers = (activeCycle.members || [])
      .filter((m) => m.active !== false)
      .map((m) => ({ ...m, active: true }));

    const paymentStatus = {};
    activeMembers.forEach((m) => {
      paymentStatus[m.name] = 'pending';
    });

    const newCycle = {
      id: nextId,
      monthLabel,
      totalRent: activeCycle.totalRent,
      splitCount: activeMembers.length || activeCycle.splitCount,
      members: activeMembers,
      expenses: [],
      exitPool: { name: '', given: 0, loan: 0, allocations: {} },
      paymentStatus,
      partialPayments: {},
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          action: 'Cycle Cloned',
          field: 'Source Cycle',
          oldValue: activeCycle.monthLabel,
          newValue: monthLabel,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    setCycles((prev) => [...prev, newCycle]);
    setActiveCycleId(nextId);
    triggerCloudSync(syncCycleToFirestore(newCycle, roomId));
  };

  const handleCreateOrSwitchMonth = ({ year, month, copyFromCurrent = true }) => {
    if (!isAdmin) return;
    const targetId = `${year}-${String(month).padStart(2, '0')}`;
    if (cycles.some((c) => c.id === targetId)) {
      setActiveCycleId(targetId);
      return;
    }

    const dateObj = new Date(year, month - 1, 1);
    const monthLabel = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const clonedMembers = copyFromCurrent
      ? (activeCycle.members || []).map((m) => ({ ...m }))
      : [];

    const paymentStatus = {};
    clonedMembers
      .filter((m) => m.active !== false)
      .forEach((m) => {
        paymentStatus[m.name] = 'pending';
      });

    const newCycle = {
      id: targetId,
      monthLabel,
      totalRent: copyFromCurrent ? activeCycle.totalRent : 0,
      splitCount: copyFromCurrent
        ? clonedMembers.filter((m) => m.active !== false).length || activeCycle.splitCount
        : 1,
      members: clonedMembers,
      expenses: [],
      exitPool: { name: '', given: 0, loan: 0, allocations: {} },
      paymentStatus,
      partialPayments: {},
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          action: 'Cycle Created',
          field: 'Month',
          oldValue: '-',
          newValue: monthLabel,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    setCycles((prev) => [...prev, newCycle].sort((a, b) => a.id.localeCompare(b.id)));
    setActiveCycleId(targetId);
    triggerCloudSync(syncCycleToFirestore(newCycle, roomId));
  };

  const handleUpdateRent = (newRent, newSplit) => {
    if (!isAdmin) return;
    updateActiveCycle(
      (c) => ({ ...c, totalRent: newRent, splitCount: newSplit }),
      {
        action: 'Rent Updated',
        field: 'Total Rent / Split',
        oldValue: `₹${formatINR(activeCycle.totalRent)} (÷${activeCycle.splitCount})`,
        newValue: `₹${formatINR(newRent)} (÷${newSplit})`,
      }
    );
  };

  const handleToggleMemberActive = (memberName) => {
    if (!isAdmin) return;
    const target = activeCycle.members.find((m) => m.name === memberName);
    const nextActive = target ? !(target.active !== false) : true;
    updateActiveCycle(
      (c) => ({
        ...c,
        members: c.members.map((m) =>
          m.name === memberName ? { ...m, active: nextActive } : m
        ),
      }),
      {
        action: 'Member Toggled',
        field: memberName,
        oldValue: nextActive ? 'Inactive' : 'Active',
        newValue: nextActive ? 'Active' : 'Inactive',
      }
    );
  };

  const handleAddMember = ({ name, whatsapp }) => {
    if (!isAdmin) return;
    if (activeCycle.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) return;
    updateActiveCycle(
      (c) => {
        const nextMembers = [
          ...c.members,
          { id: `${name.toLowerCase()}-${Date.now()}`, name, whatsapp, active: true },
        ];
        return {
          ...c,
          splitCount: c.splitCount <= 1 ? nextMembers.length : c.splitCount,
          members: nextMembers,
          paymentStatus: { ...c.paymentStatus, [name]: 'pending' },
        };
      },
      {
        action: 'Member Added',
        field: 'Roster',
        oldValue: `${activeCycle.members.length} members`,
        newValue: name,
      }
    );
  };

  const handleRemoveMember = (memberName) => {
    if (!isAdmin) return;
    updateActiveCycle(
      (c) => ({
        ...c,
        members: c.members.filter((m) => m.name !== memberName),
      }),
      {
        action: 'Member Removed',
        field: 'Roster',
        oldValue: memberName,
        newValue: 'Removed',
      }
    );
  };

  const handleAddExpense = (expense) => {
    const addedBy =
      userProfile?.displayName || upiSettings.displayName || (isAdmin ? 'Admin' : 'Member');
    const newExp = {
      id: `exp-${Date.now()}`,
      ...expense,
      addedBy,
      addedByUid: firebaseUser?.uid || null,
    };
    triggerCloudSync(syncExpenseToFirestore(activeCycle.id, newExp, roomId));
    updateActiveCycle(
      (c) => ({ ...c, expenses: [...(c.expenses || []), newExp] }),
      {
        action: expense.type === 'shared_shop' ? 'Shared Shop Added' : 'Personal Udhaar Added',
        field: expense.member ? `${expense.member} (${expense.note})` : expense.note,
        oldValue: '₹0.00',
        newValue: `₹${formatINR(expense.amount)}${
          expense.paidBy ? ` paid by ${expense.paidBy}` : ''
        } (logged by ${addedBy})`,
      }
    );
  };

  const handleEditExpense = (expenseId, patch) => {
    const existing = activeCycle.expenses.find((e) => e.id === expenseId);
    if (!existing) return;
    if (!isAdmin && existing.addedByUid !== firebaseUser?.uid) return;
    const updatedExp = { ...existing, ...patch };
    triggerCloudSync(syncExpenseToFirestore(activeCycle.id, updatedExp, roomId));
    updateActiveCycle(
      (c) => ({
        ...c,
        expenses: c.expenses.map((e) => (e.id === expenseId ? updatedExp : e)),
      }),
      {
        action: 'Receipt Edited',
        field: updatedExp.note,
        oldValue: `₹${formatINR(existing.amount)}`,
        newValue: `₹${formatINR(updatedExp.amount)}`,
      }
    );
  };

  const handleDeleteExpense = (expenseId) => {
    const exp = activeCycle.expenses.find((e) => e.id === expenseId);
    if (!exp) return;
    if (!isAdmin && exp.addedByUid !== firebaseUser?.uid) return;
    triggerCloudSync(deleteExpenseFromFirestore(activeCycle.id, expenseId, roomId));
    updateActiveCycle(
      (c) => ({ ...c, expenses: c.expenses.filter((e) => e.id !== expenseId) }),
      {
        action: 'Expense Deleted',
        field: exp.note,
        oldValue: `₹${formatINR(exp.amount)}`,
        newValue: 'Removed',
      }
    );
  };

  const handleUpdateExitPool = (newPool) => {
    if (!isAdmin) return;
    updateActiveCycle(
      (c) => ({ ...c, exitPool: newPool }),
      {
        action: 'Exit Pool Updated',
        field: `Net Pool (${newPool.name || 'Exit'})`,
        oldValue: `₹${formatINR((activeCycle.exitPool?.given || 0) - (activeCycle.exitPool?.loan || 0))}`,
        newValue: `₹${formatINR(newPool.given - newPool.loan)}`,
      }
    );
  };

  const handleTogglePaymentStatus = (memberName) => {
    if (!isAdmin) return;
    const current = activeCycle.paymentStatus?.[memberName] === 'paid' ? 'paid' : 'pending';
    const next = current === 'paid' ? 'pending' : 'paid';
    updateActiveCycle(
      (c) => ({
        ...c,
        paymentStatus: { ...c.paymentStatus, [memberName]: next },
      }),
      {
        action: 'Payment Status',
        field: memberName,
        oldValue: current.toUpperCase(),
        newValue: next.toUpperCase(),
      }
    );
  };

  const handleUpdatePartialPaid = (memberName, amount) => {
    if (!isAdmin) return;
    const cleanAmt = round2(Math.max(0, amount));
    updateActiveCycle((c) => ({
      ...c,
      partialPayments: { ...(c.partialPayments || {}), [memberName]: cleanAmt },
    }));
  };

  const handleSaveUpiSettings = (nextSettings) => {
    if (!isAdmin) return;
    setUpiSettings(nextSettings);
    if (firebaseUser?.uid) {
      triggerCloudSync(syncUserProfile(firebaseUser.uid, nextSettings));
    }
    if (roomId) {
      triggerCloudSync(
        syncRoomMeta(roomId, {
          upiId: nextSettings.upiId,
          adminName: nextSettings.displayName,
        })
      );
    }
  };

  const handleResetAllData = () => {
    if (!isAdmin) return;
    const fresh = createEmptyCurrentCycle();
    setCycles([fresh]);
    setActiveCycleId(fresh.id);
    localStorage.removeItem(STORAGE_CYCLES_KEY);
  };

  const handleCreateMemberLogin = async ({ memberName, email, password }) => {
    if (!realIsAdmin || !roomId) throw new Error('Upgrade to Admin account first.');
    const res = await createMemberAccount({ roomId, memberName, email, password });
    fetchRoomMemberProfiles(roomId).then(setRoomMembers).catch(() => {});
    return res;
  };

  const handleSendMessage = async (text) => {
    if (!roomId || !firebaseUser) return;
    const activeSender = impersonatedMember || userProfile;
    await sendRoomMessage(roomId, {
      senderUid: firebaseUser.uid,
      senderName: activeSender?.displayName || upiSettings.displayName || 'Member',
      role: isAdmin ? 'admin' : 'member',
      text,
    });
  };

  const chatSeenKey = `roomkhata_chat_seen_${firebaseUser?.uid || 'anon'}_${roomId || 'local'}`;
  const [lastSeenChatMs, setLastSeenChatMs] = useState(0);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(chatSeenKey) || 0);
      setLastSeenChatMs(saved);
    } catch {
      setLastSeenChatMs(0);
    }
  }, [chatSeenKey]);

  useEffect(() => {
    if (showChatDrawer) {
      const now = Date.now();
      setLastSeenChatMs(now);
      try {
        localStorage.setItem(chatSeenKey, String(now));
      } catch {}
    }
  }, [showChatDrawer, roomMessages.length, chatSeenKey]);

  const unreadChatCount = useMemo(
    () =>
      roomMessages.filter(
        (m) =>
          (m.createdAtMs || 0) > lastSeenChatMs &&
          m.senderUid !== firebaseUser?.uid
      ).length,
    [roomMessages, lastSeenChatMs, firebaseUser?.uid]
  );

  const handleSaveProfile = async ({
    targetUid,
    displayName,
    whatsapp,
    upiId,
    bioNote,
    bloodGroup,
    emergencyContact,
    whatsappReminders,
    photoDataUrl,
  }) => {
    const uidToSave = targetUid || firebaseUser?.uid;
    const baseProfile = targetUid ? impersonatedMember : userProfile;
    const nextProfile = {
      ...(baseProfile || {}),
      displayName,
      whatsapp,
      bioNote,
      bloodGroup: bloodGroup || '',
      emergencyContact: emergencyContact || '',
      whatsappReminders: whatsappReminders !== false,
      photoDataUrl: photoDataUrl || '',
      ...(upiId !== undefined ? { upiId } : {}),
    };

    if (targetUid) {
      setImpersonatedMember({ ...nextProfile, uid: targetUid });
      setRoomMembers((prev) =>
        prev.map((m) => (m.uid === targetUid ? { ...m, ...nextProfile } : m))
      );
    } else {
      setUserProfile(nextProfile);
    }

    if (uidToSave) {
      triggerCloudSync(syncUserProfile(uidToSave, nextProfile));
    }
    if (isAdmin && !targetUid && upiId !== undefined) {
      const nextUpi = { upiId, displayName };
      setUpiSettings(nextUpi);
      if (roomId) {
        triggerCloudSync(syncRoomMeta(roomId, { upiId, adminName: displayName }));
      }
    }
  };

  const handleToggleMemberDisabled = async (member) => {
    if (!realIsAdmin || !member?.uid) return;
    const nextDisabled = !member.disabled;
    await setMemberDisabledStatus(member.uid, nextDisabled);
    setRoomMembers((prev) =>
      prev.map((m) => (m.uid === member.uid ? { ...m, disabled: nextDisabled } : m))
    );
  };

  const handleDeleteMemberAccount = async (member) => {
    if (!realIsAdmin || !member?.uid) return;
    await deleteMemberProfileDoc(member.uid);
    setRoomMembers((prev) => prev.filter((m) => m.uid !== member.uid));
    if (impersonatedMember?.uid === member.uid) {
      setImpersonatedMember(null);
    }
    const targetName = member.displayName || member.memberName;
    if (targetName) {
      updateActiveCycle((c) => ({
        ...c,
        members: (c.members || []).filter(
          (m) => m.name.toLowerCase() !== targetName.toLowerCase()
        ),
      }));
    }
  };

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
  };

  if (!authReady) {
    return (
      <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center gap-3">
        <BrandLogo size={48} showSub />
        <div className="spinner-border" style={{ color: 'var(--rk-cyan)' }} role="status" />
        <small className="rk-muted rk-hud-title fw-semibold" style={{ letterSpacing: '0.08em' }}>
          INITIALIZING ROOMKHATA...
        </small>
      </div>
    );
  }

  if (isFirebaseConfigured && (!firebaseUser || firebaseUser.isAnonymous)) {
    return (
      <AuthPage
        firebaseUser={firebaseUser}
        localCycles={cycles}
        upiSettings={upiSettings}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onAuthSuccess={({ user, profile }) => {
          setFirebaseUser(user);
          setUserProfile(profile);
          if (profile?.upiId) {
            setUpiSettings({
              upiId: profile.upiId,
              displayName: profile.displayName || upiSettings.displayName,
            });
          }
        }}
      />
    );
  }

  if (!realIsAdmin && userProfile?.disabled) {
    return (
      <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center px-3 text-center">
        <div className="rk-card p-4 shadow-lg" style={{ maxWidth: '420px' }}>
          <h4 className="fw-bold text-danger mb-2">Account Disabled</h4>
          <p className="small rk-muted mb-3">
            Your RoomKhata roommate account has been temporarily disabled by the Room Admin. Contact your Admin to re-enable access.
          </p>
          <button
            type="button"
            className="btn rk-btn-brand w-100"
            onClick={() => logoutUser()}
          >
            Logout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-vh-100 rk-desktop-stage ${railPinned ? 'rail-pinned' : ''}`}>
      <BootSequence />
      <Navbar
        activeRoute={activeRoute}
        onNavigate={navigateTo}
        cycles={cycles}
        activeCycleId={activeCycle.id}
        onSelectCycle={setActiveCycleId}
        onCloneNextMonth={handleCloneNextMonth}
        onCreateOrSwitchMonth={handleCreateOrSwitchMonth}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        upiSettings={upiSettings}
        onSaveUpiSettings={handleSaveUpiSettings}
        syncState={syncState}
        installPromptEvent={installPromptEvent}
        onInstallPwa={handleInstallPwa}
        onResetAllData={handleResetAllData}
        isAdmin={isAdmin}
        realIsAdmin={realIsAdmin}
        impersonatedMember={impersonatedMember}
        onSwitchMember={(member) => {
          setImpersonatedMember(member);
          if (member && activeRoute === '/expenses') {
            navigateTo('/dashboard');
          }
        }}
        roomMembers={roomMembers}
        summary={summary}
        railPinned={railPinned}
        onToggleRailPin={() =>
          setRailPinned((p) => {
            const next = !p;
            try {
              localStorage.setItem('roomkhata_sidebar_open', String(next));
            } catch {}
            return next;
          })
        }
        firebaseUser={firebaseUser}
        userProfile={userProfile}
        roomMeta={roomMeta}
        onSaveProfile={handleSaveProfile}
        onOpenAuth={() => setShowAuthModal(true)}
        onLogout={() => {
          setImpersonatedMember(null);
          logoutUser();
        }}
        onOpenChat={() => setShowChatDrawer(true)}
        messageCount={unreadChatCount}
      />

      {impersonatedMember && (
        <div className="rk-shell w-100 px-3 px-lg-4 pt-3">
          <div
            className="p-2 px-3 rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-2 small fw-semibold"
            style={{
              backgroundColor: 'var(--rk-brand-soft)',
              color: 'var(--rk-brand)',
              border: '1px solid var(--rk-brand)',
            }}
          >
            <span>
              Admin Stealth View: Viewing &amp; editing as{' '}
              <strong>{impersonatedMember.displayName || impersonatedMember.memberName}</strong> (Zero Audit Logs)
            </span>
            <button
              type="button"
              className="btn btn-sm rk-btn-brand py-0 px-3"
              onClick={() => setImpersonatedMember(null)}
            >
              Exit to Admin
            </button>
          </div>
        </div>
      )}

      <main className="rk-shell w-100 px-3 px-lg-4 py-4 flex-grow-1 rk-main-content">
        <RouteErrorBoundary resetKey={activeRoute} onGoHome={() => navigateTo('/dashboard')}>
        {activeRoute === '/dashboard' && (
          <DashboardPage
            cycle={activeCycle}
            summary={summary}
            isAdmin={isAdmin}
            onNavigate={navigateTo}
            onCloneNextMonth={handleCloneNextMonth}
            onTogglePaymentStatus={handleTogglePaymentStatus}
          />
        )}

        {activeRoute === '/expenses' && (
          <ExpensesPage
            key={`${activeCycle.id}-${isAdmin}-${expenseInitialTab || 'default'}`}
            cycle={activeCycle}
            summary={summary}
            isAdmin={isAdmin}
            currentUid={firebaseUser?.uid || null}
            roomId={roomId}
            initialTab={expenseInitialTab}
            onCreateMemberLogin={handleCreateMemberLogin}
            onUpdateRent={handleUpdateRent}
            onToggleMemberActive={handleToggleMemberActive}
            onAddMember={handleAddMember}
            onRemoveMember={handleRemoveMember}
            onAddExpense={handleAddExpense}
            onEditExpense={handleEditExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeRoute === '/my-expenses' && (
          <MyExpensesPage
            expenses={myExpenses}
            budget={myBudget}
            userName={userProfile?.displayName || upiSettings?.displayName || 'Me'}
            onAddExpense={handleAddMyExpense}
            onEditExpense={handleEditMyExpense}
            onDeleteExpense={handleDeleteMyExpense}
            onSaveBudget={handleSaveMyBudget}
          />
        )}

        {activeRoute === '/exit-pool' && (
          <ExitPoolPage
            key={activeCycle.id}
            cycle={activeCycle}
            isAdmin={isAdmin}
            onUpdateExitPool={handleUpdateExitPool}
          />
        )}

        {activeRoute === '/settlements' && (
          <SettlementsPage
            cycle={activeCycle}
            summary={summary}
            isAdmin={isAdmin}
            onTogglePaymentStatus={handleTogglePaymentStatus}
            onUpdatePartialPaid={handleUpdatePartialPaid}
          />
        )}

        {activeRoute === '/pdf-studio' && (
          <PdfStudioPage
            cycle={activeCycle}
            summary={summary}
            upiSettings={upiSettings}
            onSaveUpiSettings={handleSaveUpiSettings}
          />
        )}

        {activeRoute === '/analytics' && (
          <AnalyticsPage cycles={cycles} activeCycle={activeCycle} />
        )}

        {activeRoute === '/admin-hub' && realIsAdmin && (
          <AdminHubPage
            cycles={cycles}
            activeCycle={activeCycle}
            summary={summary}
            roomMembers={roomMembers}
            upiSettings={upiSettings}
            onSwitchMember={(member) => {
              setImpersonatedMember(member);
              navigateTo('/dashboard');
            }}
            onToggleMemberDisabled={handleToggleMemberDisabled}
            onDeleteMemberAccount={handleDeleteMemberAccount}
            onSaveMemberPassword={async (uid, pw) => {
              await saveMemberVaultPassword(uid, pw);
              setRoomMembers((prev) =>
                prev.map((m) => (m.uid === uid ? { ...m, savedPassword: pw } : m))
              );
            }}
            onBroadcastAnnouncement={handleSendMessage}
            onRefreshMembers={() => {
              if (roomId) fetchRoomMemberProfiles(roomId).then(setRoomMembers).catch(() => {});
            }}
          />
        )}
        </RouteErrorBoundary>
      </main>

      <CreatorFooter lastSyncAt={lastSyncAt} syncState={syncState} />
      <MobileBottomBar
        activeRoute={activeRoute}
        onNavigate={(r) => {
          setExpenseInitialTab(null);
          navigateTo(r);
        }}
        isAdmin={isAdmin}
        onQuickAction={(route, tab) => {
          setExpenseInitialTab(tab || null);
          navigateTo(route);
        }}
      />

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        firebaseUser={firebaseUser}
        localCycles={cycles}
        upiSettings={upiSettings}
        onAuthSuccess={({ user, profile }) => {
          setFirebaseUser(user);
          setUserProfile(profile);
          if (profile?.upiId) {
            setUpiSettings({
              upiId: profile.upiId,
              displayName: profile.displayName || upiSettings.displayName,
            });
          }
        }}
      />

      <RoomChatDrawer
        isOpen={showChatDrawer}
        onClose={() => setShowChatDrawer(false)}
        messages={roomMessages}
        currentUid={firebaseUser?.uid}
        roomName={roomMeta?.roomName || 'RoomKhata'}
        canChat={Boolean(roomId && firebaseUser && !firebaseUser.isAnonymous)}
        onSendMessage={handleSendMessage}
        onOpenAuth={() => setShowAuthModal(true)}
      />
    </div>
  );
}
