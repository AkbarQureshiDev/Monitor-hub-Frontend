import React from 'react';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';

export const StatCard = ({ 
  title, 
  value, 
  icon, 
  color = 'blue', 
  trend, 
  trendValue,
  prefix = '',
  suffix = '',
  decimals = 0,
  delay = 0
}) => {
  // Unified glass theme as requested
  const iconColor = '#DAF4E9';
  const borderStyle = 'border-white/20';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.02, y: -5, boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}
      className="bg-[#1A2E26]/80 backdrop-blur-3xl rounded-3xl border border-[#DAF4E9]/20 p-7 shadow-2xl transition-all relative overflow-hidden group"
    >
      <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <p className="text-[#DAF4E9]/60 text-xs font-bold uppercase tracking-wider mb-2">{title}</p>
          <div className="text-[#DAF4E9] text-4xl font-extrabold tracking-tight">
            <CountUp 
              end={value} 
              duration={2.5}
              prefix={prefix}
              suffix={suffix}
              decimals={decimals}
              separator=","
            />
          </div>
        </div>
        <div className={`text-5xl opacity-30 group-hover:opacity-60 transition-opacity duration-300 transform group-hover:scale-110 transition-transform flex items-center justify-center`} style={{ color: iconColor }}>
          {icon}
        </div>
      </div>
      
      {trend && (
        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[#DAF4E9]/10">
          <div className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${trend === 'up' ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>
            {trend === 'up' ? '↑' : '↓'} {trendValue}%
          </div>
          <span className="text-[#DAF4E9]/40 text-xs font-medium">vs last period</span>
        </div>
      )}
    </motion.div>
  );
};
