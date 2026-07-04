import React from 'react';
import { motion } from 'framer-motion';
import { FaTrophy, FaMedal, FaAward } from 'react-icons/fa';

export const TopPerformersCard = ({ performers, title = "Top Performers" }) => {
  const getMedalIcon = (rank) => {
    switch (rank) {
      case 1:
        return <FaTrophy className="text-yellow-400 text-2xl" />;
      case 2:
        return <FaMedal className="text-gray-300 text-2xl" />;
      case 3:
        return <FaMedal className="text-orange-400 text-2xl" />;
      default:
        return <FaAward className="text-blue-400 text-xl" />;
    }
  };

  const getRankBadge = (rank) => {
    const colors = {
      1: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
      2: 'bg-gray-400/20 text-gray-300 border-gray-400/50',
      3: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
    };
    return colors[rank] || 'bg-blue-500/20 text-blue-400 border-blue-500/50';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-xl rounded-2xl border border-white/10 p-6 shadow-xl"
    >
      <h3 className="text-white text-xl font-bold mb-6">{title}</h3>
      <div className="space-y-4">
        {performers.map((performer, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className="flex items-center gap-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-all"
          >
            <div className="flex items-center justify-center w-12 h-12">
              {getMedalIcon(performer.rank)}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <p className="text-white font-semibold">{performer.name}</p>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getRankBadge(performer.rank)}`}>
                  #{performer.rank}
                </span>
              </div>
              <p className="text-gray-400 text-sm">{performer.department}</p>
            </div>
            <div className="text-right">
              <p className="text-white text-xl font-bold">{performer.score}</p>
              <p className="text-gray-400 text-xs">points</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
