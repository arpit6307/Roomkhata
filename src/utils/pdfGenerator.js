import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { buildHinglishExplanation, formatINR, round2 } from './calculateSplit.js';
import { buildUpiUri, generateUpiQrDataUrl } from './upiQrHelper.js';

export function generateMasterReportPdf({ cycle, summary, upiId, adminName }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner (Suit-Up Gunmetal Armor #1B222C)
  doc.setFillColor(27, 34, 44);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('RoomKhata — Master Settlement Report', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(232, 178, 58);
  doc.text(
    `Cycle: ${cycle.monthLabel || cycle.id}   |   Admin: ${adminName || 'Room Admin'}   |   UPI: ${upiId || 'Not Configured'}`,
    14,
    24
  );

  // KPI Summary Strip
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Rent: Rs.${formatINR(summary.totalRent)} (/${summary.splitCount})`, 14, 44);
  doc.text(`Shared Shop: Rs.${formatINR(summary.totalSharedShop)}`, 82, 44);
  doc.text(`Net Exit Pool: Rs.${formatINR(summary.netExitPool)}`, 136, 44);

  doc.setTextColor(5, 150, 105);
  doc.text(`Net Payable Pool: Rs.${formatINR(summary.grandTotalPayable)}`, 14, 51);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Collected: Rs.${formatINR(summary.totalPaid)}   |   Pending: Rs.${formatINR(summary.totalPending)}${
      summary.totalPaidByMembers > 0 ? `   |   Paid Direct: Rs.${formatINR(summary.totalPaidByMembers)}` : ''
    }`,
    82,
    51
  );

  // Member Settlement Table
  const hasDirectPaid = summary.totalPaidByMembers > 0;
  const tableHead = hasDirectPaid
    ? [['Member', 'Base Rent', 'Pool Adj.', 'Shared Shop', 'Personal', 'Paid (-)', 'Total Payable', 'Status']]
    : [['Member', 'Base Rent', 'Pool Adj.', 'Shared Shop', 'Personal', 'Total Payable', 'Status']];
  const tableRows = summary.rows.map((r) => {
    const payableText =
      r.refundCredit > 0 ? `Get Rs.${formatINR(r.refundCredit)}` : `Rs.${formatINR(r.totalPayable)}`;
    const baseCols = [
      r.name + (r.active ? '' : ' (Inactive)'),
      `Rs.${formatINR(r.baseRent)}`,
      `Rs.${formatINR(r.poolAdjustment)}`,
      `Rs.${formatINR(r.sharedShop)}`,
      `Rs.${formatINR(r.personalCredit)}`,
    ];
    if (hasDirectPaid) {
      baseCols.push(r.paidByCredit > 0 ? `-Rs.${formatINR(r.paidByCredit)}` : '-');
    }
    baseCols.push(payableText, r.active ? r.status.toUpperCase() : 'INACTIVE');
    return baseCols;
  });

  autoTable(doc, {
    startY: 57,
    head: tableHead,
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [179, 20, 28], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: hasDirectPaid ? 8.2 : 9, cellPadding: 2.8 },
    columnStyles: hasDirectPaid
      ? {
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right' },
          6: { halign: 'right', fontStyle: 'bold' },
          7: { halign: 'center' },
        }
      : {
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right', fontStyle: 'bold' },
          6: { halign: 'center' },
        },
  });

  let nextY = doc.lastAutoTable.finalY + 10;

  // Itemized Expenses Table
  if (cycle.expenses && cycle.expenses.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Itemized Shop & Personal Ledger', 14, nextY);

    const expenseRows = cycle.expenses.map((e) => {
      let cat = '';
      if (e.type === 'shared_shop') {
        const cnt = Array.isArray(e.splitMembers) && e.splitMembers.length > 0 ? e.splitMembers.length : summary.activeCount;
        cat = `Shared (${cnt})${e.paidBy ? ` [Paid: ${e.paidBy}]` : ''}`;
      } else {
        cat = `${e.member || '-'}${e.source === 'shop' ? ' (Shop)' : ' (Personal)'}`;
      }
      return [e.createdAt || '-', cat, e.note || '-', `Rs.${formatINR(e.amount)}`];
    });

    autoTable(doc, {
      startY: nextY + 4,
      head: [['Date', 'Category', 'Description / Note', 'Amount']],
      body: expenseRows,
      theme: 'striped',
      headStyles: { fillColor: [27, 34, 44], textColor: [255, 255, 255] },
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      columnStyles: { 3: { halign: 'right' } },
    });

    nextY = doc.lastAutoTable.finalY + 10;
  }

  // Exit Pool Notes
  if (summary.exitPoolGiven > 0 || summary.exitPoolLoan > 0) {
    if (nextY > 255) {
      doc.addPage();
      nextY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Exit / Advance Pool Notes', 14, nextY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Exited Member: ${cycle.exitPool?.name || 'N/A'} | Given: Rs.${formatINR(summary.exitPoolGiven)} | Old Loan Deducted: Rs.${formatINR(summary.exitPoolLoan)} | Net Pool: Rs.${formatINR(summary.netExitPool)}`,
      14,
      nextY + 6
    );
  }

  doc.save(`RoomKhata_Master_${cycle.id || 'Report'}.pdf`);
}

