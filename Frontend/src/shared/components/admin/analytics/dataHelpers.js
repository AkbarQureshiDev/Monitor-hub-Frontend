/**
 * Data Helper Functions for Analytics Components
 * 
 * Utility functions to transform API data into chart-ready formats
 */

/**
 * Transform daily activity data for PerformanceChart
 * @param {Array} activities - Array of activity objects with date and count
 * @returns {Array} Formatted data for PerformanceChart
 */
export const formatActivityData = (activities) => {
  return activities.map(activity => ({
    name: new Date(activity.date).toLocaleDateString('en-US', { weekday: 'short' }),
    activity: activity.count || 0
  }));
};

/**
 * Transform task data for TaskCompletionChart
 * @param {Array} tasks - Array of task objects
 * @returns {Array} Formatted data grouped by week
 */
export const formatTaskData = (tasks) => {
  const weeks = {};
  
  tasks.forEach(task => {
    const weekNum = getWeekNumber(new Date(task.createdAt));
    const weekKey = `Week ${weekNum}`;
    
    if (!weeks[weekKey]) {
      weeks[weekKey] = { name: weekKey, completed: 0, pending: 0, overdue: 0 };
    }
    
    if (task.status === 'completed') {
      weeks[weekKey].completed++;
    } else if (task.status === 'overdue') {
      weeks[weekKey].overdue++;
    } else {
      weeks[weekKey].pending++;
    }
  });
  
  return Object.values(weeks);
};

/**
 * Transform fines data for FinesAnalyticsChart
 * @param {Array} fines - Array of fine objects
 * @returns {Array} Formatted data grouped by month
 */
export const formatFinesData = (fines) => {
  const months = {};
  
  fines.forEach(fine => {
    const monthName = new Date(fine.date).toLocaleDateString('en-US', { month: 'short' });
    
    if (!months[monthName]) {
      months[monthName] = { month: monthName, total: 0, paid: 0, unpaid: 0 };
    }
    
    months[monthName].total += fine.amount;
    if (fine.isPaid) {
      months[monthName].paid += fine.amount;
    } else {
      months[monthName].unpaid += fine.amount;
    }
  });
  
  return Object.values(months);
};

/**
 * Calculate system usage distribution for SystemUsageDonut
 * @param {Object} stats - Dashboard statistics object
 * @returns {Array} Formatted data with percentages
 */
export const formatSystemUsageData = (stats) => {
  const total = 
    (stats.activeSessions || 0) +
    (stats.pendingTasks || 0) +
    (stats.upcomingMeetings || 0) +
    (stats.todayEvents || 0) +
    (stats.unpaidFines || 0);
  
  const calculatePercentage = (value) => 
    total > 0 ? Math.round((value / total) * 100) : 0;
  
  return [
    {
      name: 'Active Users',
      value: stats.activeSessions || 0,
      percentage: calculatePercentage(stats.activeSessions || 0)
    },
    {
      name: 'Tasks',
      value: stats.pendingTasks || 0,
      percentage: calculatePercentage(stats.pendingTasks || 0)
    },
    {
      name: 'Meetings',
      value: stats.upcomingMeetings || 0,
      percentage: calculatePercentage(stats.upcomingMeetings || 0)
    },
    {
      name: 'Events',
      value: stats.todayEvents || 0,
      percentage: calculatePercentage(stats.todayEvents || 0)
    },
    {
      name: 'Fines',
      value: stats.unpaidFines || 0,
      percentage: calculatePercentage(stats.unpaidFines || 0)
    }
  ].filter(item => item.value > 0); // Remove zero values
};

/**
 * Transform activity logs for RecentActivityTimeline
 * @param {Array} logs - Array of activity log objects
 * @returns {Array} Formatted activities with types
 */
export const formatActivityTimeline = (logs) => {
  return logs.map(log => ({
    type: determineActivityType(log.action),
    title: log.title || formatActivityTitle(log.action),
    description: log.description || log.details,
    timestamp: new Date(log.timestamp)
  }));
};

/**
 * Calculate top performers from employee data
 * @param {Array} employees - Array of employee objects with performance metrics
 * @returns {Array} Top 5 performers with ranks
 */
