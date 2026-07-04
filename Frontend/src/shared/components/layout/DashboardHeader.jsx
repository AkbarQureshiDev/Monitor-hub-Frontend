import React from 'react';
import { motion } from 'framer-motion';

/* ─────────────────────────────────────────────
   Shared top header bar for Admin & Employee
   Props:
     title      – current page label
     subtitle   – optional small text below title
     actions    – React node (buttons, badges etc.)
     icon       – optional icon next to title
───────────────────────────────────────────── */
export function DashboardHeader({ title, subtitle, actions, icon }) {
  return (
    <header style={{
      height: 64,
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 28px',
      background: 'rgba(15,23,21,0.98)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(218,244,233,0.1)',
      boxShadow: '0 1px 0 rgba(218,244,233,0.05), 0 4px 24px rgba(0,0,0,0.3)',
      position: 'sticky',
      top: 0,
      zIndex: 40,
    }}>
      {/* Left: icon + title */}
      <motion.div
        key={title}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.22 }}
        style={{ display: 'flex', alignItems: 'center', gap: 12 }}
      >
        {icon && (
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'rgba(23,73,62,0.3)',
            border: '1px solid rgba(218,244,233,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#DAF4E9',
            fontSize: 17,
            flexShrink: 0,
          }}>
            {icon}
          </div>
        )}
        <div>
          <h2 style={{
            color: '#f1f5f9',
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 700,
            fontSize: 17,
            margin: 0,
            lineHeight: 1.2,
            letterSpacing: '0.01em',
          }}>
            {title}
          </h2>
          {subtitle && (
            <p style={{
              color: 'rgba(148,163,184,0.5)',
              fontFamily: 'Poppins, sans-serif',
              fontSize: 11,
              margin: 0,
              marginTop: 1,
              letterSpacing: '0.02em',
            }}>
              {subtitle}
            </p>
          )}
        </div>
      </motion.div>

      {/* Right: actions slot */}
      {actions && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {actions}
        </div>
      )}
    </header>
  );
}
