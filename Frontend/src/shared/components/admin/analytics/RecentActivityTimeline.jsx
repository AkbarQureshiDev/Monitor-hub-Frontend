import React from 'react';
import { motion } from 'framer-motion';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaUserPlus, FaTasks } from 'react-icons/fa';
import moment from 'moment';

export const RecentActivityTimeline = ({ activities, title = "Recent Activity" }) => {
  const getActivityIcon = (type) => {
    switch (type) {
      case 'success':
        return <FaCheckCircle className="text-green-400" />;
      case 'warning':
        return <FaExclamationCircle className="text-yellow-400" />;
      case 'info':
        return <FaInfoCircle className="text-blue-400" />;
      case 'user':
        return <FaUserPlus className="text-purple-400" />;
      case 'task':
        return <FaTasks className="text-cyan-400" />;
      default:
        return <FaInfoCircle className="text-gray-400" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-xl rounded-2xl border border-white/10 p-6 shadow-xl"
    >
      <h3 className="text-white text-xl font-bold mb-6">{title}</h3>
      <div className="space-y-4 max-h-96 overflow-y-auto custom-scrollbar">
        {activities.map((activity, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className="flex items-start gap-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-all"
          >
            <div className="text-2xl mt-1">
              {getActivityIcon(activity.type)}
            </div>
            <div className="flex-1">
              <p className="text-white font-medium">{activity.title}</p>
              <p className="text-gray-400 text-sm mt-1">{activity.description}</p>
              <p className="text-gray-500 text-xs mt-2">
                {moment(activity.timestamp).fromNow()}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