export const formatTopPerformers = (employees) => {
  // Sort by performance score
  const sorted = [...employees]
    .sort((a, b) => (b.performanceScore || 0) - (a.performanceScore || 0))
    .slice(0, 5);
  
  return sorted.map((employee, index) => ({
    rank: index + 1,
    name: employee.name,
    department: employee.department || 'N/A',
    score: employee.performanceScore || 0
  }));
};

/**
 * Calculate trend percentage between two values
 * @param {number} current - Current value
 * @param {number} previous - Previous value
 * @returns {Object} Trend direction and percentage
 */
export const calculateTrend = (current, previous) => {
  if (previous === 0) return { trend: 'up', value: 100 };
  
  const difference = current - previous;
  const percentage = Math.abs((difference / previous) * 100).toFixed(1);
  
  return {
    trend: difference >= 0 ? 'up' : 'down',
    value: parseFloat(percentage)
  };
};

/**
 * Group data by time period
 * @param {Array} data - Array of data objects with timestamps
 * @param {string} period - 'day', 'week', 'month'
 * @returns {Object} Grouped data
 */
export const groupByPeriod = (data, period = 'day') => {
  const grouped = {};
  
  data.forEach(item => {
    const date = new Date(item.timestamp || item.date || item.createdAt);
    let key;
    
    switch (period) {
      case 'day':
        key = date.toISOString().split('T')[0];
        break;
      case 'week':
        key = `Week ${getWeekNumber(date)}`;
        break;
      case 'month':
        key = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        break;
      default:
        key = date.toISOString().split('T')[0];
    }
    
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(item);
  });
  
  return grouped;
};

/**
 * Calculate completion rate
 * @param {number} completed - Number of completed items
 * @param {number} total - Total number of items
 * @returns {number} Percentage (0-100)
 */
export const calculateCompletionRate = (completed, total) => {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
};

/**
 * Format currency for display
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code (default: USD)
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

/**
 * Format large numbers with K, M, B suffixes
 * @param {number} num - Number to format
 * @returns {string} Formatted number string
 */
export const formatLargeNumber = (num) => {
  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1) + 'B';
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};

// ============================================
// HELPER FUNCTIONS (Internal)
// ============================================

/**
 * Get week number of the year
 * @param {Date} date - Date object
 * @returns {number} Week number
 */
const getWeekNumber = (date) => {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
};

/**
 * Determine activity type from action string
 * @param {string} action - Action string
 * @returns {string} Activity type
 */
const determineActivityType = (action) => {
  const actionLower = action.toLowerCase();
  
  if (actionLower.includes('complete') || actionLower.includes('success')) {
    return 'success';
  }
  if (actionLower.includes('warning') || actionLower.includes('fine')) {
    return 'warning';
  }
  if (actionLower.includes('user') || actionLower.includes('employee')) {
    return 'user';
  }
  if (actionLower.includes('task')) {
    return 'task';
  }
  return 'info';
};

/**
 * Format activity title from action string
 * @param {string} action - Action string
 * @returns {string} Formatted title
 */
const formatActivityTitle = (action) => {
  return action
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

/**
 * Calculate average from array of numbers
 * @param {Array} numbers - Array of numbers
 * @returns {number} Average value
 */
export const calculateAverage = (numbers) => {
  if (numbers.length === 0) return 0;
  const sum = numbers.reduce((acc, num) => acc + num, 0);
  return sum / numbers.length;
};

/**
 * Get date range for filtering
 * @param {string} range - 'today', 'week', 'month', 'year'
 * @returns {Object} Start and end dates
 */
export const getDateRange = (range) => {
  const now = new Date();
  const start = new Date();
  
  switch (range) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      break;
    case 'week':
      start.setDate(now.getDate() - 7);
      break;
    case 'month':
      start.setMonth(now.getMonth() - 1);
      break;
    case 'year':
      start.setFullYear(now.getFullYear() - 1);
      break;
    default:
      start.setDate(now.getDate() - 7);
  }
  
  return { start, end: now };
};

/**
 * Filter data by date range
 * @param {Array} data - Array of data objects
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @param {string} dateField - Field name containing the date
 * @returns {Array} Filtered data
 */
export const filterByDateRange = (data, startDate, endDate, dateField = 'date') => {
  return data.filter(item => {
    const itemDate = new Date(item[dateField]);
    return itemDate >= startDate && itemDate <= endDate;
  });
};
