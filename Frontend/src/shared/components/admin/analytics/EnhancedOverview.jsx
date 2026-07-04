import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FaUserCheck, FaUsers, FaTasks, FaMoneyBillWave, 
  FaVideo, FaCalendarAlt, FaChartLine, FaClock,
  FaCheckCircle, FaExclamationTriangle
} from 'react-icons/fa';
import { 
  ThunderboltOutlined, 
  DashboardOutlined, 
  VideoCameraOutlined, 
  ScheduleOutlined,
  UserOutlined,
  FileSyncOutlined,
  AuditOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { MdTrendingUp } from 'react-icons/md';
import { Spinner } from '../../ui/spinner';
import { StatCard } from './StatCard';
import { ModernApexChart } from './ModernApexChart';
import { ModernChartjs } from './ModernChartjs';
import { ModernECharts } from './ModernECharts';
import { BespokeD3Dashboard } from './BespokeD3Dashboard';
import { ComparisonStatsCard } from './ComparisonStatsCard';
import { api, authHeader } from '../../../utils/api';
import moment from 'moment';

export const EnhancedOverview = ({ stats, loading, token }) => {
  // State for real-time data
  const [performanceData, setPerformanceData] = useState([]);
  const [taskCompletionData, setTaskCompletionData] = useState([]);
  const [finesData, setFinesData] = useState([]);
  const [systemUsageData, setSystemUsageData] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Fetch all analytics data
  useEffect(() => {
    if (token) {
      fetchAnalyticsData();
    }
  }, [token]);

  const fetchAnalyticsData = async () => {
    try {
      setAnalyticsLoading(true);
      
      // Fetch all data in parallel
      const [
        presenceRes,
        tasksRes,
        finesRes,
        activityRes
      ] = await Promise.all([
        api.get('/api/presence/all', authHeader(token)).catch(() => ({ data: [] })),
        api.get('/api/tasks', authHeader(token)).catch(() => ({ data: [] })),
        api.get('/api/fines', authHeader(token)).catch(() => ({ data: [] })),
        api.get('/api/activitylogs', authHeader(token)).catch(() => ({ data: [] }))
      ]);

      // Process performance data (last 7 days activity)
      processPerformanceData(presenceRes.data);
      
      // Process task completion data
      processTaskCompletionData(tasksRes.data);
      
      // Process fines data
      processFinesData(finesRes.data);
      
      // Process system usage data
      processSystemUsageData(stats);
      
      // Process recent activities
      processRecentActivities(activityRes.data);
      
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  // Process performance data for last 7 days
  const processPerformanceData = (presenceData) => {
    const last7Days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for (let i = 6; i >= 0; i--) {
      const date = moment().subtract(i, 'days');
      const dayName = dayNames[date.day()];
      
      // Count active sessions for this day
      const dayActivity = presenceData.filter(p => {
        const presenceDate = moment(p.startTime);
        return presenceDate.isSame(date, 'day') && p.active;
      }).length;
      
      last7Days.push({
        name: dayName,
        activity: dayActivity
      });
    }
    
    setPerformanceData(last7Days);
  };

  // Process task completion data by week
  const processTaskCompletionData = (tasks) => {
    const weeks = {};
    
    tasks.forEach(task => {
      const weekNum = moment(task.createdAt).week();
      const weekKey = `Week ${weekNum % 4 + 1}`;
      
      if (!weeks[weekKey]) {
        weeks[weekKey] = { name: weekKey, completed: 0, pending: 0, overdue: 0 };
      }
      
      if (task.status === 'completed') {
        weeks[weekKey].completed++;
      } else if (task.dueDate && moment(task.dueDate).isBefore(moment())) {
        weeks[weekKey].overdue++;
      } else {
        weeks[weekKey].pending++;
      }
    });
    
    const weekData = Object.values(weeks).slice(-4); // Last 4 weeks
    setTaskCompletionData(weekData.length > 0 ? weekData : [
      { name: 'Week 1', completed: 0, pending: 0, overdue: 0 }
    ]);
  };

  // Process fines data by month
  const processFinesData = (fines) => {
    const months = {};
    
    fines.forEach(fine => {
      const monthName = moment(fine.date || fine.createdAt).format('MMM');
      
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
    
    // Get last 6 months
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const monthName = moment().subtract(i, 'months').format('MMM');
      last6Months.push(
        months[monthName] || { month: monthName, total: 0, paid: 0, unpaid: 0 }
      );
    }
    
    setFinesData(last6Months);
  };

  // Process system usage data
  const processSystemUsageData = (statsData) => {
    const total = 
      (statsData.activeSessions || 0) +
      (statsData.pendingTasks || 0) +
      (statsData.upcomingMeetings || 0) +
      (statsData.todayEvents || 0) +
      (statsData.unpaidFines || 0);
    
    const calculatePercentage = (value) => 
      total > 0 ? Math.round((value / total) * 100) : 0;
    
    const usageData = [
      {
        name: 'Active Users',
        value: statsData.activeSessions || 0,
        percentage: calculatePercentage(statsData.activeSessions || 0)
      },
      {
        name: 'Tasks',
        value: statsData.pendingTasks || 0,
        percentage: calculatePercentage(statsData.pendingTasks || 0)
      },
      {
        name: 'Meetings',
        value: statsData.upcomingMeetings || 0,
        percentage: calculatePercentage(statsData.upcomingMeetings || 0)
      },
      {
        name: 'Events',
        value: statsData.todayEvents || 0,
        percentage: calculatePercentage(statsData.todayEvents || 0)
      },
      {
        name: 'Fines',
        value: statsData.unpaidFines || 0,
        percentage: calculatePercentage(statsData.unpaidFines || 0)
      }
    ].filter(item => item.value > 0);
    
    setSystemUsageData(usageData.length > 0 ? usageData : [
      { name: 'No Data', value: 1, percentage: 100 }
    ]);
  };

  // Process recent activities
  const processRecentActivities = (activities) => {
    const formattedActivities = activities
      .slice(0, 10) // Get last 10 activities
      .map(activity => ({
        type: determineActivityType(activity.action),
        title: activity.action || 'Activity',
        description: activity.details || 'No details available',
        timestamp: new Date(activity.timestamp || activity.createdAt)
      }));
    
    setRecentActivities(formattedActivities.length > 0 ? formattedActivities : [
      {
        type: 'info',
        title: 'No Recent Activity',
        description: 'No activities recorded yet',
        timestamp: new Date()
      }
    ]);
  };

  // Determine activity type from action
  const determineActivityType = (action) => {
    const actionLower = (action || '').toLowerCase();
    
    if (actionLower.includes('complete') || actionLower.includes('success') || actionLower.includes('check in')) {
      return 'success';
    }
    if (actionLower.includes('warning') || actionLower.includes('fine') || actionLower.includes('late')) {
      return 'warning';
    }
    if (actionLower.includes('user') || actionLower.includes('employee') || actionLower.includes('join')) {
      return 'user';
    }
    if (actionLower.includes('task') || actionLower.includes('assign')) {
      return 'task';
    }
    return 'info';
  };

  // Calculate completion rate
  const completionRate = stats.pendingTasks > 0 
    ? Math.round(((stats.totalEmployees * 10 - stats.pendingTasks) / (stats.totalEmployees * 10)) * 100)
    : 0;

  if (loading || analyticsLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Spinner spinning={true} />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-4 bg-transparent min-h-screen">
      <div className="space-y-8">
      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Active Sessions"
          value={stats.activeSessions || 0}
          icon={<UserOutlined />}
          color="green"
          delay={0}
        />
        <StatCard
          title="Pending Tasks"
          value={stats.pendingTasks || 0}
          icon={<FileSyncOutlined />}
          color="yellow"
          delay={0.1}
        />
        <StatCard
          title="Total Fines"
          value={stats.totalFines || 0}
          icon={<AuditOutlined />}
          color="red"
          prefix="PKR "
          delay={0.2}
        />
        <StatCard
          title="Completion Rate"
          value={completionRate}
          icon={<CheckCircleOutlined />}
          color="indigo"
          suffix="%"
          delay={0.3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ModernApexChart
            data={performanceData}
            title="Executive Activity Trends"
            dataKey="activity"
            color="#17493E"
          />
        </div>
        <div className="lg:col-span-1">
          <BespokeD3Dashboard
            stats={stats}
            title="System Health Score"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ModernChartjs
          data={taskCompletionData}
          title="Task Analytics (Monthly)"
        />
        <ModernECharts
          data={finesData}
          title="Financial Performance"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <ComparisonStatsCard
          title="Session Intensity"
          weeklyValue={Math.round(stats.activeSessions * 0.7) || 0}
          monthlyValue={stats.activeSessions || 0}
          icon={<ThunderboltOutlined />}
          color="green"
        />
        <ComparisonStatsCard
          title="Task Velocity"
          weeklyValue={Math.round(stats.pendingTasks * 0.6) || 0}
          monthlyValue={stats.pendingTasks || 0}
          icon={<DashboardOutlined />}
          color="yellow"
        />
        <ComparisonStatsCard
          title="Meeting frequency"
          weeklyValue={Math.round(stats.upcomingMeetings * 0.5) || 0}
          monthlyValue={stats.upcomingMeetings || 0}
          icon={<VideoCameraOutlined />}
          color="purple"
        />
        <ComparisonStatsCard
          title="Event Engagement"
          weeklyValue={Math.round(stats.todayEvents * 0.4) || 0}
          monthlyValue={stats.todayEvents || 0}
          icon={<ScheduleOutlined />}
          color="indigo"
        />
      </div>
    </div>
    </div>
  );
};
