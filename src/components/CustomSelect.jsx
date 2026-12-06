import { useEffect, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon, PlusIcon } from './Icons.jsx';

export default function CustomSelect({
  options = [],
  value,
  onChange,
  placeholder = 'Select option',
  footerAction = null,
  compact = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={wrapRef} className={`rk-custom-select position-relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`rk-select-trigger w-100 d-flex align-items-center justify-content-between gap-2 ${
          compact ? 'rk-select-compact' : ''
        } ${open ? 'open' : ''}`}
        aria-expanded={open}
      >
        <span className={`text-truncate ${selected ? 'fw-semibold' : 'rk-muted'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDownIcon
          size={16}
          className="flex-shrink-0 rk-select-chevron"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>

      {open && (
        <div className="rk-select-menu shadow-lg" role="listbox">
          <div className="rk-select-list">
            {options.length === 0 ? (
              <div className="px-3 py-2 small rk-muted text-center">No options available</div>
            ) : (
              options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`rk-select-option w-100 d-flex align-items-center justify-content-between gap-2 ${
                      isSelected ? 'active' : ''
                    }`}
                  >
                    <span className="text-truncate">{opt.label}</span>
                    <span className="d-flex align-items-center gap-1 flex-shrink-0">
                      {opt.badge && (
                        <span className="badge rounded-pill rk-badge-paid" style={{ fontSize: '0.65rem' }}>
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <CheckIcon size={14} style={{ color: 'var(--rk-mint)' }} />}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {footerAction && (
            <div className="rk-select-footer">
              <button
                type="button"
                className="btn btn-sm rk-btn-brand w-100 d-flex align-items-center justify-content-center gap-1"
                onClick={() => {
                  setOpen(false);
                  footerAction.onClick();
                }}
              >
                <PlusIcon size={14} />
                <span>{footerAction.label}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
