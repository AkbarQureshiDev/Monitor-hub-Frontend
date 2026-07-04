import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Table, Popconfirm, message } from 'antd';
import { 
    WalletOutlined, 
    ExclamationCircleOutlined, 
    CheckCircleOutlined, 
    HistoryOutlined,
    SafetyCertificateOutlined,
    ClockCircleOutlined,
    FileProtectOutlined
} from '@ant-design/icons';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import { Spinner } from '../../shared/components/ui/spinner';
import { motion } from 'framer-motion';
import { MdAttachMoney } from 'react-icons/md';
import moment from 'moment';
import { api, authHeader } from '../../shared/utils/api';

export default function MyFinesPanel({ token }) {
    const [fines, setFines] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchMyFines = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/fines/my', authHeader(token));
            setFines(res.data);
        } catch (error) {
            message.error(error.response?.data?.error || 'Failed to fetch your fines.');
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => { fetchMyFines(); }, [fetchMyFines]);

    const handleMarkAsPaid = async (fineId) => {
        try {
            await api.put(`/api/fines/${fineId}/paid`, {}, authHeader(token));
            message.success('Fine marked as paid!');
            setFines(prev => prev.filter(f => f._id !== fineId));
        } catch (error) {
            message.error(error.response?.data?.error || 'Failed to update fine status.');
        }
    };

    const stats = useMemo(() => ({
        total: fines.reduce((s, f) => s + f.amount, 0),
        unpaid: fines.filter(f => !f.isPaid).length,
        paid: fines.filter(f => f.isPaid).length,
        count: fines.length,
    }), [fines]);

    const columns = [
        {
            title: <span style={thStyle}>Incident / Reason</span>,
            dataIndex: 'reason',
            key: 'reason',
            render: (text) => (
                <div className="flex flex-col">
                    <span className="text-[#DAF4E9] font-poppins font-bold text-sm tracking-tight">{text}</span>
                    <span className="text-[#DAF4E9]/30 text-[9px] font-black uppercase tracking-widest mt-0.5">Operational Variance</span>
                </div>
            ),
        },
        {
            title: <span style={thStyle}>Penalty Amount</span>,
            dataIndex: 'amount',
            key: 'amount',
            render: (amt) => (
                <div className="flex flex-col">
                    <span className="text-[#DAF4E9] font-black text-lg tracking-tighter">
                        PKR {amt?.toLocaleString()}
                    </span>
                    <div className="w-8 h-0.5 bg-red-500/30 rounded-full mt-1"></div>
                </div>
            ),
        },
        {
            title: <span style={thStyle}>Status</span>,
            dataIndex: 'isPaid',
            key: 'status',
            render: (paid) => (
                <div className={`
                    inline-flex items-center gap-2 px-3 py-1 rounded-full border transition-all duration-300
                    ${paid ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.1)]'}
                `}>
                    <div className={`w-1.5 h-1.5 rounded-full ${paid ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]' : 'bg-red-400 shadow-[0_0_8px_#ef4444] animate-pulse'}`} />
                    <span className="text-[10px] font-black uppercase tracking-widest">{paid ? 'Settled' : 'Pending'}</span>
                </div>
            ),
        },
        {
            title: <span style={thStyle}>Authorized By</span>,
            dataIndex: ['assignedBy', 'name'],
            key: 'assignedBy',
            render: (text) => (
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-[#17493E]/40 flex items-center justify-center text-[#DAF4E9] text-[10px] font-black border border-white/5">
                        {text?.charAt(0) || 'A'}
                    </div>
                    <span className="text-[#DAF4E9]/60 font-poppins font-bold text-xs">{text || 'System Admin'}</span>
                </div>
            ),
        },
        {
            title: <span style={thStyle}>Log Date</span>,
            dataIndex: 'createdAt',
            key: 'date',
            render: (d) => (
                <div className="flex items-center gap-2 text-[#DAF4E9]/40 font-black text-[11px] tracking-widest">
                    <ClockCircleOutlined className="text-[10px]" />
                    {moment(d).format('MMM DD, YYYY')}
                </div>
            ),
        },
        {
            title: <span style={thStyle}>Actions</span>,
            key: 'action',
            render: (_, record) => !record.isPaid ? (
                <Popconfirm 
                    title="Settlement Confirmation" 
                    description="Confirm manual payment settlement for this entry?"
                    onConfirm={() => handleMarkAsPaid(record._id)} 
                    okText="Confirm" 
                    cancelText="Dismiss"
                    className="custom-popconfirm"
                >
                    <motion.button
                        whileHover={{ scale: 1.05 }} 
                        whileTap={{ scale: 0.95 }}
                        className="flex items-center gap-2 px-4 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500/20 transition-all"
                    >
                        <SafetyCertificateOutlined /> Settle Fine
                    </motion.button>
                </Popconfirm>
            ) : (
                <div className="text-emerald-500/30 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.2em]">
                    <CheckCircleOutlined /> Finalized
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            {/* Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                    title="Total Amount" 
                    value={stats.total} 
                    prefix="PKR "
                    icon={<WalletOutlined />} 
                    color="red" 
                />
                <StatCard 
                    title="Unpaid Fines" 
                    value={stats.unpaid} 
                    icon={<ExclamationCircleOutlined />} 
                    color="orange" 
                />
                <StatCard 
                    title="Paid Fines" 
                    value={stats.paid} 
                    icon={<CheckCircleOutlined />} 
                    color="green" 
                />
                <StatCard 
                    title="Total Records" 
                    value={stats.count} 
                    icon={<HistoryOutlined />} 
                    color="blue" 
                />
            </div>

            {/* Command Strip / Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
                <div className="flex items-center gap-6">
                    <div className="w-14 h-14 rounded-2xl bg-[#17493E] border border-white/10 flex items-center justify-center text-[#DAF4E9] shadow-2xl shadow-emerald-900/40">
                        <MdAttachMoney className="text-3xl" />
                    </div>
                    <div className="relative">
                        <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">My Fines</h2>
                        <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">View and manage your assigned fines</p>
                    </div>
                </div>
            </div>

            {/* Table Segment */}
            <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
                <Table
                    dataSource={fines}
                    columns={columns}
                    rowKey="_id"
                    loading={{ 
                        spinning: loading, 
                        indicator: <Spinner size="large" className="text-[#DAF4E9]" /> 
                    }}
                    pagination={fines.length > 0 ? { pageSize: 8, className: "custom-pagination", hideOnSinglePage: true } : false}
                    className="management-table"
                    locale={{ emptyText: <div className="p-10 text-[#DAF4E9]/30 font-black tracking-widest text-[10px] uppercase">No outstanding fines — keep it up!</div> }}
                    style={{ background: 'transparent' }}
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
