import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { message } from 'antd';
import { MdCheckCircle, MdAccessTime, MdCalendarToday } from 'react-icons/md';
import { api, authHeader } from '../../shared/utils/api';

export default function AttendanceMark({ token, compact = false }) {
  const [marked, setMarked]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [record, setRecord]   = useState(null);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  useEffect(() => {
    fetchStatus();
  }, [token]);

  async function fetchStatus() {
    try {
      setChecking(true);
      const res = await api.get('/api/attendance/today-status', authHeader(token));
      setMarked(res.data.marked);
      setRecord(res.data.attendance);
    } catch {
      // silent
    } finally {
      setChecking(false);
    }
  }

  async function handleMark() {
    try {
      setLoading(true);
      const res = await api.post('/api/attendance/mark', {}, authHeader(token));
      setMarked(true);
      setRecord(res.data.attendance);
      message.success('Attendance marked for today!');
    } catch (err) {
      const msg = err.response?.data?.message;
      if (msg === 'Attendance already marked for today.') {
        setMarked(true);
        setRecord(err.response.data.attendance);
        message.info('Already marked for today.');
      } else {
        message.error(msg || 'Failed to mark attendance.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Page Header — only shown when not embedded in home */}
      {!compact && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#17493E,#071915)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(218,244,233,0.2)' }}>
            <MdCalendarToday style={{ fontSize: 22, color: '#DAF4E9' }} />
          </div>
          <div>
            <h1 style={{ color: '#fff', fontWeight: 800, fontSize: 26, fontFamily: 'Poppins,sans-serif', margin: 0 }}>Daily Attendance</h1>
            <p style={{ color: 'rgba(148,163,184,0.6)', fontSize: 13, fontFamily: 'Poppins,sans-serif', margin: 0 }}>Mark your attendance for today</p>
          </div>
        </div>
      )}

    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{
        background: 'rgba(255, 255, 255, 0.05)',
        border: `1px solid ${marked ? 'rgba(218, 244, 233, 0.3)' : 'rgba(255, 255, 255, 0.1)'}`,
        borderRadius: 24,
        padding: '28px 32px',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
        transition: 'all 0.4s ease',
        maxWidth: 480,
      }}>
      {/* date subtitle */}
      <p style={{ color: 'rgba(148,163,184,0.6)', fontSize: 12, fontFamily: 'Poppins,sans-serif', margin: '0 0 16px' }}>
        {today}
      </p>

      {/* status */}
      {checking ? (
        <div style={{ textAlign: 'center', padding: '16px 0', color: 'rgba(148,163,184,0.5)', fontSize: 13 }}>
          Checking status...
        </div>
      ) : marked ? (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            padding: '16px 0',
          }}>
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}>
            <MdCheckCircle style={{ fontSize: 52, color: '#34d399' }} />
          </motion.div>
          <p style={{ color: '#34d399', fontWeight: 700, fontSize: 15, fontFamily: 'Poppins,sans-serif', margin: 0 }}>
            Present Today ✓
          </p>
          {record?.loginTime && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(218, 244, 233, 0.05)', borderRadius: 10, padding: '6px 14px',
              border: '1px solid rgba(218, 244, 233, 0.1)',
            }}>
              <MdAccessTime style={{ color: '#34d399', fontSize: 14 }} />
              <span style={{ color: '#34d399', fontSize: 12, fontFamily: 'Poppins,sans-serif' }}>
                Marked at {new Date(record.loginTime).toLocaleTimeString()}
              </span>
            </div>
          )}
        </motion.div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '8px 0' }}>
          <p style={{ color: 'rgba(148,163,184,0.7)', fontSize: 13, fontFamily: 'Poppins,sans-serif',
            textAlign: 'center', margin: 0 }}>
            You haven't marked your attendance yet today.
          </p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleMark}
            disabled={loading}
            style={{
              padding: '12px 36px', borderRadius: 14, cursor: loading ? 'wait' : 'pointer',
              background: 'linear-gradient(135deg, #203A31 0%, #17493E 100%)',
              color: '#DAF4E9', fontWeight: 800, fontSize: 14, fontFamily: 'Poppins,sans-serif',
              boxShadow: '0 8px 20px rgba(22,65,55,0.3)',
              border: '1px solid rgba(218,244,233,0.2)',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.3s ease',
            }}>
            {loading ? 'Marking...' : '✓ Mark Attendance'}
          </motion.button>
        </div>
      )}
    </motion.div>
    </div>
  );
}
