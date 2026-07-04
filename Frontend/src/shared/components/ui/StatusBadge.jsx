import React from 'react';
import { motion } from 'framer-motion';

export const StatusBadge = ({ status, text, icon, pulse = false }) => {
  const statusStyles = {
    success: {
      bg: 'bg-green-500/10',
      text: 'text-green-400',
      border: 'border-green-500/30',
      dot: 'bg-green-400'
    },
    warning: {
      bg: 'bg-yellow-500/10',
      text: 'text-yellow-400',
      border: 'border-yellow-500/30',
      dot: 'bg-yellow-400'
    },
    error: {
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/30',
      dot: 'bg-red-400'
    },
    info: {
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/30',
      dot: 'bg-blue-400'
    },
    pending: {
      bg: 'bg-orange-500/10',
      text: 'text-orange-400',
      border: 'border-orange-500/30',
      dot: 'bg-orange-400'
    },
    active: {
      bg: 'bg-green-500/10',
      text: 'text-green-400',
      border: 'border-green-500/30',
      dot: 'bg-green-400'
    },
    inactive: {
      bg: 'bg-gray-500/10',
      text: 'text-gray-400',
      border: 'border-gray-500/30',
      dot: 'bg-gray-400'
    },
    paid: {
      bg: 'bg-green-500/10',
      text: 'text-green-400',
      border: 'border-green-500/30',
      dot: 'bg-green-400'
    },
    unpaid: {
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/30',
      dot: 'bg-red-400'
    },
    completed: {
      bg: 'bg-green-500/10',
      text: 'text-green-400',
      border: 'border-green-500/30',
      dot: 'bg-green-400'
    },
    'in-progress': {
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/30',
      dot: 'bg-blue-400'
    }
  };

  const style = statusStyles[status] || statusStyles.info;

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`
        inline-flex 
        items-center 
        gap-2 
        ${style.bg} 
        ${style.text} 
        border 
        ${style.border} 
        px-3 
        py-1.5 
        rounded-full 
        text-xs 
        font-semibold 
        font-[poppins] 
        uppercase 
        tracking-wide
      `}
    >
      {icon ? (
        icon
      ) : (
        <span className={`w-2 h-2 ${style.dot} rounded-full ${pulse ? 'animate-pulse' : ''}`} />
      )}
      {text || status}
    </motion.span>
  );
};
