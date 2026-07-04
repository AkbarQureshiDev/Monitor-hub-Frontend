import React from 'react';
import { motion } from 'framer-motion';
import { Progress } from '@mantine/core';

export const ProgressIndicator = ({ 
  title, 
  value, 
  total, 
  color = 'blue', 
  icon,
  subtitle 
}) => {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;

  const colorMap = {
    blue: '#3b82f6',
    green: '#10b981',
    yellow: '#f59e0b',
    red: '#ef4444',
    purple: '#8b5cf6',
    cyan: '#06b6d4',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-xl rounded-xl border border-white/10 p-5 shadow-lg"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          {icon && <div className="text-2xl">{icon}</div>}
          <div>
            <h4 className="text-white font-semibold">{title}</h4>
            {subtitle && <p className="text-gray-400 text-xs mt-1">{subtitle}</p>}
          </div>
        </div>
        <div className="text-right">
          <p className="text-white text-2xl font-bold">{percentage}%</p>
          <p className="text-gray-400 text-xs">{value} / {total}</p>
        </div>
      </div>
      <Progress 
        value={percentage} 
        color={colorMap[color]}
        size="lg"
        radius="xl"
        animated
        className="mt-2"
      />
    </motion.div>
  );
};
