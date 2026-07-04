/**
 * USAGE EXAMPLES - Analytics Components
 * 
 * This file contains practical examples of how to use each analytics component.
 * Copy and paste these examples into your own components.
 */

import React from 'react';
import {
  StatCard,
  PerformanceChart,
  TaskCompletionChart,
  FinesAnalyticsChart,
  SystemUsageDonut,
  ProgressIndicator,
  RecentActivityTimeline,
  TopPerformersCard,
  ComparisonStatsCard
} from './index';
import { FaUsers, FaTasks, FaChartLine, FaCheckCircle } from 'react-icons/fa';

// ============================================
// EXAMPLE 1: Basic Stat Card
// ============================================
export const StatCardExample = () => (
  <StatCard
    title="Total Users"
    value={1234}
    icon={<FaUsers />}
    color="blue"
    trend="up"
    trendValue={15}
  />
);

// ============================================
// EXAMPLE 2: Stat Card with Currency
// ============================================
export const StatCardCurrencyExample = () => (
  <StatCard
    title="Total Revenue"
    value={45678}
    icon={<FaChartLine />}
    color="green"
    prefix="$"
    decimals={2}
    trend="up"
    trendValue={8.5}
  />
);

// ============================================
// EXAMPLE 3: Stat Card with Percentage
// ============================================
export const StatCardPercentageExample = () => (
  <StatCard
    title="Completion Rate"
    value={87.5}
    icon={<FaCheckCircle />}
    color="cyan"
    suffix="%"
    decimals={1}
    trend="up"
    trendValue={3.2}
  />
);

// ============================================
// EXAMPLE 4: Performance Chart
// ============================================
export const PerformanceChartExample = () => {
  const data = [
    { name: 'Mon', activity: 65 },
    { name: 'Tue', activity: 78 },
    { name: 'Wed', activity: 82 },
    { name: 'Thu', activity: 71 },
    { name: 'Fri', activity: 88 },
    { name: 'Sat', activity: 45 },
    { name: 'Sun', activity: 38 },
  ];

  return (
    <PerformanceChart
      data={data}
      title="Weekly Activity"
      dataKey="activity"
      color="#3b82f6"
    />
  );
};

// ============================================
// EXAMPLE 5: Task Completion Chart
// ============================================
export const TaskCompletionChartExample = () => {
  const data = [
    { name: 'Week 1', completed: 45, pending: 12, overdue: 3 },
    { name: 'Week 2', completed: 52, pending: 8, overdue: 2 },
    { name: 'Week 3', completed: 61, pending: 10, overdue: 1 },
    { name: 'Week 4', completed: 58, pending: 15, overdue: 4 },
  ];

  return (
    <TaskCompletionChart
      data={data}
      title="Monthly Task Status"
    />
  );
};

// ============================================
// EXAMPLE 6: Fines Analytics Chart
// ============================================
export const FinesAnalyticsChartExample = () => {
  const data = [
    { month: 'Jan', total: 1200, paid: 800, unpaid: 400 },
    { month: 'Feb', total: 1500, paid: 1100, unpaid: 400 },
    { month: 'Mar', total: 1800, paid: 1400, unpaid: 400 },
    { month: 'Apr', total: 1300, paid: 1000, unpaid: 300 },
    { month: 'May', total: 1600, paid: 1300, unpaid: 300 },
    { month: 'Jun', total: 1400, paid: 1200, unpaid: 200 },
  ];

  return (
    <FinesAnalyticsChart
      data={data}
      title="6-Month Fines Overview"
    />
  );
};

// ============================================
// EXAMPLE 7: System Usage Donut
// ============================================
export const SystemUsageDonutExample = () => {
  const data = [
    { name: 'Active Users', value: 45, percentage: 35 },
    { name: 'Tasks', value: 32, percentage: 25 },
    { name: 'Meetings', value: 19, percentage: 15 },
    { name: 'Events', value: 13, percentage: 10 },
    { name: 'Fines', value: 13, percentage: 10 },
    { name: 'Other', value: 6, percentage: 5 },
  ];

  return (
    <SystemUsageDonut
      data={data}
      title="System Resource Distribution"
    />
  );
};

// ============================================
// EXAMPLE 8: Progress Indicator
// ============================================
export const ProgressIndicatorExample = () => (
  <ProgressIndicator
    title="Project Completion"
    value={75}
    total={100}
    color="green"
    icon={<FaTasks className="text-green-400" />}
    subtitle="Q1 2024 Goals"
  />
);

