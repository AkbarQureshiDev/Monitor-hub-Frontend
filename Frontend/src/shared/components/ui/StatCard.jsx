import React from 'react';
import { motion } from 'framer-motion';

export const StatCard = ({ 
  title, 
  value, 
  icon, 
  trend, 
  trendValue,
  color = 'green',
  delay = 0,
  subtitle
}) => {
  const colorClasses = {
    green: {
      bg: 'from-green-500/20 to-emerald-600/20',
      icon: 'text-green-400',
      border: 'border-green-500/30',
      glow: 'shadow-green-500/20'
    },
    blue: {
      bg: 'from-blue-500/20 to-blue-600/20',
      icon: 'text-blue-400',
      border: 'border-blue-500/30',
      glow: 'shadow-blue-500/20'
    },
    purple: {
      bg: 'from-purple-500/20 to-purple-600/20',
      icon: 'text-purple-400',
      border: 'border-purple-500/30',
      glow: 'shadow-purple-500/20'
    },
    orange: {
      bg: 'from-orange-500/20 to-orange-600/20',
      icon: 'text-orange-400',
      border: 'border-orange-500/30',
      glow: 'shadow-orange-500/20'
    },
    red: {
      bg: 'from-red-500/20 to-red-600/20',
      icon: 'text-red-400',
      border: 'border-red-500/30',
      glow: 'shadow-red-500/20'
    },
    yellow: {
      bg: 'from-yellow-500/20 to-yellow-600/20',
      icon: 'text-yellow-400',
      border: 'border-yellow-500/30',
      glow: 'shadow-yellow-500/20'
    },
    cyan: {
      bg: 'from-cyan-500/20 to-cyan-600/20',
      icon: 'text-cyan-400',
      border: 'border-cyan-500/30',
      glow: 'shadow-cyan-500/20'
    },
    indigo: {
      bg: 'from-indigo-500/20 to-indigo-600/20',
      icon: 'text-indigo-400',
      border: 'border-indigo-500/30',
      glow: 'shadow-indigo-500/20'
    }
  };

  const colors = colorClasses[color] || colorClasses.green;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ y: -4, scale: 1.02 }}
      className={`
        bg-gradient-to-br from-gray-800/60 to-gray-900/80 
        backdrop-blur-xl 
        border ${colors.border}
        rounded-2xl 
        p-6 
        shadow-xl 
        hover:shadow-2xl 
        hover:${colors.glow}
        transition-all 
        duration-300
        group
        cursor-pointer
      `}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-gray-400 text-sm font-medium mb-2 uppercase tracking-wide">
            {title}
          </p>
          <motion.h3 
            className="text-4xl font-bold text-white font-[poppins] mb-1"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: delay + 0.2 }}
          >
            {value}
          </motion.h3>
          {subtitle && (
            <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
          )}
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${
              trend === 'up' ? 'text-green-400' : 'text-red-400'
            }`}>
              <span>{trend === 'up' ? '↑' : '↓'}</span>
              <span className="font-semibold">{trendValue}</span>
            </div>
          )}
        </div>
        <div className={`p-4 bg-gradient-to-br ${colors.bg} rounded-xl group-hover:scale-110 transition-transform duration-300`}>
          <div className={`w-8 h-8 ${colors.icon} flex items-center justify-center text-2xl`}>
            {icon}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
