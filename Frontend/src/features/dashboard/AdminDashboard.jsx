import React, { useState, useEffect } from 'react';
import { Button } from 'antd';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loading } from '../../shared/components/ui/spinner';
import { 
  MdDashboard, MdChat, MdTask, MdVideoCall, MdMonitor,
  MdEvent, MdAttachMoney, MdCampaign
} from 'react-icons/md';
import { 
  FaUsers, FaTasks, FaMoneyBillWave, FaCalendarAlt, FaVideo,
  FaUserCheck, FaClipboardList
} from 'react-icons/fa';
import { 
  IoRefresh
} from 'react-icons/io5';
import { useAuth } from '../../App'; 
import { api, authHeader } from '../../shared/utils/api';
import { MinimalSidebar } from '../../shared/components/layout/MinimalSidebar';
import { DashboardHeader } from '../../shared/components/layout/DashboardHeader';
import { EnhancedOverview } from '../../shared/components/admin/analytics/EnhancedOverview';

// Admin Feature Components
import ActiveSessions from '../screen-monitor/ActiveSessions'; 
import TaskManager from '../task/TaskManager';
import AdminMeetingManager from '../meeting/AdminMeetingManager';
import AdminChat from '../chat/AdminChat';
import ScreenMonitor from '../screen-monitor/ScreenMonitor';
import FineManager from '../fine/FineManager'; 
import { EventManager } from '../event'; 
import AnnouncementManagerPanel from '../announcement/AnnouncementManagerPanel';
import AttendanceManager from '../attendance/AttendanceManager';

// Sidebar Navigation
const menuItems = [
  { key: 'overview', icon: <MdDashboard className="w-5 h-5" />, label: 'Overview', path: '' },
  { key: 'sessions', icon: <FaUserCheck className="w-5 h-5" />, label: 'Active Sessions', path: 'sessions' },
  { key: 'attendance', icon: <FaClipboardList className="w-5 h-5" />, label: 'Attendance', path: 'attendance' },
  { key: 'monitoring', icon: <MdMonitor className="w-5 h-5" />, label: 'Live Monitoring', path: 'monitoring' },
  { key: 'tasks', icon: <FaTasks className="w-5 h-5" />, label: 'Task Manager', path: 'tasks' },
  { key: 'meetings', icon: <MdVideoCall className="w-5 h-5" />, label: 'Meeting Manager', path: 'meetings' },
  { key: 'events', icon: <FaCalendarAlt className="w-5 h-5" />, label: 'Event Manager', path: 'events' },
  { key: 'fines', icon: <FaMoneyBillWave className="w-5 h-5" />, label: 'Fine Manager', path: 'fines' },
  { key: 'announcements', icon: <MdCampaign className="w-5 h-5" />, label: 'Announcements', path: 'announcements' },
  { key: 'chat', icon: <MdChat className="w-5 h-5" />, label: 'Global Chat', path: 'chat' },
];

