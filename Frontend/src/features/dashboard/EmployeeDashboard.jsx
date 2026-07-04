import React, { useState, useEffect } from 'react';
import { message } from 'antd';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../App'; 
import { 
    MdHome, MdList, MdVideoCall, MdChat, MdCampaign, MdAttachMoney, MdEventAvailable, MdMonitor,
    MdCheckCircle, MdCancel
} from 'react-icons/md';
import { FaTasks, FaCalendarCheck, FaClock } from 'react-icons/fa';
import { MinimalSidebar } from '../../shared/components/layout/MinimalSidebar';
import { DashboardHeader } from '../../shared/components/layout/DashboardHeader';
import { api, authHeader } from '../../shared/utils/api';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import { ModernApexChart } from '../../shared/components/admin/analytics/ModernApexChart';
import { IoRefresh } from 'react-icons/io5';
import { 
  CheckCircleOutlined, 
  FileSyncOutlined, 
  VideoCameraOutlined, 
  AuditOutlined 
} from '@ant-design/icons';
import moment from 'moment';

import TaskList from '../task/TaskList';
import EmployeeMeetingDashboard from '../meeting/EmployeeMeetingDashboard';
import ModernChatPanel from "../chat/ChatPanel";
import AnnouncementManagerPanel from "../announcement/AnnouncementManagerPanel";
import { EventManager } from "../event";
import MyFinesPanel from '../fine/MyFinesPanel';
import ScreenMonitoring from '../screen-monitor/ScreenMonitoring';
import AttendanceMark from '../attendance/AttendanceMark';

const menuItems = [
    { key: 'home', icon: <MdHome className='w-5 h-5' />, label: 'Home', path: '' },
    { key: 'tasks', icon: <MdList className='w-5 h-5' />, label: 'My Tasks', path: 'tasks' },
    { key: 'meetings', icon: <MdVideoCall className='w-5 h-5' />, label: 'Meetings', path: 'meetings' },
    { key: 'chat', icon: <MdChat className='w-5 h-5' />, label: 'Global Chat', path: 'chat' },
    { key: 'announcements', icon: <MdCampaign className='w-5 h-5' />, label: 'Announcements', path: 'announcements' },
    { key: 'events', icon: <MdEventAvailable className='w-5 h-5' />, label: 'Events', path: 'events' },
    { key: 'fines', icon: <MdAttachMoney className='w-5 h-5' />, label: 'My Fines', path: 'fines' },
    { key: 'screen-monitoring', icon: <MdMonitor className='w-5 h-5' />, label: 'Screen Monitoring', path: 'screen-monitoring' },
];

