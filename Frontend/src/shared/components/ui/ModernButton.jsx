import React from 'react';
import { Button } from 'antd';
import { motion } from 'framer-motion';

export const ModernButton = ({ 
  children, 
  variant = 'primary', 
  icon, 
  onClick,
  loading,
  disabled,
  size = 'default',
  className = '',
  ...props 
}) => {
  const variants = {
    primary: `
      !bg-gradient-to-r from-green-500 to-emerald-600 
      hover:from-green-600 hover:to-emerald-700 
      !text-white 
      !border-0 
      !shadow-lg !shadow-green-500/30 
      hover:!shadow-green-500/50
    `,
    secondary: `
      !bg-gradient-to-r from-gray-700 to-gray-800 
      hover:from-gray-600 hover:to-gray-700 
      !text-white 
      !border-0 
      !shadow-lg !shadow-gray-500/20
    `,
    danger: `
      !bg-gradient-to-r from-red-500 to-red-600 
      hover:from-red-600 hover:to-red-700 
      !text-white 
      !border-0 
      !shadow-lg !shadow-red-500/30 
      hover:!shadow-red-500/50
    `,
    warning: `
      !bg-gradient-to-r from-yellow-500 to-yellow-600 
      hover:from-yellow-600 hover:to-yellow-700 
      !text-white 
      !border-0 
      !shadow-lg !shadow-yellow-500/30 
      hover:!shadow-yellow-500/50
    `,
    outline: `
      !bg-transparent 
      !border-2 !border-green-500/50 
      hover:!border-green-500 
      !text-green-400 
      hover:!text-green-300 
      hover:!bg-green-500/10
    `,
    ghost: `
      !bg-gray-700/30 
      hover:!bg-gray-600/40 
      !text-gray-300 
      hover:!text-white 
      !border !border-gray-600/50 
      hover:!border-gray-500/50
    `
  };

  const sizeClasses = {
    small: '!px-4 !py-2 !h-9 text-sm',
    default: '!px-6 !py-3 !h-11',
    large: '!px-8 !py-4 !h-12 text-base'
  };

  return (
    <motion.div
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      className="inline-block"
    >
      <Button
        onClick={onClick}
        loading={loading}
        disabled={disabled}
        icon={icon}
        className={`
          ${variants[variant]}
          ${sizeClasses[size]}
          !font-semibold 
          font-[poppins] 
          !rounded-xl 
          transition-all 
          duration-300 
          flex 
          items-center 
          gap-2
          ${className}
        `}
        {...props}
      >
        {children}
      </Button>
    </motion.div>
  );
};
