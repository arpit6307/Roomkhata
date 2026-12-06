import { CloseIcon, PersonalIcon, PoolIcon, RentIcon, ShopIcon, WalletIcon } from './Icons.jsx';

export default function RadialQuickMenu({ open, onClose, onPickAction, isAdmin }) {
  if (!open) return null;

  return (
    <>
      <div className="rk-radial-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="rk-radial-menu" role="menu" aria-label="Quick Add Menu">
        <button
          type="button"
          className="rk-radial-action rk-edge-cyan"
          onClick={() => {
            onClose();
            onPickAction('/my-expenses', null);
          }}
        >
          <span className="d-flex align-items-center gap-2">
            <WalletIcon size={18} className="rk-text-cyan" />
            <span>My Personal Kharcha</span>
          </span>
          <span className="rk-badge-paid">PRIVATE</span>
        </button>

        <button
          type="button"
          className="rk-radial-action rk-edge-gold"
          onClick={() => {
            onClose();
            onPickAction('/expenses', isAdmin ? 'rent' : 'shop');
          }}
        >
          <span className="d-flex align-items-center gap-2">
            {isAdmin ? <RentIcon size={18} className="rk-text-crimson" /> : <ShopIcon size={18} className="rk-text-gold" />}
            <span>{isAdmin ? 'Rent & Shared Shop' : 'Shared Shop Expense'}</span>
          </span>
          <span className="rk-badge-gold">+ ADD</span>
        </button>

        <button
          type="button"
          className="rk-radial-action rk-edge-crimson"
          onClick={() => {
            onClose();
            onPickAction('/expenses', 'personal');
          }}
        >
          <span className="d-flex align-items-center gap-2">
            <PersonalIcon size={18} className="rk-text-alarm" />
            <span>Personal Udhaar</span>
          </span>
          <span className="rk-badge-gold">+ ENTRY</span>
        </button>

        <button
          type="button"
          className="rk-radial-action rk-edge-cyan"
          onClick={() => {
            onClose();
            onPickAction('/exit-pool', null);
          }}
        >
          <span className="d-flex align-items-center gap-2">
            <PoolIcon size={18} className="rk-text-cyan" />
            <span>Exit Pool Console</span>
          </span>
          <span className="rk-badge-paid">POOL</span>
        </button>

        <button
          type="button"
          className="btn rk-btn-hud-outline btn-sm px-4 d-flex align-items-center gap-2 mt-1"
          onClick={onClose}
        >
          <CloseIcon size={15} />
          <span>Close Radial</span>
        </button>
      </div>
    </>
  );
}
