import { useEffect, useRef, useState } from 'react';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from './Icons.jsx';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function parseIsoDate(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
  }
  const [y, m, d] = str.split('-').map(Number);
  return { year: y, month: m - 1, day: d };
}

function toIsoDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function CustomDatePicker({ value, onChange, className = '' }) {
  const [open, setOpen] = useState(false);
  const parsed = parseIsoDate(value);
  const [viewYear, setViewYear] = useState(parsed.year);
  const [viewMonth, setViewMonth] = useState(parsed.month);
  const wrapRef = useRef(null);

  useEffect(() => {
    const p = parseIsoDate(value);
    setViewYear(p.year);
    setViewMonth(p.month);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const leadingEmpty = (firstDayOfMonth + 6) % 7; // Monday-first grid
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const today = new Date();
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayLabel = value
    ? new Date(parsed.year, parsed.month, parsed.day).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Pick date';

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div ref={wrapRef} className={`rk-custom-datepicker position-relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`rk-select-trigger w-100 d-flex align-items-center justify-content-between gap-2 ${
          open ? 'open' : ''
        }`}
      >
        <span className="fw-medium tabular-nums">{displayLabel}</span>
        <CalendarIcon size={16} style={{ color: 'var(--rk-brand)' }} />
      </button>

      {open && (
        <div className="rk-calendar-popover shadow-lg">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <button
              type="button"
              className="rk-cal-nav-btn"
              onClick={handlePrevMonth}
              aria-label="Previous month"
            >
              <ChevronLeftIcon size={16} />
            </button>
            <span className="fw-bold small">{monthTitle}</span>
            <button
              type="button"
              className="rk-cal-nav-btn"
              onClick={handleNextMonth}
              aria-label="Next month"
            >
              <ChevronRightIcon size={16} />
            </button>
          </div>

          <div className="rk-cal-grid mb-1">
            {WEEKDAYS.map((w) => (
              <div key={w} className="rk-cal-weekday">
                {w}
              </div>
            ))}
          </div>

          <div className="rk-cal-grid">
            {Array.from({ length: leadingEmpty }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = toIsoDate(viewYear, viewMonth, dayNum);
              const isSelected = iso === value;
              const isToday = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`rk-cal-day ${isSelected ? 'selected' : ''} ${
                    isToday && !isSelected ? 'today' : ''
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top" style={{ borderColor: 'var(--rk-border)' }}>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
              style={{ color: 'var(--rk-mint)' }}
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
            >
              Today
            </button>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-decoration-none rk-muted"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