export default function EmployeeDashboard() {
    const authContext = useAuth();
    
    // Add null check for auth context
    if (!authContext) {
        return <div className="text-white text-center p-8 bg-gray-900 min-h-screen">Loading...</div>;
    }
    
    const { user, token, logout } = authContext; 
    const navigate = useNavigate();
    const location = useLocation();
    
    const [isCheckedIn, setIsCheckedIn] = useState(false);
    const [checkInTime, setCheckInTime] = useState(null);
    const [checkInLoading, setCheckInLoading] = useState(false);
    const [checkOutLoading, setCheckOutLoading] = useState(false);

    const pathParts = location.pathname.split('/');
    const currentKey = menuItems.find(item => item.path === pathParts[pathParts.length - 1])?.key || 'home';

    // Get user ID - standardized approach
    const getUserId = () => {
        // Try different possible ID fields
        const userId = user?.id || user?._id || user?.userId;
        return userId;
    };

    // --- Presence (Check-In) Management ---
    const fetchPresenceStatus = async () => {
        const userId = getUserId();
        if (!userId || !token) {
            return;
        }

        try {
            const res = await api.get(`/api/presence/status/${userId}`, authHeader(token));
            
            // Check if we have history with active presence
            const activePresence = res.data?.history?.find(p => p.active === true);
            const isActive = res.data?.active || activePresence?.active || false;
            const startTime = res.data?.startTime || activePresence?.startTime;
            
            setIsCheckedIn(isActive);
            setCheckInTime(startTime ? new Date(startTime) : null);
        } catch (error) {
            console.error("Failed to fetch presence status:", error);
            setIsCheckedIn(false); 
            setCheckInTime(null);
        }
    };
    
    useEffect(() => {
        if (user && token) {
            fetchPresenceStatus();
        }
    }, [user, token]);

    const handleCheckIn = async () => {
        try {
            setCheckInLoading(true);
            const response = await api.post('/api/presence/checkin', {}, authHeader(token));
            
            // Update state immediately
            setIsCheckedIn(true);
            setCheckInTime(new Date());
            
            // Also refetch to ensure consistency
            await fetchPresenceStatus();
            
            message.success("You are successfully checked in!");
        } catch (error) {
            console.error("Check-in error:", error);
            console.error("Error response:", error.response?.data);
            
            // If "already checked in", update frontend state
            if (error.response?.data?.message === "User already checked in.") {
                setIsCheckedIn(true);
                // Try to fetch current check-in time
                await fetchPresenceStatus();
                message.info("You are already checked in.");
            } else {
                message.error(error.response?.data?.message || error.response?.data?.error || "Check-in failed.");
            }
        } finally {
            setCheckInLoading(false);
        }
    };

    const handleCheckOut = async () => {
        try {
            setCheckOutLoading(true);
            const response = await api.post('/api/presence/checkout', {}, authHeader(token)); 
            
            // Update state immediately
            setIsCheckedIn(false);
            setCheckInTime(null);
            
            // Also refetch to ensure consistency
            await fetchPresenceStatus();
            
            message.success("You are successfully checked out.");
        } catch (error) {
            console.error("Check-out error:", error);
            console.error("Error response:", error.response?.data);
            
            // If "not checked in", update frontend state
            if (error.response?.data?.message === "User is not checked in.") {
                setIsCheckedIn(false);
                setCheckInTime(null);
                message.info("You are not checked in.");
            } else {
                message.error(error.response?.data?.message || error.response?.data?.error || "Check-out failed.");
            }
        } finally {
            setCheckOutLoading(false);
        }
    };

    const handleNavigate = (key, path) => {
        navigate(`/employee/${path}`);
    };
    
    const handleLogout = () => {
        logout();
        navigate('/auth'); 
    };

    // Get userId for passing to components
    const userId = getUserId();

    return (
        <div className="flex h-screen bg-gradient-to-br from-black via-[#0F1715] to-black">
            {/* SIDEBAR */}
            <MinimalSidebar
                items={menuItems}
                currentKey={currentKey}
                onNavigate={handleNavigate}
                userName={user?.name || 'Employee'}
                userRole="employee"
                onLogout={handleLogout}
                logoShort="MH"
            />

            {/* MAIN CONTENT */}
            <div className="flex-1 flex flex-col" style={{ marginLeft: 72 }}>
                {/* HEADER */}
                <DashboardHeader
                    title={menuItems.find(i => i.key === currentKey)?.label || 'Home'}
                    subtitle="Employee Dashboard"
                    icon={menuItems.find(i => i.key === currentKey)?.icon}
                    actions={
                        isCheckedIn ? (
                            <motion.button
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={handleCheckOut}
                                disabled={checkOutLoading}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 7,
                                    padding: '8px 18px', borderRadius: 11,
                                    cursor: checkOutLoading ? 'wait' : 'pointer',
                                    background: 'linear-gradient(135deg, #17493E 0%, #071915 100%)',
                                    color: '#DAF4E9', fontWeight: 800, fontSize: 13,
                                    fontFamily: 'Poppins, sans-serif',
                                    boxShadow: '0 8px 20px rgba(0,0,0,0.4)',
                                    border: '1px solid rgba(218,244,233,0.1)',
                                    opacity: checkOutLoading ? 0.7 : 1,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                }}
                            >
                                <MdCancel style={{ fontSize: 16 }} />
                                {checkOutLoading ? 'Checking out...' : 'Check Out'}
                            </motion.button>
                        ) : (
                            <motion.button
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={handleCheckIn}
                                disabled={checkInLoading}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 7,
                                    padding: '8px 18px', borderRadius: 11,
                                    cursor: checkInLoading ? 'wait' : 'pointer',
                                    background: 'linear-gradient(135deg, #203A31 0%, #17493E 100%)',
                                    color: '#DAF4E9', fontWeight: 800, fontSize: 13,
                                    fontFamily: 'Poppins, sans-serif',
                                    boxShadow: '0 8px 20px rgba(22,65,55,0.3)',
                                    border: '1px solid rgba(218,244,233,0.2)',
                                    opacity: checkInLoading ? 0.7 : 1,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                }}
                            >
                                <MdCheckCircle style={{ fontSize: 16 }} />
                                {checkInLoading ? 'Checking in...' : 'Check In'}
                            </motion.button>
                        )
                    }
                />

                {/* CONTENT */}
                <div className="flex-1 p-6 bg-transparent overflow-y-auto">
                    <Routes>
                        <Route
                            path="/"
                            element={
                                <EmployeeHome
                                    user={user}
                                    token={token}
                                    checkInTime={checkInTime}
                                    isCheckedIn={isCheckedIn}
                                />
                            }
                        />
                        <Route path="tasks" element={<TaskList userId={userId} token={token} compact={false} />} />
                        <Route path="meetings" element={<EmployeeMeetingDashboard userId={userId} token={token} />} />
                        <Route path="chat" element={<ModernChatPanel userId={userId} userName={user?.name} userAvatar={user?.avatar} token={token} />} />
                        <Route path="announcements" element={<AnnouncementManagerPanel token={token} isAdmin={false} />} />
                        <Route path="events" element={<EventManager token={token} isAdmin={false} />} />
                        <Route path="fines" element={<MyFinesPanel token={token} />} />
                        <Route path="screen-monitoring" element={<ScreenMonitoring user={user} />} />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </div>
            </div>
        </div>
    );
}