export async function buildMemberHinglishPdfDoc({ row, cycle, summary, upiId, adminName }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const activeNames = (cycle.members || []).filter((m) => m.active !== false).map((m) => m.name);

  // 1. Suit-Up Gunmetal + Armor Crimson Stripe Header
  doc.setFillColor(27, 34, 44);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(179, 20, 28);
  doc.rect(0, 34, pageWidth, 2, 'F');

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('RoomKhata — Detailed Payment Slip', 14, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(232, 178, 58);
  doc.text(
    `Cycle: ${cycle.monthLabel || cycle.id}   |   Member: ${row.name}   |   Admin: ${adminName || 'Room Admin'}`,
    14,
    24
  );

  // 2. Total Payable Highlight Card
  doc.setFillColor(244, 246, 251);
  doc.setDrawColor(232, 178, 58);
  doc.roundedRect(14, 42, pageWidth - 28, 28, 3, 3, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(row.refundCredit > 0 ? 'REFUND RECEIVABLE AMOUNT' : 'TOTAL PAYABLE AMOUNT', 20, 50);

  doc.setTextColor(10, 126, 164);
  doc.setFontSize(22);
  doc.text(
    row.refundCredit > 0 ? `+Rs.${formatINR(row.refundCredit)}` : `Rs.${formatINR(row.totalPayable)}`,
    20,
    62
  );

  doc.setFontSize(10);
  doc.setTextColor(
    row.status === 'paid' ? 10 : 179,
    row.status === 'paid' ? 126 : 20,
    row.status === 'paid' ? 164 : 28
  );
  doc.text(`STATUS: ${row.status.toUpperCase()}`, pageWidth - 54, 58);

  // 3. Hinglish Summary Box
  const hinglishText = buildHinglishExplanation(row);
  doc.setFillColor(238, 242, 246);
  doc.setDrawColor(10, 126, 164);
  doc.roundedRect(14, 75, pageWidth - 28, 18, 2.5, 2.5, 'FD');
  doc.setTextColor(15, 26, 38);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const splitLines = doc.splitTextToSize(hinglishText, pageWidth - 38);
  doc.text(splitLines, 19, 83);

  // 4. Summary Breakdown Table
  const breakdownBody = [
    [
      'Base Room Rent',
      `Total Rent Rs.${formatINR(summary.totalRent)} / ${summary.splitCount} members`,
      `Rs.${formatINR(row.baseRent)}`,
    ],
    [
      'Exit Pool Adjustment',
      row.poolAdjustment !== 0
        ? `Used from ${cycle.exitPool?.name || 'Exited Member'} pool (Given Rs.${formatINR(summary.exitPoolGiven)} - Loan Rs.${formatINR(summary.exitPoolLoan)})`
        : 'No exit pool used',
      `Rs.${formatINR(row.poolAdjustment)}`,
    ],
    [
      'Shared Shop / Groceries',
      'Sum of all shared bills you were part of (itemized below)',
      `Rs.${formatINR(row.sharedShop)}`,
    ],
    [
      'Personal Udhaar / Credit',
      `${row.personalItems.length} personal item(s) tagged to ${row.name} (itemized below)`,
      `Rs.${formatINR(row.personalCredit)}`,
    ],
  ];
  if (row.paidByCredit > 0) {
    breakdownBody.push([
      'Less: Paid Direct by You',
      'Shared bills already paid by you upfront (deducted from bill)',
      `-Rs.${formatINR(row.paidByCredit)}`,
    ]);
  }

  autoTable(doc, {
    startY: 98,
    head: [['Category', 'Calculation Formula / Detail', 'Your Share']],
    body: breakdownBody,
    theme: 'grid',
    headStyles: { fillColor: [179, 20, 28], textColor: [255, 255, 255] },
    styles: { fontSize: 8.8, cellPadding: 2.8 },
    columnStyles: { 2: { halign: 'right', fontStyle: 'bold' } },
  });

  let curY = doc.lastAutoTable.finalY + 8;

  // 5. Itemized Bills Applicable to This Member (Shared + Personal)
  const memberSharedBills = (summary.sharedShopExpenses || []).filter((e) => {
    const list =
      Array.isArray(e.splitMembers) && e.splitMembers.length > 0 ? e.splitMembers : activeNames;
    return list.includes(row.name) || e.paidBy === row.name;
  });

  const itemizedRows = [];
  memberSharedBills.forEach((e) => {
    const list =
      Array.isArray(e.splitMembers) && e.splitMembers.length > 0 ? e.splitMembers : activeNames;
    const isParticipant = list.includes(row.name);
    const share = isParticipant ? round2(Number(e.amount || 0) / Math.max(list.length, 1)) : 0;
    const paidTag = e.paidBy === row.name ? ' • Paid by You' : e.paidBy ? ` • Paid: ${e.paidBy}` : '';
    itemizedRows.push([
      e.createdAt || '-',
      `Shared (${list.length} log${paidTag})`,
      `${e.note || 'Shop Bill'} (Bill: Rs.${formatINR(e.amount)})`,
      e.paidBy === row.name
        ? `Share Rs.${formatINR(share)} / Paid Rs.${formatINR(e.amount)}`
        : `Rs.${formatINR(share)}`,
    ]);
  });

  (row.personalItems || []).forEach((e) => {
    itemizedRows.push([
      e.createdAt || '-',
      e.source === 'shop' ? 'Personal (Shop)' : 'Personal',
      e.note || 'Personal Udhaar',
      `Rs.${formatINR(e.amount)}`,
    ]);
  });

  if (itemizedRows.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Itemized Bill Details for ${row.name}`, 14, curY);

    autoTable(doc, {
      startY: curY + 3,
      head: [['Date', 'Type', 'Item / Saman Description', 'Your Part']],
      body: itemizedRows,
      theme: 'striped',
      headStyles: { fillColor: [27, 34, 44], textColor: [255, 255, 255] },
      styles: { fontSize: 8.2, cellPadding: 2.4 },
      columnStyles: { 3: { halign: 'right', fontStyle: 'bold' } },
    });

    curY = doc.lastAutoTable.finalY + 10;
  }

  // 6. Prominent Dynamic UPI QR Payment Box
  if (curY > 220) {
    doc.addPage();
    curY = 20;
  }

  if (upiId && row.totalPayable > 0) {
    const upiUri = buildUpiUri({
      upiId,
      payeeName: adminName || 'RoomKhata',
      amount: row.totalPayable,
      note: `RoomKhata ${cycle.id} ${row.name}`,
    });
    const qrDataUrl = await generateUpiQrDataUrl({
      upiId,
      payeeName: adminName || 'RoomKhata',
      amount: row.totalPayable,
      note: `RoomKhata ${cycle.id} ${row.name}`,
    });

    if (qrDataUrl) {
      doc.setFillColor(244, 246, 251);
      doc.setDrawColor(179, 20, 28);
      doc.roundedRect(14, curY, pageWidth - 28, 58, 3, 3, 'FD');

      doc.addImage(qrDataUrl, 'PNG', 20, curY + 6, 46, 46);

      doc.setTextColor(179, 20, 28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('SCAN & PAY ONLY ON THIS QR CODE', 74, curY + 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `Isi QR ko GPay / PhonePe / Paytm se scan karke exact Rs.${formatINR(row.totalPayable)} pay karein.`,
        74,
        curY + 22,
        { maxWidth: pageWidth - 94 }
      );
      doc.setTextColor(71, 85, 105);
      doc.text(`Payee UPI ID: ${upiId}  (${adminName || 'Admin'})`, 74, curY + 34);

      doc.setTextColor(5, 150, 105);
      doc.setFont('helvetica', 'bold');
      doc.textWithLink('Tap here to Open UPI App Directly >>', 74, curY + 45, {
        url: upiUri,
      });
    }
  } else {
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Tip: Configure Admin UPI ID in Settings to embed a pre-filled UPI QR code.', 14, curY + 8);
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Generated by RoomKhata • Developed with love by Arpit Singh Yadav', 14, 288);

  const fileName = `RoomKhata_${row.name}_${cycle.id || 'Slip'}.pdf`;
  return { doc, fileName };
}

export async function generateMemberHinglishPdf(params) {
  const { doc, fileName } = await buildMemberHinglishPdfDoc(params);
  doc.save(fileName);
}

export async function shareMemberHinglishPdfViaWhatsApp({ row, cycle, summary, upiId, adminName }) {
  const { doc, fileName } = await buildMemberHinglishPdfDoc({
    row,
    cycle,
    summary,
    upiId,
    adminName,
  });

  const messageText = [
    `*RoomKhata Payment Slip — ${cycle.monthLabel || cycle.id}*`,
    buildHinglishExplanation(row),
    row.refundCredit > 0
      ? `\n*Note:* Aapne pehle hi extra pay kar diya hai, isliye aapko room se *Rs.${formatINR(row.refundCredit)}* wapas milenge.`
      : upiId && row.totalPayable > 0
      ? `\n*Payment Instruction:* Attached PDF me diye gaye QR code ko scan karke exact *Rs.${formatINR(row.totalPayable)}* pay karein (UPI ID: ${upiId}).`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const pdfBlob = doc.output('blob');
  const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

  // Use native Web Share API with PDF file when supported (Android / iOS / supported browsers)
  if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
    try {
      await navigator.share({
        title: `RoomKhata Slip — ${row.name}`,
        text: messageText,
        files: [pdfFile],
      });
      return { method: 'native-share' };
    } catch (err) {
      if (err.name === 'AbortError') return { method: 'cancelled' };
    }
  }

  // Desktop fallback: auto-download detailed PDF + open WhatsApp with payment instruction
  doc.save(fileName);
  const msg = encodeURIComponent(messageText);
  const phone = (row.whatsapp || '').replace(/\D/g, '');
  const url = phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return { method: 'download-and-whatsapp' };
}
