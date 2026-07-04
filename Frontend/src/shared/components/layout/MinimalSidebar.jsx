import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tooltip } from '@mantine/core';

/* ─────────────────────────────────────────────
   Shared sidebar used by both Admin & Employee
───────────────────────────────────────────── */
export function MinimalSidebar({
  items = [],
  currentKey,
  onNavigate,
  userName = 'User',
  userRole = '',
  onLogout,
  logoShort = 'MH',
}) {
  const [hoveredKey, setHoveredKey] = useState(null);

  const initial  = userName.charAt(0).toUpperCase();
  const roleLabel = userRole
    ? userRole.charAt(0).toUpperCase() + userRole.slice(1)
    : '';

  return (
    <aside
      style={{
        width: 72,
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        background: '#0F1715',
        borderRight: '1px solid rgba(218,244,233,0.1)',
        boxShadow: '4px 0 24px rgba(0,0,0,0.5)',
      }}
    >
      {/* ── Logo ── */}
      <div style={{
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderBottom: '1px solid rgba(218,244,233,0.1)',
        flexShrink: 0,
      }}>
        <motion.div
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #17493E 0%, #0F1715 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(23,73,62,0.45)',
            cursor: 'default',
          }}
        >
          <span style={{
            color: '#fff',
            fontWeight: 800,
            fontSize: 14,
            fontFamily: 'Poppins, sans-serif',
            letterSpacing: '0.04em',
          }}>
            {logoShort}
          </span>
        </motion.div>
      </div>

      {/* ── Nav Items ── */}
      <nav style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '12px 0',
        gap: 4,
        overflowY: 'auto',
        scrollbarWidth: 'none',
      }}>
        {items.map((item) => {
          const active = currentKey === item.key;
          return (
            <Tooltip
              key={item.key}
              label={item.label}
              position="right"
              transitionProps={{ duration: 120 }}
              styles={{
                tooltip: {
                  background: 'rgba(23,73,62,0.98)',
                  border: '1px solid rgba(218,244,233,0.2)',
                  color: '#DAF4E9',
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 12,
                  fontWeight: 600,
                  borderRadius: 8,
                  padding: '5px 10px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                },
              }}
            >
              <motion.button
                onClick={() => onNavigate(item.key, item.path)}
                onHoverStart={() => setHoveredKey(item.key)}
                onHoverEnd={() => setHoveredKey(null)}
                whileTap={{ scale: 0.92 }}
                aria-label={item.label}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  transition: 'background 0.2s ease, box-shadow 0.2s ease',
                  background: active
                    ? 'linear-gradient(135deg, #17493E 0%, #2a554a 100%)'
                    : hoveredKey === item.key
                    ? 'rgba(218,244,233,0.08)'
                    : 'transparent',
                  boxShadow: active
                    ? '0 4px 16px rgba(23,73,62,0.5)'
                    : 'none',
                  color: active
                    ? '#fff'
                    : hoveredKey === item.key
                    ? '#DAF4E9'
                    : 'rgba(218,244,233,0.4)',
                }}
              >
                {/* active left indicator */}
                {active && (
                  <motion.div
                    layoutId="activeIndicator"
                    style={{
                      position: 'absolute',
                      left: -12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 3,
                      height: 24,
                      borderRadius: 2,
                      background: '#DAF4E9',
                      boxShadow: '0 0 10px rgba(218,244,233,0.6)',
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span style={{ fontSize: 18, display: 'flex', alignItems: 'center' }}>
                  {item.icon}
                </span>
              </motion.button>
            </Tooltip>
          );
        })}
      </nav>

      {/* ── Bottom: Avatar + Logout ── */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '12px 0 16px',
        gap: 6,
        borderTop: '1px solid rgba(218,244,233,0.1)',
        flexShrink: 0,
      }}>
        {/* Avatar */}
        <Tooltip
          label={
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{userName}</div>
              {roleLabel && (
                <div style={{ fontSize: 10, opacity: 0.6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {roleLabel}
                </div>
              )}
            </div>
          }
          position="right"
          transitionProps={{ duration: 120 }}
          styles={{
            tooltip: {
              background: 'rgba(23,73,62,0.98)',
              border: '1px solid rgba(218,244,233,0.2)',
              color: '#DAF4E9',
              fontFamily: 'Poppins, sans-serif',
              borderRadius: 8,
              padding: '6px 12px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            },
          }}
        >
          <motion.div
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #17493E 0%, #2a554a 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'default',
              boxShadow: '0 2px 10px rgba(23,73,62,0.35)',
              border: '1.5px solid rgba(218,244,233,0.2)',
            }}
          >
            <span style={{
              color: '#fff',
              fontWeight: 800,
              fontSize: 15,
              fontFamily: 'Poppins, sans-serif',
            }}>
              {initial}
            </span>
          </motion.div>
        </Tooltip>

        {/* Logout */}
        <Tooltip
          label="Logout"
          position="right"
          transitionProps={{ duration: 120 }}
          styles={{
            tooltip: {
              background: 'rgba(15,23,21,0.98)',
              border: '1px solid rgba(251,89,11,0.3)',
              color: '#ffd0b8',
              fontFamily: 'Poppins, sans-serif',
              fontSize: 12,
              fontWeight: 600,
              borderRadius: 8,
              padding: '5px 10px',
            },
          }}
        >
          <motion.button
            onClick={onLogout}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            aria-label="Logout"
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              color: 'rgba(251,89,11,0.6)',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(251,89,11,0.12)';
              e.currentTarget.style.color = '#FB590B';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'rgba(251,89,11,0.6)';
            }}
          >
            {/* logout icon */}
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </motion.button>
        </Tooltip>
      </div>
    </aside>
  );
}
