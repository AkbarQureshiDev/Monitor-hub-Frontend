import React, { useState, useEffect, useMemo } from 'react';
import { message, Modal, Input, Table } from 'antd';
import { 
    ClockCircleOutlined, 
    TeamOutlined,
    VideoCameraOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    PlayCircleOutlined,
    ThunderboltOutlined,
    AuditOutlined,
    FileSyncOutlined
} from '@ant-design/icons';
import { api, authHeader } from '../../shared/utils/api';
import moment from 'moment';
import { motion, AnimatePresence } from 'framer-motion';
import { MdVideoCall } from 'react-icons/md';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import { Spinner, Loading } from '../../shared/components/ui/spinner';

const { TextArea } = Input;

export default function EmployeeMeetingDashboard({ token, userId }) {
    const [meetings, setMeetings] = useState({ upcoming: [], live: [], completed: [] });
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('upcoming');
    const [selectedMeeting, setSelectedMeeting] = useState(null);
    const [detailsVisible, setDetailsVisible] = useState(false);
    const [noteContent, setNoteContent] = useState('');

    useEffect(() => {
        fetchMeetings();
        const interval = setInterval(fetchMeetings, 30000);
        return () => clearInterval(interval);
    }, [token]);

    const fetchMeetings = async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/meetings/categories', authHeader(token));
            setMeetings(response.data);
        } catch {
            console.error('Failed to fetch meetings');
        } finally {
            setLoading(false);
        }
    };

    const handleJoinMeeting = async (meeting) => {
        const id = meeting.meetingId || meeting._id;
        if (meeting.meetingLink) {
            try { await api.post(`/api/meetings/${id}/join`, {}, authHeader(token)); } catch {}
            window.open(meeting.meetingLink, '_blank');
        } else {
            message.info('Meeting link not available');
        }
    };

    const handleViewDetails = async (meeting) => {
        const id = meeting.meetingId || meeting._id;
        try {
            const response = await api.get(`/api/meetings/${id}/details`, authHeader(token));
            setSelectedMeeting(response.data);
            setDetailsVisible(true);
        } catch {
            message.error('Failed to load meeting details');
        }
    };

    const handleAddNote = async () => {
        if (!noteContent.trim()) { message.warning('Please enter note content'); return; }
        const id = selectedMeeting.meetingId || selectedMeeting._id;
        try {
            await api.post(`/api/meetings/${id}/notes`, { content: noteContent }, authHeader(token));
            message.success('Note added');
            setNoteContent('');
            handleViewDetails(selectedMeeting);
        } catch { message.error('Failed to add note'); }
    };

    const columns = [
        {
            title: 'Strategic Session',
            key: 'session',
            render: (_, record) => (
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#1C4C41] flex items-center justify-center text-[#DAF4E9] font-black border border-white/10 shadow-lg">
                        <VideoCameraOutlined />
                    </div>
                    <div>
                        <div className="font-bold text-[#DAF4E9] tracking-tight">{record.title}</div>
                        <div className="text-[9px] text-[#DAF4E9]/30 font-black uppercase tracking-[0.2em]">{record.meetingId}</div>
                    </div>
                </div>
            )
        },
        {
            title: 'Deployment',
            dataIndex: 'scheduledTime',
            key: 'scheduledTime',
            render: (time) => (
                <div className="flex flex-col">
                    <span className="text-[#DAF4E9] font-bold text-[11px] tracking-tight">
                        {moment(time).format('MMM DD, YYYY')}
                    </span>
                    <span className="text-[10px] text-[#DAF4E9]/40 font-black uppercase tracking-widest mt-0.5">
                        {moment(time).format('hh:mm A')}
                    </span>
                </div>
            )
        },
        {
            title: 'Classification',
            dataIndex: 'priority',
            key: 'priority',
            render: (p) => (
                <span className={`
                    px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all duration-300
                    ${p === 'urgent' ? 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 
                      p === 'high' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 
                      'bg-[#DAF4E9]/5 text-[#DAF4E9]/60 border-white/10'}
                `}>
                    {p}
                </span>
            )
        },
        {
            title: 'Operations',
            key: 'actions',
            render: (_, record) => (
                <div className="flex items-center gap-3">
                    {record.status === 'live' ? (
                        <button 
                            onClick={() => handleJoinMeeting(record)}
                            className="px-4 py-1.5 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-xl font-poppins font-black text-[10px] uppercase tracking-widest border border-[#DAF4E9]/20 shadow-xl transition-all flex items-center gap-2"
                        >
                            <PlayCircleOutlined className="animate-pulse" />
                            Ingress
                        </button>
                    ) : (
                        <button 
                            onClick={() => handleViewDetails(record)}
                            className="px-4 py-1.5 bg-white/5 hover:bg-white/10 text-[#DAF4E9]/80 rounded-xl font-poppins font-black text-[10px] uppercase tracking-widest border border-white/10 transition-all flex items-center gap-2"
                        >
                            <FileSyncOutlined />
                            Archives
                        </button>
                    )}
                </div>
            )
        }
    ];

    const tabs = [
        { key: 'upcoming',  label: 'Upcoming',  icon: <ClockCircleOutlined />,       count: meetings.upcoming.length },
        { key: 'live',      label: 'Live',       icon: <VideoCameraOutlined />,      count: meetings.live.length },
        { key: 'completed', label: 'Completed',  icon: <CheckCircleOutlined />,      count: meetings.completed.length },
    ];

    const currentList = meetings[activeTab] || [];

    return (
        <div className="space-y-6">
            {/* Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                    title="Upcoming" 
                    value={meetings.upcoming.length} 
                    icon={<ClockCircleOutlined />} 
                    color="blue" 
                />
                <StatCard 
                    title="Live Now" 
                    value={meetings.live.length} 
                    icon={<VideoCameraOutlined />} 
                    color="green" 
                />
                <StatCard 
                    title="Completed" 
                    value={meetings.completed.length} 
                    icon={<CheckCircleOutlined />} 
                    color="indigo" 
                />
                <StatCard 
                    title="Total Sessions" 
                    value={meetings.upcoming.length + meetings.live.length + meetings.completed.length} 
                    icon={<CalendarOutlined />} 
                    color="orange" 
                />
            </div>

            {/* Command Strip / Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
                <div className="flex items-center gap-6">
                    <div className="w-14 h-14 rounded-2xl bg-[#17493E] border border-white/10 flex items-center justify-center text-[#DAF4E9] shadow-2xl shadow-emerald-900/40">
                        <MdVideoCall className="text-3xl" />
                    </div>
                    <div className="relative">
                        <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Strategic Huddles</h2>
                        <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">Manage and access your collaborative sessions</p>
                    </div>
                </div>

                {/* Tab Bar */}
                <div className="flex gap-2 bg-black/40 backdrop-blur-xl p-1.5 rounded-2xl border border-white/5 shadow-inner">
                    {tabs.map(tab => (
                        <button 
                            key={tab.key} 
                            onClick={() => setActiveTab(tab.key)}
                            className={`
                                flex items-center gap-2.5 px-6 py-2.5 rounded-xl text-[11px] font-poppins font-black uppercase tracking-widest transition-all duration-300
                                ${activeTab === tab.key 
                                    ? 'bg-[#17493E] text-[#DAF4E9] shadow-lg border border-[#DAF4E9]/30 translate-y-[-2px]' 
                                    : 'bg-[#17493E]/10 text-[#DAF4E9]/40 hover:text-[#DAF4E9]/70 hover:bg-[#17493E]/20 border border-white/5'
                                }
                            `}
                        >
                            <span className={activeTab === tab.key ? 'animate-pulse' : ''}>{tab.icon}</span>
                            {tab.label}
                            {tab.count > 0 && (
                                <span className={`
                                    ml-1 px-1.5 py-0.5 rounded-md text-[9px] font-black
                                    ${activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-white/5 text-[#DAF4E9]/40'}
                                `}>
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table Segment */}
            <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
                {loading ? (
                    <div className="flex items-center justify-center text-[#DAF4E9]">
                        <Loading text="Synchronizing transmissions..." className="py-20" />
                    </div>
                ) : (
                    <Table
                        dataSource={currentList}
                        columns={columns}
                        rowKey={(record) => record.meetingId || record._id}
                        loading={false}
                        pagination={currentList.length > 0 ? { pageSize: 8, className: "custom-pagination", hideOnSinglePage: true } : false}
                        className="management-table"
                        locale={{ emptyText: <div className="p-10 text-[#DAF4E9]/30 font-black tracking-widest text-[10px] uppercase">No {activeTab} huddles scheduled</div> }}
                    />
                )}
            </div>

            <style>{`
                .management-table .ant-table { background: transparent !important; }
                .management-table .ant-table-thead > tr > th {
                    background: black !important;
                    color: rgba(218, 244, 233, 0.6) !important;
                    font-family: 'Poppins', sans-serif !important;
                    font-weight: 900 !important;
                    font-size: 11px !important;
                    text-transform: capitalize !important;
                    padding: 24px !important;
                    border-bottom: none !important;
                }
                .management-table .ant-table-tbody > tr > td {
                    background: rgba(255, 255, 255, 0.02) !important;
                    border-bottom: 1px solid rgba(255,255,255,0.05) !important;
                    padding: 20px 24px !important;
                    color: #DAF4E9 !important;
                }
                .management-table .ant-table-tbody > tr:hover > td {
                    background: rgba(255, 255, 255, 0.05) !important;
                }
                .management-table .ant-table-placeholder {
                    background: transparent !important;
                    border: none !important;
                }
                .custom-pagination .ant-pagination-item {
                    background: rgba(255, 255, 255, 0.05) !important;
                    border: 1px solid rgba(255, 255, 255, 0.1) !important;
                    border-radius: 10px !important;
                }
                .custom-pagination .ant-pagination-item a { color: #DAF4E9 !important; }
                .custom-pagination .ant-pagination-item-active { border-color: #17493E !important; background: #17493E !important; }
                .custom-pagination .ant-pagination-prev button, .custom-pagination .ant-pagination-next button {
                    background: rgba(255, 255, 255, 0.05) !important;
                    border: 1px solid rgba(255, 255, 255, 0.1) !important;
                    color: #DAF4E9 !important;
                    border-radius: 10px !important;
                }
                .glass-modal .ant-modal-content {
                    background: rgba(15, 23, 21, 0.92) !important;
                    backdrop-filter: blur(40px) !important;
                    border: 1px solid rgba(255, 255, 255, 0.08) !important;
                    border-radius: 2.5rem !important;
                    padding: 32px !important;
                }
                .glass-input {
                    background: rgba(255, 255, 255, 0.05) !important;
                    border: 1px solid rgba(255, 255, 255, 0.1) !important;
                    border-radius: 1.5rem !important;
                    color: #DAF4E9 !important;
                    padding: 16px !important;
                    font-family: 'Poppins', sans-serif !important;
                }
                .ant-modal-mask {
                    backdrop-filter: blur(12px) !important;
                    background: rgba(0, 0, 0, 0.4) !important;
                }
                .ant-modal-close { color: #DAF4E9 !important; top: 20px !important; right: 20px !important; }
            `}</style>

            {/* Details Modal (Unchanged functionality, updated styling) */}
            <Modal 
                title={null} 
                open={detailsVisible} 
                onCancel={() => setDetailsVisible(false)} 
                footer={null} 
                width={600} 
                className="glass-modal" 
                centered
            >
                {selectedMeeting && (
                    <div className="space-y-8 text-left">
                        <div className="text-center border-b border-white/10 pb-6 px-4">
                             <div className="w-16 h-16 rounded-2xl bg-[#17493E]/20 flex items-center justify-center text-[#DAF4E9] mx-auto mb-4 border border-[#DAF4E9]/20 shadow-2xl">
                                 <FileSyncOutlined className="text-3xl" />
                             </div>
                             <h2 className="text-[#DAF4E9] text-3xl font-poppins font-black capitalize tracking-tighter">{selectedMeeting.title}</h2>
                             <div className="w-12 h-1 bg-gradient-to-r from-[#17493E] to-transparent mx-auto mt-2 rounded-full"></div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                                { label: 'Operational Time', val: moment(selectedMeeting.scheduledTime).format('MMM DD, YYYY HH:mm'), icon: <ClockCircleOutlined /> },
                                { label: 'Directive Duration', val: `${selectedMeeting.duration} Minutes`, icon: <ThunderboltOutlined /> },
                                { label: 'Session Host', val: selectedMeeting.host?.name || 'System Admin', icon: <TeamOutlined /> },
                                { label: 'Classification', val: selectedMeeting.priority, icon: <AuditOutlined />, uppercase: true },
                            ].map((item, idx) => (
                                <div key={idx} className="bg-white/5 p-4 rounded-2xl border border-white/10 flex items-center gap-4 group hover:bg-white/10 transition-all">
                                     <div className="w-10 h-10 rounded-xl bg-[#17493E]/20 flex items-center justify-center text-[#DAF4E9] border border-white/5 group-hover:scale-110 transition-transform">
                                         {item.icon}
                                     </div>
                                     <div className="flex flex-col">
                                         <span className="text-[#DAF4E9]/30 text-[9px] font-black uppercase tracking-widest">{item.label}</span>
                                         <span className={`text-[#DAF4E9] font-bold text-sm ${item.uppercase ? 'uppercase' : ''}`}>{item.val}</span>
                                     </div>
                                </div>
                            ))}
                        </div>

                        {selectedMeeting.description && (
                            <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10">
                                <h4 className="text-[#DAF4E9]/30 text-[10px] font-black uppercase tracking-widest mb-3">Operational Directives</h4>
                                <p className="text-[#DAF4E9] text-sm leading-relaxed font-poppins font-medium opacity-80">
                                    {selectedMeeting.description}
                                </p>
                            </div>
                        )}

                        <div className="space-y-4 pt-4 border-t border-white/10">
                            <h4 className="text-[#DAF4E9]/40 text-[10px] font-black uppercase tracking-[0.2em]">Transmission Notes</h4>
                            <TextArea 
                                rows={4} 
                                placeholder="Enter operational notes for this session..." 
                                value={noteContent} 
                                onChange={e => setNoteContent(e.target.value)}
                                className="glass-input !h-32"
                            />
                            <motion.button 
                                whileHover={{ scale: 1.02 }} 
                                whileTap={{ scale: 0.98 }} 
                                onClick={handleAddNote}
                                className="w-full py-4 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-xs capitalize tracking-widest border border-white/10 shadow-2xl transition-all flex items-center justify-center gap-3"
                            >
                                <PlayCircleOutlined />
                                Archive Transmission Note
                            </motion.button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
