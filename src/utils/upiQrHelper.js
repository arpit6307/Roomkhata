import QRCode from 'qrcode';
import { round2 } from './calculateSplit.js';

export function buildUpiUri({ upiId, payeeName, amount, note }) {
  const pa = encodeURIComponent((upiId || '').trim());
  const pn = encodeURIComponent((payeeName || 'RoomKhata').trim());
  const am = round2(amount).toFixed(2);
  const tn = note ? `&tn=${encodeURIComponent(note)}` : '';
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR${tn}`;
}

export async function generateUpiQrDataUrl({ upiId, payeeName, amount, note }) {
  if (!upiId || !upiId.trim() || round2(amount) <= 0) {
    return null;
  }
  const uri = buildUpiUri({ upiId, payeeName, amount, note });
  return QRCode.toDataURL(uri, {
    width: 240,
    margin: 1,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
}
