import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Select, message, Table } from 'antd';
import { Spinner } from '../../shared/components/ui/spinner';
import { motion } from 'framer-motion';
import { 
  ProjectOutlined, 
  CheckCircleOutlined, 
  SyncOutlined, 
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import { MdList } from 'react-icons/md';
import moment from 'moment';
import { api, authHeader } from '../../shared/utils/api';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';

const { Option } = Select;

export default function TaskList({ token }) {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchTasks = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const res = await api.get('/api/tasks/my', authHeader(token));
            setTasks(res.data || []);
        } catch (error) {
            message.error(error.response?.data?.error || 'Failed to fetch tasks');
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => { fetchTasks(); }, [fetchTasks]);

    const handleStatusChange = async (taskId, newStatus) => {
        try {
            await api.put(`/api/tasks/status/${taskId}`, { status: newStatus }, authHeader(token));
            setTasks(prev => prev.map(t => t._id === taskId ? { ...t, status: newStatus } : t));
            message.success(`Status updated to ${newStatus}`);
        } catch {
            message.error('Status update failed');
        }
    };

    const stats = useMemo(() => ({
        total: tasks.length,
        completed: tasks.filter(t => t.status === 'completed').length,
        inProgress: tasks.filter(t => t.status === 'in-progress').length,
        overdue: tasks.filter(t => t.status !== 'completed' && moment(t.dueDate).isBefore(moment(), 'day')).length,
    }), [tasks]);

    const columns = [
        {
            title: <span style={thStyle}>Task</span>,
            dataIndex: 'title',
            key: 'title',
            render: (text, record) => (
                <div className="flex flex-col">
                    <span className="text-[#DAF4E9] font-poppins font-bold text-sm tracking-tight">{text}</span>
                    <span className="text-[#DAF4E9]/30 text-[9px] font-black capitalize truncate max-w-[200px]">{record.description}</span>
                </div>
            ),
        },
        {
            title: <span style={thStyle}>Status</span>,
            dataIndex: 'status',
            key: 'status',
            render: (status, record) => (
                <Select
                    value={status}
                    variant="borderless"
                    style={{ minWidth: 140 }}
                    className="task-status-select"
                    onChange={(val) => handleStatusChange(record._id, val)}
                >
                    <Option value="in-progress"><span style={{ color: '#93c5fd', fontFamily: 'Poppins,sans-serif', fontSize: 13 }}>In Progress</span></Option>
                    <Option value="completed"><span style={{ color: '#34d399', fontFamily: 'Poppins,sans-serif', fontSize: 13 }}>Completed</span></Option>
                    <Option value="pending"><span style={{ color: '#fb923c', fontFamily: 'Poppins,sans-serif', fontSize: 13 }}>Pending</span></Option>
                </Select>
            ),
        },
        {
            title: <span style={thStyle}>Due Date</span>,
            dataIndex: 'dueDate',
            key: 'dueDate',
            render: (date) => {
                const overdue = moment(date).isBefore(moment(), 'day') && tasks.find(t => t.dueDate === date)?.status !== 'completed';
                return (
                    <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-poppins font-black tracking-widest ${overdue ? 'text-red-400' : 'text-[#DAF4E9]/60'}`}>
                            {moment(date).format("MMM D, YYYY")}
                        </span>
                        {overdue && <ExclamationCircleOutlined className="text-red-500 animate-pulse text-[10px]" />}
                    </div>
                );
            },
        },
        {
            title: <span style={thStyle}>Assigned By</span>,
            dataIndex: ['assignedBy', 'name'],
            key: 'assignedBy',
            render: (text) => (
                <span className="text-[#DAF4E9] font-bold text-[11px] tracking-tight">{text || 'System Admin'}</span>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            {/* Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                    title="Total Tasks" 
                    value={stats.total} 
                    icon={<ProjectOutlined />} 
                    color="blue" 
                />
                <StatCard 
                    title="Completed" 
                    value={stats.completed} 
                    icon={<CheckCircleOutlined />} 
                    color="green" 
                />
                <StatCard 
                    title="In Progress" 
                    value={stats.inProgress} 
                    icon={<SyncOutlined />} 
                    color="orange" 
                />
                <StatCard 
                    title="Overdue" 
                    value={stats.overdue} 
                    icon={<ExclamationCircleOutlined />} 
                    color="red" 
                />
            </div>

            {/* Command Strip / Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
                <div className="flex items-center gap-6">
                    <div className="w-14 h-14 rounded-2xl bg-[#17493E] border border-white/10 flex items-center justify-center text-[#DAF4E9] shadow-2xl shadow-emerald-900/40">
                        <MdList className="text-3xl" />
                    </div>
                    <div className="relative">
                        <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Mission Control</h2>
                        <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">Operational task management & tracking</p>
                    </div>
                </div>
            </div>

            {/* Table Segment */}
            <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
                <Table
                    dataSource={tasks}
                    columns={columns}
                    rowKey="_id"
                    loading={{ 
                        spinning: loading, 
                        indicator: <Spinner size="large" className="text-[#DAF4E9]" /> 
                    }}
                    pagination={tasks.length > 0 ? { pageSize: 8, className: "custom-pagination", hideOnSinglePage: true } : false}
                    className="management-table"
                    locale={{ emptyText: <div className="p-10 text-[#DAF4E9]/30 font-black tracking-widest text-[10px] uppercase">No directives assigned yet</div> }}
                />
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
                /* Custom Select in Table */
                .task-status-select .ant-select-selector {
                    background: rgba(255, 255, 255, 0.05) !important;
                    border: 1px solid rgba(255, 255, 255, 0.1) !important;
                    border-radius: 12px !important;
                    color: #DAF4E9 !important;
                    font-weight: 700 !important;
                    font-size: 11px !important;
                    text-transform: uppercase !important;
                    letter-spacing: 0.1em !important;
                    padding: 0 16px !important;
                    height: 36px !important;
                    display: flex !important;
                    align-items: center !important;
                    transition: all 0.3s ease !important;
                }
                .task-status-select:hover .ant-select-selector {
                    border-color: rgba(218, 244, 233, 0.3) !important;
                    background: rgba(255, 255, 255, 0.1) !important;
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
            `}</style>
        </div>
    );
}

const thStyle = {
    color: 'rgba(148,163,184,0.7)', fontFamily: 'Poppins,sans-serif',
    fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
};
