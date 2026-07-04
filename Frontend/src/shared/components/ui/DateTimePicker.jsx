import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import moment from 'moment';

/* ── constants ── */
const DAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];
const pad = (n) => String(n).padStart(2, '0');

function getDaysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function getFirstDay(y, m)    { return new Date(y, m, 1).getDay(); }

/* ══════════════════════════════════════════
   Scroll Wheel Column
══════════════════════════════════════════ */
function WheelColumn({ items, value, onChange, label }) {
  const ref = useRef(null);
  const ITEM_H = 40;

  useEffect(() => {
    const idx = items.indexOf(value);
    if (ref.current && idx !== -1) {
      ref.current.scrollTo({ top: idx * ITEM_H, behavior: 'smooth' });
    }
  }, [value, items]);

  const onScroll = useCallback(() => {
    if (!ref.current) return;
    const idx = Math.round(ref.current.scrollTop / ITEM_H);
    const clamped = Math.max(0, Math.min(idx, items.length - 1));
    if (items[clamped] !== value) onChange(items[clamped]);
  }, [items, value, onChange]);

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <span style={{ color: 'rgba(147,197,253,0.5)', fontSize: 10, fontWeight: 700,
        letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: 'Poppins,sans-serif' }}>
        {label}
      </span>
      <div style={{ position: 'relative', width: 52, height: 120,
        background: 'rgba(8,59,117,0.4)', borderRadius: 14,
        border: '1px solid rgba(99,179,237,0.15)', overflow: 'hidden' }}>
        {/* fade masks */}
        <div style={{ position:'absolute', inset:'0 0 auto 0', height: 36, zIndex: 2, pointerEvents:'none',
          background: 'linear-gradient(to bottom, rgba(4,15,40,0.95), transparent)' }} />
        <div style={{ position:'absolute', inset:'auto 0 0 0', height: 36, zIndex: 2, pointerEvents:'none',
          background: 'linear-gradient(to top, rgba(4,15,40,0.95), transparent)' }} />
        {/* selection bar */}
        <div style={{ position:'absolute', top: 40, left: 0, right: 0, height: 40, zIndex: 1, pointerEvents:'none',
          background: 'rgba(59,130,246,0.12)',
          borderTop: '1px solid rgba(99,179,237,0.25)',
          borderBottom: '1px solid rgba(99,179,237,0.25)' }} />
        <div ref={ref} onScroll={onScroll}
          style={{ height: '100%', overflowY: 'scroll', scrollSnapType: 'y mandatory',
            paddingTop: 40, paddingBottom: 40, scrollbarWidth: 'none' }}>
          {items.map((item) => (
            <div key={item} onClick={() => onChange(item)}
              style={{
                height: ITEM_H, display: 'flex', alignItems: 'center', justifyContent: 'center',
                scrollSnapAlign: 'center', cursor: 'pointer', transition: 'all 0.15s ease',
                color: item === value ? '#93c5fd' : 'rgba(148,163,184,0.45)',
                fontWeight: item === value ? 700 : 400,
                fontSize: item === value ? 18 : 13,
                transform: item === value ? 'scale(1.12)' : 'scale(1)',
                fontFamily: 'Poppins, monospace',
                letterSpacing: '0.04em',
                textShadow: item === value ? '0 0 10px rgba(147,197,253,0.7)' : 'none',
              }}>
              {pad(item)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   Digital Time Picker
══════════════════════════════════════════ */
function TimePicker({ hour, minute, onChange }) {
  const hours   = Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: 60 }, (_, i) => i);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, paddingTop: 8 }}>
      {/* digital display */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 4,
        padding: '8px 20px', borderRadius: 16,
        background: 'rgba(8,59,117,0.55)',
        border: '1px solid rgba(99,179,237,0.2)',
        boxShadow: '0 0 24px rgba(59,130,246,0.18), inset 0 1px 0 rgba(255,255,255,0.05)',
      }}>
        <span style={{ fontFamily: 'Poppins, monospace', fontSize: 32, fontWeight: 800,
          letterSpacing: '0.08em', color: '#93c5fd',
          textShadow: '0 0 16px rgba(147,197,253,0.8), 0 0 32px rgba(59,130,246,0.4)' }}>
          {pad(hour)}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 28, fontWeight: 700,
          color: 'rgba(147,197,253,0.35)', animation: 'dtpBlink 1.2s step-end infinite' }}>:</span>
        <span style={{ fontFamily: 'Poppins, monospace', fontSize: 32, fontWeight: 800,
          letterSpacing: '0.08em', color: '#93c5fd',
          textShadow: '0 0 16px rgba(147,197,253,0.8), 0 0 32px rgba(59,130,246,0.4)' }}>
          {pad(minute)}
        </span>
      </div>
      {/* wheels */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <WheelColumn label="Hour"   items={hours}   value={hour}   onChange={(h) => onChange(h, minute)} />
        <div style={{ display:'flex', alignItems:'center', height: 120, marginTop: 20,
          color: 'rgba(147,197,253,0.25)', fontSize: 22, fontWeight: 700 }}>:</div>
        <WheelColumn label="Min"    items={minutes} value={minute} onChange={(m) => onChange(hour, m)} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   Calendar
══════════════════════════════════════════ */
function Calendar({ selected, onSelect }) {
  const today = moment();
  const [viewYear,  setViewYear]  = useState(selected ? selected.year()  : today.year());
  const [viewMonth, setViewMonth] = useState(selected ? selected.month() : today.month());
  const [dir, setDir] = useState(0);

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay    = getFirstDay(viewYear, viewMonth);
  const cells = [...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  function shiftMonth(delta) {
    setDir(delta);
    let m = viewMonth + delta, y = viewYear;
    if (m < 0)  { m = 11; y--; }
    if (m > 11) { m = 0;  y++; }
    setViewMonth(m); setViewYear(y);
  }

  function pickDay(day) {
    if (!day) return;
    const h   = selected ? selected.hour()   : 0;
    const min = selected ? selected.minute() : 0;
    onSelect(moment({ year: viewYear, month: viewMonth, date: day, hour: h, minute: min }));
  }

  const isSel   = (d) => d && selected && selected.date() === d && selected.month() === viewMonth && selected.year() === viewYear;
  const isToday = (d) => d && today.date() === d && today.month() === viewMonth && today.year() === viewYear;

  const slide = {
    enter:  (d) => ({ x: d > 0 ? 32 : -32, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit:   (d) => ({ x: d > 0 ? -32 : 32, opacity: 0 }),
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
        <button onClick={() => shiftMonth(-1)} style={navBtnStyle}>‹</button>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.span key={`${viewYear}-${viewMonth}`} custom={dir}
            variants={slide} initial="enter" animate="center" exit="exit"
            transition={{ duration: 0.18 }}
            style={{ fontFamily: 'Poppins,sans-serif', fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>
            {MONTHS[viewMonth]} {viewYear}
          </motion.span>
        </AnimatePresence>
        <button onClick={() => shiftMonth(1)} style={navBtnStyle}>›</button>
      </div>

      {/* day labels */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
        {DAYS_SHORT.map((d) => (
          <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700,
            letterSpacing: '0.1em', color: 'rgba(148,163,184,0.4)',
            fontFamily: 'Poppins,sans-serif', padding: '2px 0' }}>
            {d}
          </div>
        ))}
      </div>

      {/* cells */}
      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={`${viewYear}-${viewMonth}-grid`} custom={dir}
          variants={slide} initial="enter" animate="center" exit="exit"
          transition={{ duration: 0.18 }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
          {cells.map((day, i) => {
            const sel = isSel(day);
            const tod = isToday(day);
            return (
              <motion.button key={i} onClick={() => pickDay(day)}
                whileHover={day ? { scale: 1.15 } : {}}
                whileTap={day ? { scale: 0.92 } : {}}
                style={{
                  width: '100%', aspectRatio: '1', borderRadius: 10,
                  border: 'none', cursor: day ? 'pointer' : 'default',
                  fontFamily: 'Poppins,sans-serif', fontSize: 12, fontWeight: sel ? 700 : 400,
                  transition: 'all 0.15s ease',
                  background: sel
                    ? 'linear-gradient(135deg, #3b82f6, #1d4ed8)'
                    : tod
                    ? 'rgba(59,130,246,0.15)'
                    : 'transparent',
                  color: sel ? '#fff' : tod ? '#93c5fd' : day ? '#cbd5e1' : 'transparent',
                  boxShadow: sel
                    ? '0 0 14px rgba(59,130,246,0.55), 0 2px 8px rgba(29,78,216,0.4)'
                    : tod
                    ? '0 0 8px rgba(59,130,246,0.3)'
                    : 'none',
                  outline: 'none',
                }}>
                {day || ''}
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ── shared nav button style ── */
const navBtnStyle = {
  width: 28, height: 28, borderRadius: 8, border: '1px solid rgba(99,179,237,0.2)',
  background: 'rgba(59,130,246,0.1)', color: '#93c5fd', cursor: 'pointer',
  fontSize: 18, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
  transition: 'all 0.15s ease',
};

/* ══════════════════════════════════════════
   Main DateTimePicker Component
   Props:
     value        – moment object (controlled, from Ant Form)
     onChange     – (momentObj) => void  (Ant Form onChange)
     showTime     – bool  (show time picker tab)
     format       – string (display format, default 'MMM D, YYYY' or 'YYYY-MM-DD HH:mm')
     placeholder  – string
     disabledDate – (current: moment) => bool
     size         – 'large' | 'default'
     className    – string (applied to trigger wrapper)
══════════════════════════════════════════ */
export function DateTimePicker({
  value,
  onChange,
  showTime = false,
  format,
  placeholder,
  disabledDate,
  size = 'default',
  className = '',
}) {
  const displayFormat = format || (showTime ? 'YYYY-MM-DD HH:mm' : 'MMM D, YYYY');
  const defaultPlaceholder = placeholder || (showTime ? 'Select date & time' : 'Select date');

  const [open, setOpen]       = useState(false);
  const [tab, setTab]         = useState('date');   // 'date' | 'time'
  const [internal, setInternal] = useState(value ? moment(value) : null);
  const containerRef = useRef(null);

  /* sync external value → internal */
  useEffect(() => {
    if (value) setInternal(moment(value));
    else setInternal(null);
  }, [value]);

  /* close on outside click */
  useEffect(() => {
    if (!open) return;
    function handler(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  /* keyboard: Escape closes */
  useEffect(() => {
    if (!open) return;
    function handler(e) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  function handleDateSelect(m) {
    setInternal(m);
    if (!showTime) {
      onChange && onChange(m);
      setTimeout(() => setOpen(false), 180);
    } else {
      setTab('time');
    }
  }

  function handleTimeChange(h, min) {
    const next = internal ? internal.clone() : moment();
    next.hour(h); next.minute(min);
    setInternal(next);
  }

  function handleNow() {
    const now = moment();
    setInternal(now);
    onChange && onChange(now);
    setTimeout(() => setOpen(false), 180);
  }

  function handleConfirm() {
    if (internal) {
      onChange && onChange(internal);
    }
    setOpen(false);
  }

  function handleClear(e) {
    e.stopPropagation();
    setInternal(null);
    onChange && onChange(null);
  }

  const triggerH = size === 'large' ? 48 : 40;
  const displayVal = internal ? internal.format(displayFormat) : '';

  return (
    <div ref={containerRef} className={className}
      style={{ position: 'relative', width: '100%', fontFamily: 'Poppins,sans-serif' }}>

      {/* ── Trigger Input ── */}
      <div
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { setOpen((o) => !o); setTab('date'); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); } }}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          height: triggerH, padding: '0 14px',
          borderRadius: 12, cursor: 'pointer',
          background: open ? 'rgba(8,59,117,0.55)' : 'rgba(8,59,117,0.3)',
          border: `1px solid ${open ? 'rgba(99,179,237,0.5)' : 'rgba(99,179,237,0.18)'}`,
          boxShadow: 'none',
          transition: 'all 0.2s ease',
          outline: 'none',
        }}>
        {/* calendar icon */}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke={open ? '#93c5fd' : 'rgba(148,163,184,0.6)'} strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, transition: 'stroke 0.2s' }}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <span style={{
          flex: 1, fontSize: 14, fontWeight: displayVal ? 500 : 400,
          color: displayVal ? '#e2e8f0' : 'rgba(148,163,184,0.45)',
          letterSpacing: '0.01em',
        }}>
          {displayVal || defaultPlaceholder}
        </span>
        {/* clear btn */}
        {internal && (
          <span onClick={handleClear}
            style={{ color: 'rgba(148,163,184,0.5)', fontSize: 16, lineHeight: 1,
              cursor: 'pointer', transition: 'color 0.15s' }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#f87171'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(148,163,184,0.5)'}>
            ×
          </span>
        )}
        {/* chevron */}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="rgba(148,163,184,0.4)" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>

      {/* ── Dropdown Panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Date time picker"
            initial={{ opacity: 0, scale: 0.95, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute', bottom: 'calc(100% + 8px)', left: 0, zIndex: 9999,
              width: showTime ? 320 : 280,
              borderRadius: 20,
              background: 'linear-gradient(145deg, rgba(5,18,50,0.97) 0%, rgba(8,30,80,0.97) 100%)',
              border: '1px solid rgba(99,179,237,0.18)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)',
              backdropFilter: 'blur(24px)',
              overflow: 'hidden',
            }}>

            {/* tab bar (only when showTime) */}
            {showTime && (
              <div style={{ display: 'flex', borderBottom: '1px solid rgba(99,179,237,0.1)' }}>
                {['date', 'time'].map((t) => (
                  <button key={t} onClick={() => setTab(t)}
                    style={{
                      flex: 1, padding: '12px 0', border: 'none', cursor: 'pointer',
                      background: 'transparent', fontFamily: 'Poppins,sans-serif',
                      fontSize: 12, fontWeight: 600, letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: tab === t ? '#93c5fd' : 'rgba(148,163,184,0.4)',
                      borderBottom: tab === t ? '2px solid #3b82f6' : '2px solid transparent',
                      transition: 'all 0.2s ease',
                    }}>
                    {t === 'date' ? '📅 Date' : '🕐 Time'}
                  </button>
                ))}
              </div>
            )}

            {/* panel body */}
            <div style={{ padding: '16px 16px 12px' }}>
              <AnimatePresence mode="wait">
                {tab === 'date' ? (
                  <motion.div key="cal"
                    initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.15 }}>
                    <Calendar selected={internal} onSelect={handleDateSelect} />
                  </motion.div>
                ) : (
                  <motion.div key="time"
                    initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.15 }}>
                    <TimePicker
                      hour={internal ? internal.hour() : 0}
                      minute={internal ? internal.minute() : 0}
                      onChange={handleTimeChange}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* footer buttons */}
            <div style={{
              display: 'flex', gap: 8, padding: '10px 16px 14px',
              borderTop: '1px solid rgba(99,179,237,0.08)',
            }}>
              <button onClick={handleNow} style={footerBtnStyle('ghost')}>
                ⚡ Now
              </button>
              <button onClick={handleConfirm} style={footerBtnStyle('primary')}>
                ✓ Confirm
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* blink keyframe injected once */}
      <style>{`
        @keyframes dtpBlink { 0%,100%{opacity:1} 50%{opacity:0.2} }
        ::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}

function footerBtnStyle(variant) {
  const base = {
    flex: 1, padding: '9px 0', borderRadius: 12, border: 'none',
    cursor: 'pointer', fontFamily: 'Poppins,sans-serif',
    fontSize: 12, fontWeight: 700, letterSpacing: '0.06em',
    transition: 'all 0.18s ease',
  };
  if (variant === 'primary') return {
    ...base,
    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    color: '#fff',
    boxShadow: '0 4px 14px rgba(59,130,246,0.4)',
  };
  return {
    ...base,
    background: 'rgba(99,179,237,0.08)',
    color: '#93c5fd',
    border: '1px solid rgba(99,179,237,0.2)',
  };
}

export default DateTimePicker;
