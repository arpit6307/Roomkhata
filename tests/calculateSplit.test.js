import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSplit,
  buildHinglishExplanationDisplay,
  buildWhatsAppSummary,
} from '../src/utils/calculateSplit.js';

test('verifies the ₹15,692.00 reference dataset from RoomKhata PDP', () => {
  const referenceCycle = {
    id: '2026-11',
    monthLabel: 'November 2026',
    totalRent: 14276,
    splitCount: 4,
    members: [
      { id: 'monu', name: 'Monu', whatsapp: '919800000001', active: true },
      { id: 'addy', name: 'Addy', whatsapp: '919800000002', active: true },
      { id: 'arpit', name: 'Arpit', whatsapp: '919800000003', active: true },
      { id: 'rohit', name: 'Rohit (Exited)', whatsapp: '', active: false },
    ],
    expenses: [
      { id: 'e1', type: 'shared_shop', amount: 374, note: 'Dukaan Milk & Bread', createdAt: '2026-11-03' },
      { id: 'e2', type: 'shared_shop', amount: 445, note: 'Groceries & Sabzi', createdAt: '2026-11-12' },
      { id: 'e3', type: 'shared_shop', amount: 200, note: 'Water Can & Gas', createdAt: '2026-11-20' },
      { id: 'e4', type: 'personal', amount: 397, note: 'Personal Dukaan Udhaar', member: 'Arpit', createdAt: '2026-11-18' },
    ],
    exitPool: {
      name: 'Rohit',
      given: 4000,
      loan: 431,
      allocations: {
        Addy: 1976,
        Monu: 1593,
      },
    },
    paymentStatus: {
      Monu: 'pending',
      Addy: 'paid',
      Arpit: 'pending',
    },
  };

  const result = calculateSplit(referenceCycle);

  assert.equal(result.baseRentPerHead, 3569);
  assert.equal(result.totalSharedShop, 1019);
  assert.equal(result.sharedShopPerHead, 339.67);
  assert.equal(result.netExitPool, 3569);
  assert.equal(result.poolUnallocated, 0);
  assert.equal(result.exactDatasetTotal, 15692);

  const addy = result.rows.find((r) => r.name === 'Addy');
  const monu = result.rows.find((r) => r.name === 'Monu');
  const arpit = result.rows.find((r) => r.name === 'Arpit');

  assert.equal(addy.totalPayable, 5884.67);
  assert.equal(monu.totalPayable, 5501.67);
  assert.equal(arpit.totalPayable, 4305.67);

  const addyText = buildHinglishExplanationDisplay(addy);
  assert.match(addyText, /Addy, aapka total payable ₹5,884\.67 hai/);
});

test('splits shared_shop bills among selected splitMembers when specified', () => {
  const cycle = {
    id: '2026-11',
    monthLabel: 'November 2026',
    totalRent: 0,
    splitCount: 3,
    members: [
      { id: '1', name: 'Arpit', active: true },
      { id: '2', name: 'Monu', active: true },
      { id: '3', name: 'Addy', active: true },
    ],
    expenses: [
      {
        id: 's1',
        type: 'shared_shop',
        amount: 300,
        note: 'Dinner 2 log',
        splitMembers: ['Arpit', 'Monu'],
        createdAt: '2026-11-10',
      },
      {
        id: 's2',
        type: 'shared_shop',
        amount: 300,
        note: 'Sabhi 3 log',
        createdAt: '2026-11-12',
      },
    ],
    exitPool: { name: '', given: 0, loan: 0, allocations: {} },
    paymentStatus: {},
  };

  const result = calculateSplit(cycle);
  const arpit = result.rows.find((r) => r.name === 'Arpit');
  const monu = result.rows.find((r) => r.name === 'Monu');
  const addy = result.rows.find((r) => r.name === 'Addy');

  assert.equal(arpit.sharedShop, 250); // 150 + 100
  assert.equal(monu.sharedShop, 250);  // 150 + 100
  assert.equal(addy.sharedShop, 100);  // 0 + 100
});

test('deducts paidBy amount from payer final bill when paying out-of-pocket for shared bill', () => {
  const cycle = {
    id: '2026-12',
    monthLabel: 'December 2026',
    totalRent: 12000,
    splitCount: 4,
    members: [
      { id: '1', name: 'Arpit', active: true },
      { id: '2', name: 'Rohit', active: true },
      { id: '3', name: 'Sachin', active: true },
      { id: '4', name: 'Vivek', active: true },
    ],
    expenses: [
      {
        id: 'gas-1',
        type: 'shared_shop',
        amount: 380,
        note: 'Gas Cylinder Refill',
        paidBy: 'Arpit',
        createdAt: '2026-12-06',
      },
    ],
    exitPool: { name: '', given: 0, loan: 0, allocations: {} },
    paymentStatus: {},
  };

  const result = calculateSplit(cycle);
  const arpit = result.rows.find((r) => r.name === 'Arpit');
  const rohit = result.rows.find((r) => r.name === 'Rohit');

  assert.equal(result.totalSharedShop, 380);
  assert.equal(result.totalPaidByMembers, 380);
  assert.equal(result.grossDatasetTotal, 12380);
  assert.equal(result.exactDatasetTotal, 12000);
  assert.equal(result.grandTotalPayable, 12000);

  assert.equal(rohit.sharedShop, 95);
  assert.equal(rohit.paidByCredit, 0);
  assert.equal(rohit.totalPayable, 3095);

  assert.equal(arpit.sharedShop, 95);
  assert.equal(arpit.paidByCredit, 380);
  assert.equal(arpit.totalPayable, 2715); // 3000 rent + 95 gas share - 380 already paid
  assert.equal(arpit.refundCredit, 0);
  assert.match(buildHinglishExplanationDisplay(arpit), /- ₹380\.00 paid by you/);

  const waText = buildWhatsAppSummary(cycle, result);
  assert.match(waText, /₹380\.00 Paid Direct/);
  assert.match(waText, /\*Arpit\*: ₹2,715\.00 .*\[Paid -₹380\.00\]/);
});

test('calculates refundCredit cleanly when paidBy exceeds member share', () => {
  const cycle = {
    id: '2026-12',
    monthLabel: 'December 2026',
    totalRent: 0,
    splitCount: 2,
    members: [
      { id: '1', name: 'Arpit', active: true },
      { id: '2', name: 'Rohit', active: true },
    ],
    expenses: [
      {
        id: 'gas-2',
        type: 'shared_shop',
        amount: 380,
        note: 'Gas Cylinder Refill',
        paidBy: 'Arpit',
        createdAt: '2026-12-06',
      },
    ],
    exitPool: { name: '', given: 0, loan: 0, allocations: {} },
    paymentStatus: {},
  };

  const result = calculateSplit(cycle);
  const arpit = result.rows.find((r) => r.name === 'Arpit');
  const rohit = result.rows.find((r) => r.name === 'Rohit');

  assert.equal(rohit.totalPayable, 190);
  assert.equal(arpit.totalPayable, 0);
  assert.equal(arpit.netBalance, -190);
  assert.equal(arpit.refundCredit, 190);
  assert.equal(result.grandTotalPayable, 190);
  assert.equal(result.totalPending, 190);
});
