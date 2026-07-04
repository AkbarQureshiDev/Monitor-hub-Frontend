import React from 'react';
import { Loader2 } from 'lucide-react';

// Shadcn UI style spinner component
export const Spinner = ({ 
  size = 'default', 
  className = '', 
  children,
  spinning = false,
  ...props 
}) => {
  const sizeClasses = {
    small: 'h-4 w-4',
    default: 'h-6 w-6', 
    large: 'h-8 w-8'
  };

  // If used as a wrapper (like Antd Spin)
  if (children) {
    return (
      <div className="relative">
        {children}
        {spinning && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm rounded-lg z-10">
            <Loader2 
              className={`animate-spin text-green-500 ${sizeClasses[size]} ${className}`}
              {...props}
            />
          </div>
        )}
      </div>
    );
  }

  // If used as standalone spinner
  return (
    <div className="flex items-center justify-center">
      <Loader2 
        className={`animate-spin text-green-500 ${sizeClasses[size]} ${className}`}
        {...props}
      />
    </div>
  );
};

// Loading component for full page/section loading
export const Loading = ({ 
  size = 'large', 
  text = 'Loading...', 
  className = '' 
}) => {
  return (
    <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
      <Spinner size={size} />
      {text && (
        <p className="text-gray-400 mt-4 text-sm">{text}</p>
      )}
    </div>
  );
};

export default Spinner;