// --- Employee Home Component ---
const EmployeeHome = ({ user, token, checkInTime, isCheckedIn }) => {
    const [stats, setStats] = useState({
        tasksCompleted: 0,
        upcomingMeetings: 0,
        pendingTasks: 0,
        totalFines: 0
    });
    const [activityData, setActivityData] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        if (!token) return;
        try {
            setLoading(true);
            const [tasksRes, meetingsRes, finesRes, logsRes] = await Promise.all([
                api.get('/api/tasks/my', authHeader(token)).catch(() => ({ data: [] })),
                api.get('/api/meetings/categories', authHeader(token)).catch(() => ({ data: { upcoming: [] } })),
                api.get('/api/fines/my', authHeader(token)).catch(() => ({ data: [] })),
                api.get('/api/activitylogs/my', authHeader(token)).catch(() => ({ data: [] })),
            ]);

            const tasks = tasksRes.data || [];
            const logs = logsRes.data || [];
            
            setStats({
                tasksCompleted: tasks.filter(t => t.status === 'completed').length,
                pendingTasks: tasks.filter(t => t.status !== 'completed').length,
                upcomingMeetings: (meetingsRes.data?.upcoming || []).length,
                totalFines: (finesRes.data || []).filter(f => !f.isPaid).reduce((s, f) => s + f.amount, 0),
            });

            // Process real activity logs for the graph
            const last7Days = [];
            for (let i = 6; i >= 0; i--) {
                const date = moment().subtract(i, 'days');
                const activityCount = logs.filter(log => 
                    moment(log.createdAt || log.timestamp).isSame(date, 'day')
                ).length;
                
                last7Days.push({
                    name: date.format('ddd'),
                    completed: activityCount
                });
            }
            setActivityData(last7Days);

        } catch (error) {
            console.error("Failed to fetch dashboard stats", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, [token]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
                <div className="w-12 h-12 border-4 border-[#17493E] border-t-[#DAF4E9] rounded-full animate-spin"></div>
                <p className="text-[#DAF4E9]/60 font-medium animate-pulse">Loading overview...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Welcome Banner */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="p-8 bg-[#1A2E26]/80 backdrop-blur-3xl rounded-3xl shadow-2xl border border-[#DAF4E9]/20 hover:border-[#DAF4E9]/40 transition-all duration-300 relative overflow-hidden group"
            >
                <div className="absolute inset-0 bg-gradient-to-r from-[#17493E]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
                    <div>
                        <h1 className="text-4xl font-black text-white mb-2 font-[poppins] tracking-tight">
                            Welcome back, <span className="text-[#DAF4E9] drop-shadow-[0_0_15px_rgba(218,244,233,0.3)]">{user?.name}</span>
                        </h1>
                        <p className="text-[#DAF4E9]/60 text-lg font-medium max-w-2xl">
                            Your portal for tasks, meetings, and real-time collaboration
                        </p>
                    </div>
                    <div className="flex flex-col items-end gap-3">
                        <div className={`flex items-center gap-3 px-5 py-2.5 rounded-2xl backdrop-blur-md border ${isCheckedIn ? 'bg-[#17493E]/30 border-[#DAF4E9]/30' : 'bg-red-500/10 border-red-500/20'}`}>
                            <div className={`w-3 h-3 rounded-full animate-pulse ${isCheckedIn ? 'bg-emerald-400 shadow-[0_0_10px_#10b981]' : 'bg-red-400 shadow-[0_0_10px_#ef4444]'}`} />
                            <span className={`font-bold text-sm tracking-wide uppercase ${isCheckedIn ? 'text-emerald-400' : 'text-red-400'}`}>
                                {isCheckedIn ? 'Active Session' : 'Offline'}
                            </span>
                        </div>
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={fetchStats}
                            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[#DAF4E9]/80 text-sm font-semibold transition-all"
                        >
                            <IoRefresh className="w-4 h-4" />
                            Refresh Stats
                        </motion.button>
                    </div>
                </div>
            </motion.div>

            {/* Stat Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                    title="Pending Tasks" 
                    value={stats.pendingTasks} 
                    icon={<FileSyncOutlined />} 
                    color="yellow" 
                    delay={0.1}
                />
                <StatCard 
                    title="Completed Tasks" 
                    value={stats.tasksCompleted} 
                    icon={<CheckCircleOutlined />} 
                    color="green" 
                    delay={0.2}
                />
                <StatCard 
                    title="Upcoming Meetings" 
                    value={stats.upcomingMeetings} 
                    icon={<VideoCameraOutlined />} 
                    color="indigo" 
                    delay={0.3}
                />
                <StatCard 
                    title="Unpaid Fines" 
                    value={stats.totalFines} 
                    prefix="PKR "
                    icon={<AuditOutlined />} 
                    color="red" 
                    delay={0.4}
                />
            </div>

            {/* Interactive Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Performance Chart */}
                <div className="lg:col-span-2">
                    <ModernApexChart 
                        data={activityData}
                        title="Your Productivity Trend"
                        dataKey="completed"
                        color="#17493E"
                    />
                </div>

                {/* Session Card */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-[#1A2E26]/60 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 p-8 flex flex-col justify-between hover:border-[#DAF4E9]/40 transition-all shadow-2xl group"
                >
                    <div>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-3 bg-[#17493E]/30 rounded-2xl border border-[#DAF4E9]/20">
                                <FaClock className="text-[#DAF4E9] w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-white font-bold text-xl uppercase tracking-tight">Session Status</h3>
                                <p className="text-[#DAF4E9]/40 text-xs font-semibold">Your current work session</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5 group-hover:border-[#DAF4E9]/10 transition-all">
                                <span className="text-[#DAF4E9]/60 font-medium">Status</span>
                                <span className={`font-black tracking-wider uppercase text-sm ${isCheckedIn ? 'text-emerald-400' : 'text-slate-500'}`}>
                                    {isCheckedIn ? 'Online' : 'Offline'}
                                </span>
                            </div>
                            {checkInTime && (
                                <div className="flex justify-between items-center p-4 bg-black/40 rounded-2xl border border-white/5 group-hover:border-[#DAF4E9]/20 transition-all shadow-inner">
                                    <span className="text-[#DAF4E9]/60 font-medium">Check-in Time</span>
                                    <span className="text-white font-bold">{moment(checkInTime).format('hh:mm A')}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-8">
                        <AttendanceMark token={token} compact />
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

// --- Not Found Page ---
const NotFound = () => (
    <div className="text-white p-8">Employee Feature Not Found.</div>
);