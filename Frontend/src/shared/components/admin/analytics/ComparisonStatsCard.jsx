import React from 'react';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import { FaArrowUp, FaArrowDown } from 'react-icons/fa';

export const ComparisonStatsCard = ({ 
  title, 
  weeklyValue, 
  monthlyValue, 
  icon,
  color = 'blue'
}) => {
  const difference = monthlyValue - weeklyValue;
  const percentageChange = weeklyValue > 0 ? ((difference / weeklyValue) * 100).toFixed(1) : 0;
  const isPositive = difference >= 0;

  const colorConfigs = {
    blue:   { text: 'text-blue-400', border: 'border-blue-500/30' },
    green:  { text: 'text-[#DAF4E9]', border: 'border-[#DAF4E9]/30' },
    purple: { text: 'text-purple-400', border: 'border-purple-500/30' },
    yellow: { text: 'text-[#FFAF3F]', border: 'border-[#FFAF3F]/30' },
    indigo: { text: 'text-[#DAF4E9]', border: 'border-[#DAF4E9]/30' },
  };

  const config = colorConfigs[color] || colorConfigs.blue;

  // Use unified color as requested
  const iconColor = '#DAF4E9';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      transition={{ duration: 0.5 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-6 shadow-[0_10px_30px_rgba(215,108,30,0.2)] hover:shadow-[0_15px_40px_rgba(215,108,30,0.4)] transition-all duration-300 group overflow-hidden relative"
    >
      <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-[#D76C1E]/10 blur-2xl rounded-full group-hover:bg-[#D76C1E]/20 transition-all pointer-events-none" />
      <div className="flex items-center justify-between mb-6">
        <h4 className="text-white font-bold text-lg tracking-tight group-hover:text-[#DAF4E9] transition-colors">{title}</h4>
        <div 
          className="text-4xl opacity-80 group-hover:opacity-100 transform group-hover:scale-110 transition-all duration-300 flex items-center justify-center"
          style={{ color: iconColor }}
        >
          {icon}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-black/20 rounded-xl p-4 border border-white/5 group-hover:border-white/10 transition-all">
          <p className="text-[#DAF4E9]/40 text-[10px] font-bold uppercase tracking-widest mb-1">This Week</p>
          <p className="text-white text-3xl font-extrabold tracking-tighter">
            <CountUp end={weeklyValue} duration={2} separator="," />
          </p>
        </div>
        <div className="bg-black/20 rounded-xl p-4 border border-white/5 group-hover:border-white/10 transition-all">
          <p className="text-[#DAF4E9]/40 text-[10px] font-bold uppercase tracking-widest mb-1">This Month</p>
          <p className="text-white text-3xl font-extrabold tracking-tighter">
            <CountUp end={monthlyValue} duration={2} separator="," />
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-6 border-t border-white/10">
        <span className="text-[#DAF4E9]/40 text-xs font-bold uppercase tracking-widest">Growth Rate</span>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${isPositive ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>
          {isPositive ? <FaArrowUp className="text-[10px]" /> : <FaArrowDown className="text-[10px]" />}
          <span>{Math.abs(percentageChange)}%</span>
        </div>
      </div>
    </motion.div>
  );
};
