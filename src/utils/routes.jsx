import {
  DashboardIcon,
  LedgerIcon,
  PdfIcon,
  PoolIcon,
  ShieldIcon,
  ShopIcon,
  TrendIcon,
  WalletIcon,
} from '../components/Icons.jsx';

export const APP_ROUTES = [
  { path: '/dashboard', label: 'Dashboard', section: 'main', icon: <DashboardIcon size={18} /> },
  { path: '/expenses', label: 'Add Expense', section: 'main', icon: <ShopIcon size={18} /> },
  { path: '/my-expenses', label: 'My Expenses', section: 'main', icon: <WalletIcon size={18} /> },
  { path: '/exit-pool', label: 'Exit Pool', section: 'main', icon: <PoolIcon size={18} /> },
  { path: '/settlements', label: 'Settlements', section: 'main', icon: <LedgerIcon size={18} /> },
  { path: '/pdf-studio', label: 'PDF & UPI Slips', section: 'tools', icon: <PdfIcon size={18} /> },
  { path: '/analytics', label: 'Trends & Logs', section: 'tools', icon: <TrendIcon size={18} /> },
  { path: '/admin-hub', label: 'Admin Hub', section: 'tools', icon: <ShieldIcon size={18} />, adminOnly: true },
];