export default function AdminDashboard() {
  console.log('🎯 AdminDashboard component rendering...');
  const authContext = useAuth();
  
  console.log('🎯 AdminDashboard - authContext:', authContext);
  
  // Add null check for auth context
  if (!authContext) {
    console.log('⚠️ AdminDashboard - No auth context');
    return <div className="text-white text-center p-8 bg-gray-900 min-h-screen">Loading...</div>;
  }
  
  const { user, token, logout } = authContext;
  console.log('🎯 AdminDashboard - user:', user, 'token:', token ? 'exists' : 'missing');
  const navigate = useNavigate();
  const location = useLocation();

  const pathParts = location.pathname.split('/');
  const currentKey = pathParts[pathParts.length - 1] || 'overview';
  const [stats, setStats] = useState({
    activeSessions: 0,
    totalEmployees: 0,
    pendingTasks: 0,
    totalFines: 0,
    unpaidFines: 0,
    upcomingMeetings: 0,
    todayEvents: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchDashboardStats = async () => {
    try {
      console.log('📊 Fetching dashboard stats...');
      setLoading(true);
      
      // Fetch multiple statistics in parallel
      console.log('📡 Calling API endpoints...');
      const [
        presenceRes,
        employeesRes,
        tasksRes,
        finesRes,
        meetingsRes,
        eventsRes
      ] = await Promise.all([
        api.get('/api/presence/all', authHeader(token)).catch(e => { console.error('❌ Presence API failed:', e); return { data: [] }; }),
        api.get('/api/admin/employees', authHeader(token)).catch(e => { console.error('❌ Employees API failed:', e); return { data: [] }; }),
        api.get('/api/tasks', authHeader(token)).catch(e => { console.error('❌ Tasks API failed:', e); return { data: [] }; }),
        api.get('/api/fines', authHeader(token)).catch(e => { console.error('❌ Fines API failed:', e); return { data: [] }; }),
        api.get('/api/admin/meetings', authHeader(token)).catch(e => { console.error('❌ Meetings API failed:', e); return { data: [] }; }),
        api.get('/api/events', authHeader(token)).catch(e => { console.error('❌ Events API failed:', e); return { data: [] }; })
      ]);

      console.log('✅ API responses received');

      // Calculate active sessions (checked-in employees)
      const activeSessions = (presenceRes.data || []).filter(p => p.active).length;
      
      // Calculate pending tasks
      const pendingTasks = (tasksRes.data || []).filter(task => 
        task.status !== 'completed'
      ).length;

      // Calculate fines totals
      const totalFines = (finesRes.data || []).reduce((sum, fine) => sum + fine.amount, 0);
      const unpaidFines = (finesRes.data || []).filter(fine => !fine.isPaid).length;

      // Calculate upcoming meetings (today)
      const today = new Date().toISOString().split('T')[0];
      const upcomingMeetings = (meetingsRes.data || []).filter(meeting => {
        const meetingDate = new Date(meeting.scheduledTime).toISOString().split('T')[0];
        return meetingDate === today;
      }).length;

      // Calculate today's events
      const todayEvents = (eventsRes.data || []).filter(event => {
        const eventDate = new Date(event.date).toISOString().split('T')[0];
        return eventDate === today;
      }).length;

      setStats({
        activeSessions,
        totalEmployees: employeesRes.data?.length || 0,
        pendingTasks,
        totalFines,
        unpaidFines,
        upcomingMeetings,
        todayEvents
      });

      console.log('✅ Stats updated:', {
        activeSessions,
        totalEmployees: employeesRes.data?.length || 0,
        pendingTasks,
        totalFines,
        unpaidFines,
        upcomingMeetings,
        todayEvents
      });

    } catch (error) {
      console.error('❌ Error fetching dashboard stats:', error);
    } finally {
      console.log('✅ Setting loading to false');
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDashboardStats();
      
      // Refresh stats every 30 seconds for real-time updates
      const interval = setInterval(fetchDashboardStats, 30000);
      return () => clearInterval(interval);
    }
  }, [token]);

  const handleNavigate = (key, path) => {
    path === '' ? navigate('/admin') : navigate(`/admin/${path}`);
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-black via-[#0F1715] to-black">
      {/* SIDEBAR */}
      <MinimalSidebar
        items={menuItems}
        currentKey={currentKey}
        onNavigate={handleNavigate}
        userName={user?.name || 'Admin'}
        userRole="admin"
        onLogout={handleLogout}
        logoText="MonitorHub"
        logoShort="MH"
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col" style={{ marginLeft: 72 }}>
        {/* HEADER */}
        <DashboardHeader
          title={menuItems.find(i => i.key === currentKey)?.label || 'Overview'}
          subtitle="Admin Dashboard"
          icon={menuItems.find(i => i.key === currentKey)?.icon}
        />

        {/* CONTENT */}
        <div className="flex-1 p-6 bg-transparent overflow-y-auto">
          <Routes>
            <Route path="/" element={
              <OverviewDashboard 
                user={user} 
                stats={stats} 
                loading={loading}
                token={token}
                onRefresh={fetchDashboardStats}
              />} 
            />
            <Route path="sessions" element={<ActiveSessions token={token} />} />
            <Route path="attendance" element={<AttendanceManager token={token} />} />
            <Route path="monitoring" element={<ScreenMonitor adminUser={user} token={token} />} />
            <Route path="tasks" element={<TaskManager token={token} />} />
            <Route path="meetings" element={<AdminMeetingManager token={token} />} />
            <Route path="events" element={<EventManager token={token} isAdmin />} />
            <Route path="fines" element={<FineManager token={token} />} />
            <Route path="announcements" element={<AnnouncementManagerPanel token={token} isAdmin />} />
            <Route path="chat" element={<AdminChat userId={user?._id} userName={user?.name} userAvatar={user?.avatar} token={token} />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

/* -------- OVERVIEW -------- */

const OverviewDashboard = ({ user, stats, loading, token, onRefresh }) => {
  if (loading) {
    return <Loading text="Loading dashboard statistics..." className="h-64" />;
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="p-6 bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 hover:border-white/30 transition-all duration-300"
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2 font-[poppins]">
              Welcome back, <span className="text-[#203A31]">{user?.name}</span>
            </h1>
            <p className="text-gray-300 text-lg">
              Here's what's happening with your team today
            </p>
            <p className="text-gray-500 mt-2 text-sm">
              Real-time monitoring and management system
            </p>
          </div>
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button 
              type="primary" 
              onClick={onRefresh}
              loading={loading}
              icon={<IoRefresh className="w-4 h-4" />}
              className="!bg-[#203A31] hover:!bg-[#17493E] !border-0 !font-bold font-[poppins] !shadow-xl !shadow-black/20 !rounded-xl !px-5 !py-4 !h-auto !text-[#DAF4E9]"
              size="medium"
            >
              Refresh
            </Button>
          </motion.div>
        </div>
      </motion.div>

      {/* Enhanced Analytics Overview */}
      <EnhancedOverview stats={stats} loading={loading} token={token} />
    </div>
  );
};

const NotFound = () => (
  <div className="text-white p-8">Admin Feature Not Found.</div>
);