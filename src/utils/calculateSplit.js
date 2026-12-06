/**
 * Pure deterministic split calculation engine for RoomKhata.
 * Master Settlement Formula:
 * Payable_i = max(0, BaseRent_i + PoolAdjustment_i + SharedShopShare_i + PersonalCredit_i - PaidByCredit_i)
 */

export function round2(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function formatINR(value) {
  const num = round2(value);
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function calculateSplit(cycle) {
  const totalRent = round2(cycle?.totalRent || 0);
  const members = Array.isArray(cycle?.members) ? cycle.members : [];
  const expenses = Array.isArray(cycle?.expenses) ? cycle.expenses : [];
  const exitPool = cycle?.exitPool || { name: '', given: 0, loan: 0, allocations: {} };
  const paymentStatus = cycle?.paymentStatus || {};

  const activeMembers = members.filter((m) => m.active !== false);
  const activeCount = activeMembers.length;
  const splitCount =
    Number(cycle?.splitCount) > 0 ? Number(cycle.splitCount) : Math.max(activeCount, 1);

  const baseRentPerHead = splitCount > 0 ? round2(totalRent / splitCount) : 0;

  const sharedShopExpenses = expenses.filter((e) => e.type === 'shared_shop');
  const personalExpenses = expenses.filter((e) => e.type === 'personal');

  const totalSharedShop = round2(
    sharedShopExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
  );
  const sharedShopPerHead = activeCount > 0 ? round2(totalSharedShop / activeCount) : 0;

  const activeNameSet = new Set(activeMembers.map((m) => m.name));
  const sharedShopByMember = {};
  const paidByCreditByMember = {};
  activeMembers.forEach((m) => {
    sharedShopByMember[m.name] = 0;
    paidByCreditByMember[m.name] = 0;
  });

  sharedShopExpenses.forEach((e) => {
    const billAmount = Number(e.amount || 0);
    const customList = Array.isArray(e.splitMembers)
      ? e.splitMembers.filter((name) => activeNameSet.has(name))
      : [];
    const participants =
      customList.length > 0 ? customList : activeMembers.map((m) => m.name);
    if (participants.length === 0) return;
    const perPerson = billAmount / participants.length;
    participants.forEach((name) => {
      sharedShopByMember[name] = (sharedShopByMember[name] || 0) + perPerson;
    });
    if (e.paidBy && activeNameSet.has(e.paidBy)) {
      paidByCreditByMember[e.paidBy] = (paidByCreditByMember[e.paidBy] || 0) + billAmount;
    }
  });

  const totalPersonal = round2(
    personalExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
  );

  const exitPoolGiven = round2(exitPool.given || 0);
  const exitPoolLoan = round2(exitPool.loan || 0);
  const netExitPool = round2(exitPoolGiven - exitPoolLoan);
  const allocations = exitPool.allocations || {};

  const rows = members.map((member) => {
    const isActive = member.active !== false;
    if (!isActive) {
      return {
        id: member.id || member.name,
        name: member.name,
        whatsapp: member.whatsapp || '',
        active: false,
        baseRent: 0,
        poolAdjustment: 0,
        sharedShop: 0,
        personalCredit: 0,
        paidByCredit: 0,
        netBalance: 0,
        refundCredit: 0,
        personalItems: [],
        totalPayable: 0,
        status: 'inactive',
      };
    }

    const baseRent = baseRentPerHead;
    const poolAdjustment = round2(allocations[member.name] || 0);
    const sharedShop = round2(sharedShopByMember[member.name] || 0);
    const memberPersonalItems = personalExpenses.filter((e) => e.member === member.name);
    const personalCredit = round2(
      memberPersonalItems.reduce((sum, e) => sum + Number(e.amount || 0), 0)
    );
    const paidByCredit = round2(paidByCreditByMember[member.name] || 0);
    const netBalance = round2(baseRent + poolAdjustment + sharedShop + personalCredit - paidByCredit);
    const totalPayable = round2(Math.max(0, netBalance));
    const refundCredit = round2(Math.max(0, -netBalance));
    const status = paymentStatus[member.name] === 'paid' ? 'paid' : 'pending';

    return {
      id: member.id || member.name,
      name: member.name,
      whatsapp: member.whatsapp || '',
      active: true,
      baseRent,
      poolAdjustment,
      sharedShop,
      personalCredit,
      paidByCredit,
      netBalance,
      refundCredit,
      personalItems: memberPersonalItems,
      totalPayable,
      status,
    };
  });

  const totalPoolAllocated = round2(
    rows.filter((r) => r.active).reduce((sum, r) => sum + r.poolAdjustment, 0)
  );
  const poolUnallocated = round2(netExitPool - totalPoolAllocated);

  const totalPaidByMembers = round2(
    rows.filter((r) => r.active).reduce((sum, r) => sum + r.paidByCredit, 0)
  );
  const totalRefundCredits = round2(
    rows.filter((r) => r.active).reduce((sum, r) => sum + r.refundCredit, 0)
  );

  const grandTotalPayable = round2(
    rows.filter((r) => r.active).reduce((sum, r) => sum + r.totalPayable, 0)
  );
  const grossDatasetTotal = round2(
    baseRentPerHead * activeCount + totalPoolAllocated + totalSharedShop + totalPersonal
  );
  const exactDatasetTotal = round2(grossDatasetTotal - totalPaidByMembers);
  const totalPaid = round2(
    rows.filter((r) => r.active && r.status === 'paid').reduce((sum, r) => sum + r.totalPayable, 0)
  );
  const totalPending = round2(
    rows
      .filter((r) => r.active && r.status !== 'paid')
      .reduce((sum, r) => sum + r.totalPayable, 0)
  );

  return {
    totalRent,
    splitCount,
    activeCount,
    baseRentPerHead,
    totalSharedShop,
    sharedShopPerHead,
    totalPersonal,
    exitPoolGiven,
    exitPoolLoan,
    netExitPool,
    totalPoolAllocated,
    poolUnallocated,
    totalPaidByMembers,
    totalRefundCredits,
    grossDatasetTotal,
    grandTotalPayable,
    exactDatasetTotal,
    totalPaid,
    totalPending,
    sharedShopExpenses,
    personalExpenses,
    rows,
  };
}

function formatRowParts(row, prefix) {
  const parts = [];
  if (row.baseRent > 0) parts.push(`${prefix}${formatINR(row.baseRent)} room rent`);
  if (row.poolAdjustment !== 0) {
    parts.push(`${prefix}${formatINR(row.poolAdjustment)} pool adjustment`);
  }
  if (row.sharedShop > 0) parts.push(`${prefix}${formatINR(row.sharedShop)} shared shop hissa`);
  if (row.personalCredit > 0) {
    parts.push(`${prefix}${formatINR(row.personalCredit)} personal udhaar`);
  }
  let joined = parts.join(' + ');
  if (row.paidByCredit > 0) {
    joined = `${joined ? `${joined} ` : ''}- ${prefix}${formatINR(row.paidByCredit)} paid by you`;
  }
  return joined;
}

export function buildHinglishExplanation(row) {
  const breakdown = formatRowParts(row, 'Rs.');
  if (row.refundCredit > 0) {
    return `${row.name}, aapne khud Rs.${formatINR(row.paidByCredit)} pay kiya hai: aapka net payable Rs.0.00 hai aur aapko Rs.${formatINR(row.refundCredit)} wapas milenge (${breakdown}).`;
  }
  return `${row.name}, aapka total payable Rs.${formatINR(row.totalPayable)} hai: ${breakdown}.`;
}

export function buildHinglishExplanationDisplay(row) {
  const breakdown = formatRowParts(row, '₹');
  if (row.refundCredit > 0) {
    return `${row.name}, aapne khud ₹${formatINR(row.paidByCredit)} pay kiya hai: aapka net payable ₹0.00 hai aur aapko ₹${formatINR(row.refundCredit)} wapas milenge (${breakdown}).`;
  }
  return `${row.name}, aapka total payable ₹${formatINR(row.totalPayable)} hai: ${breakdown}.`;
}

export function buildWhatsAppSummary(cycle, summary, upiId = '') {
  const lines = [
    `*RoomKhata Settlement — ${cycle.monthLabel || cycle.id}*`,
    `Total Rent: ₹${formatINR(summary.totalRent)} (÷ ${summary.splitCount} = ₹${formatINR(summary.baseRentPerHead)}/head)`,
    `Shared Shop: ₹${formatINR(summary.totalSharedShop)} (÷ ${summary.activeCount} = ₹${formatINR(summary.sharedShopPerHead)}/head)${
      summary.totalPaidByMembers > 0 ? ` (₹${formatINR(summary.totalPaidByMembers)} Paid Direct)` : ''
    }`,
  ];

  if (summary.netExitPool > 0) {
    lines.push(
      `Exit Pool (${cycle.exitPool?.name || 'Exit'}): ₹${formatINR(summary.exitPoolGiven)} - ₹${formatINR(summary.exitPoolLoan)} loan = ₹${formatINR(summary.netExitPool)}`
    );
  }

  lines.push('', '*Member-wise Payable:*');
  summary.rows
    .filter((r) => r.active)
    .forEach((r) => {
      const creditNote = r.paidByCredit > 0 ? ` [Paid -₹${formatINR(r.paidByCredit)}]` : '';
      if (r.refundCredit > 0) {
        lines.push(`• *${r.name}*: ₹0.00 (🔄 Get Refund ₹${formatINR(r.refundCredit)})${creditNote}`);
      } else {
        const badge = r.status === 'paid' ? '✅ PAID' : '⏳ PENDING';
        lines.push(`• *${r.name}*: ₹${formatINR(r.totalPayable)} (${badge})${creditNote}`);
      }
    });

  lines.push('', `*Net Payable Pool:* ₹${formatINR(summary.grandTotalPayable)}`);
  if (upiId) {
    lines.push(`*Pay via UPI:* ${upiId}`);
  }
  return lines.join('\n');
}