// ============================================
// EXAMPLE 9: Recent Activity Timeline
// ============================================
export const RecentActivityTimelineExample = () => {
  const activities = [
    {
      type: 'success',
      title: 'New Employee Onboarded',
      description: 'John Doe joined the Engineering team',
      timestamp: new Date(Date.now() - 1000 * 60 * 15)
    },
    {
      type: 'task',
      title: 'Task Completed',
      description: 'Project Alpha milestone achieved',
      timestamp: new Date(Date.now() - 1000 * 60 * 45)
    },
    {
      type: 'warning',
      title: 'Fine Issued',
      description: 'Late arrival penalty for 3 employees',
      timestamp: new Date(Date.now() - 1000 * 60 * 120)
    },
    {
      type: 'info',
      title: 'Meeting Scheduled',
      description: 'Team sync meeting at 3:00 PM',
      timestamp: new Date(Date.now() - 1000 * 60 * 180)
    },
  ];

  return (
    <RecentActivityTimeline
      activities={activities}
      title="Recent System Activity"
    />
  );
};

// ============================================
// EXAMPLE 10: Top Performers Card
// ============================================
export const TopPerformersCardExample = () => {
  const performers = [
    { rank: 1, name: 'Sarah Johnson', department: 'Engineering', score: 98 },
    { rank: 2, name: 'Michael Chen', department: 'Design', score: 95 },
    { rank: 3, name: 'Emily Davis', department: 'Marketing', score: 92 },
    { rank: 4, name: 'David Wilson', department: 'Sales', score: 88 },
    { rank: 5, name: 'Lisa Anderson', department: 'HR', score: 85 },
  ];

  return (
    <TopPerformersCard
      performers={performers}
      title="Employee of the Month"
    />
  );
};

// ============================================
// EXAMPLE 11: Comparison Stats Card
// ============================================
export const ComparisonStatsCardExample = () => (
  <ComparisonStatsCard
    title="Tasks Completed"
    weeklyValue={45}
    monthlyValue={178}
    icon={<FaTasks />}
    color="green"
  />
);

// ============================================
// EXAMPLE 12: Complete Dashboard Layout
// ============================================
export const CompleteDashboardExample = () => {
  return (
    <div className="space-y-6 p-6 bg-gray-900 min-h-screen">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={1234}
          icon={<FaUsers />}
          color="blue"
          trend="up"
          trendValue={15}
        />
        <StatCard
          title="Active Tasks"
          value={567}
          icon={<FaTasks />}
          color="yellow"
          trend="down"
          trendValue={5}
        />
        <StatCard
          title="Revenue"
          value={45678}
          icon={<FaChartLine />}
          color="green"
          prefix="$"
          trend="up"
          trendValue={12}
        />
        <StatCard
          title="Completion"
          value={87.5}
          icon={<FaCheckCircle />}
          color="cyan"
          suffix="%"
          decimals={1}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PerformanceChartExample />
        <TaskCompletionChartExample />
      </div>

      {/* Progress Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ProgressIndicatorExample />
        <ProgressIndicator
          title="Attendance Rate"
          value={42}
          total={50}
          color="blue"
          icon={<FaUsers className="text-blue-400" />}
          subtitle="Current active employees"
        />
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivityTimelineExample />
        <TopPerformersCardExample />
      </div>
    </div>
  );
};

// ============================================
// EXAMPLE 13: Fetching Real Data from API
// ============================================
export const RealDataExample = () => {
  const [stats, setStats] = React.useState({});
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchStats = async () => {
      try {
        // Replace with your actual API endpoint
        const response = await fetch('/api/dashboard/stats', {
          headers: {
            'Authorization': `Bearer ${yourToken}`
          }
        });
        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <StatCard
      title="Live Users"
      value={stats.activeUsers || 0}
      icon={<FaUsers />}
      color="green"
      trend={stats.trend}
      trendValue={stats.trendValue}
    />
  );
};

// ============================================
// EXAMPLE 14: Custom Color Theme
// ============================================
export const CustomColorExample = () => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    <StatCard title="Green" value={100} icon={<FaUsers />} color="green" />
    <StatCard title="Blue" value={200} icon={<FaUsers />} color="blue" />
    <StatCard title="Yellow" value={300} icon={<FaUsers />} color="yellow" />
    <StatCard title="Red" value={400} icon={<FaUsers />} color="red" />
    <StatCard title="Purple" value={500} icon={<FaUsers />} color="purple" />
    <StatCard title="Indigo" value={600} icon={<FaUsers />} color="indigo" />
    <StatCard title="Cyan" value={700} icon={<FaUsers />} color="cyan" />
    <StatCard title="Pink" value={800} icon={<FaUsers />} color="pink" />
  </div>
);
