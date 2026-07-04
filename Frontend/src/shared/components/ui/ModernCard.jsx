import React from 'react';
import { motion } from 'framer-motion';

export const ModernCard = ({ 
  children, 
  className = '', 
  hover = true,
  gradient = false,
  onClick,
  delay = 0
}) => {
  const baseClasses = `
    bg-gradient-to-br from-gray-800/60 to-gray-900/80 
    backdrop-blur-xl 
    border border-gray-700/50 
    rounded-2xl 
    shadow-xl 
    transition-all 
    duration-300
    ${hover ? 'hover:border-green-500/30 hover:shadow-2xl hover:shadow-green-500/10' : ''}
    ${gradient ? 'bg-gradient-to-br from-gray-800/80 to-gray-900/90' : ''}
    ${className}
  `;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={hover ? { y: -4, transition: { duration: 0.2 } } : {}}
      className={baseClasses}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
};

export const ModernCardHeader = ({ title, subtitle, icon, action }) => {
  return (
    <div className="flex items-center justify-between p-6 border-b border-gray-700/50">
      <div className="flex items-center gap-4">
        {icon && (
          <div className="p-3 bg-gradient-to-br from-green-500/20 to-emerald-600/20 rounded-xl">
            {icon}
          </div>
        )}
        <div>
          <h3 className="text-xl font-bold text-white font-[poppins]">{title}</h3>
          {subtitle && (
            <p className="text-sm text-gray-400 mt-1">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};

export const ModernCardBody = ({ children, className = '' }) => {
  return (
    <div className={`p-6 ${className}`}>
      {children}
    </div>
  );
};
