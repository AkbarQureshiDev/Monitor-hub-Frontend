import React from 'react';
import { Input } from 'antd';
import { MdSearch } from 'react-icons/md';

export const SearchBar = ({ 
  placeholder = 'Search...', 
  value, 
  onChange,
  className = '' 
}) => {
  return (
    <Input
      prefix={<MdSearch className="text-gray-400 w-5 h-5" />}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      size="large"
      className={`
        !bg-gray-800/50 
        !border-gray-700/50 
        hover:!border-green-500/50 
        focus:!border-green-500 
        !text-white 
        !rounded-xl 
        !py-3
        placeholder:!text-gray-500
        transition-all 
        duration-300
        ${className}
      `}
    />
  );
};
