import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Button,
  Modal,
  Form,
  InputNumber,
  Input,
  Select,
  Popconfirm,
  message,
  Table
} from 'antd';
import { 
  DollarOutlined, 
  PlusOutlined, 
  DeleteOutlined, 
  EditOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  UserOutlined,
  SearchOutlined,
  FileSyncOutlined,
  HistoryOutlined,
  AuditOutlined
} from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import { api, authHeader } from '../../shared/utils/api';
import { Spinner, Loading } from '../../shared/components/ui/spinner';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import moment from 'moment';

const { Option } = Select;
const { TextArea } = Input;

export default function FineManager({ token }) {
  const [fines, setFines] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingFine, setEditingFine] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [form] = Form.useForm();

  /* ================= FETCH DATA ================= */
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, finesRes] = await Promise.all([
        api.get('/api/admin/employees', authHeader(token)),
        api.get('/api/fines', authHeader(token))
      ]);

      setUsers(usersRes.data);
      setFines(finesRes.data.map(f => ({ ...f, key: f._id })));
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to load fines.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { 
    loadData(); 
  }, [loadData]);

  /* ================= SUMMARY STATS ================= */
  const stats = useMemo(() => {
    const totalAmount = fines.reduce((sum, fine) => sum + fine.amount, 0);
    const unpaidCount = fines.filter(f => !f.isPaid).length;
    const paidCount = fines.filter(f => f.isPaid).length;
    const totalPenalties = fines.length;
    
    return { totalAmount, unpaidCount, paidCount, totalPenalties };
  }, [fines]);

  /* ================= ACTIONS ================= */
  const handleOpenCreate = () => {
    setEditingFine(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleOpenEdit = (fine) => {
    setEditingFine(fine);
    const userId = fine.userId?._id || fine.userId;
    form.setFieldsValue({
      userId,
      reason: fine.reason,
      amount: fine.amount,
    });
    setIsModalVisible(true);
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      if (editingFine) {
        await api.put(`/api/fines/${editingFine._id}`, values, authHeader(token));
        message.success('Fine updated.');
      } else {
        await api.post('/api/fines', values, authHeader(token));
        message.success('Fine assigned.');
      }
      setIsModalVisible(false);
      loadData();
    } catch (err) {
      message.error(err.response?.data?.error || 'Operation failed.');
    } finally {
      setLoading(false);
    }
  };

  const markPaid = async (id) => {
    try {
      await api.put(`/api/fines/${id}/paid`, {}, authHeader(token));
      message.success('Fine marked as paid.');
      loadData();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update fine status.');
    }
  };

  const deleteFine = async (id) => {
    try {
      await api.delete(`/api/fines/${id}`, authHeader(token));
      message.success('Fine deleted.');
      setFines(prev => prev.filter(f => f._id !== id));
    } catch (err) {
      message.error(err.response?.data?.error || 'Delete failed.');
    }
  };

  /* ================= UI RENDERERS ================= */
  const filteredFines = fines.filter(fine => {
    const searchLower = searchText.toLowerCase();
    const employeeName = fine.userId?.name?.toLowerCase() || '';
    const reason = fine.reason?.toLowerCase() || '';
    return employeeName.includes(searchLower) || reason.includes(searchLower);
  });

  const columns = [
    {
      title: 'Employee',
      key: 'employee',
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#1C4C41] border border-white/10 flex items-center justify-center text-[#DAF4E9] text-[11px] font-black">
            {row.userId?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex flex-col">
            <span className="text-[#DAF4E9] font-poppins font-bold text-sm tracking-tight">{row.userId?.name}</span>
            <span className="text-[#DAF4E9]/30 text-[9px] font-black uppercase tracking-widest leading-none">Employee ID: {row.userId?._id?.slice(-6)}</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      key: 'reason',
      render: (reason) => (
        <span className="text-[#DAF4E9]/60 font-medium text-xs font-poppins truncate max-w-[250px] block">
          {reason}
        </span>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount) => (
        <div className="flex flex-col">
          <span className="text-[#FFAF3F] font-poppins font-black text-sm tracking-tight">PKR {amount.toLocaleString()}</span>
          <span className="text-[#DAF4E9]/20 text-[9px] font-bold uppercase tracking-widest">Base Regulation</span>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'isPaid',
      key: 'status',
      render: (isPaid) => (
        <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/5 font-poppins font-black text-[9px] uppercase tracking-widest ${isPaid ? 'bg-green-500/10 text-[#DAF4E9]' : 'bg-red-500/10 text-red-400'}`}>
          {isPaid ? <CheckCircleOutlined /> : <ExclamationCircleOutlined className="animate-pulse" />}
          {isPaid ? 'Paid' : 'Unpaid'}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          {!record.isPaid && (
            <Popconfirm 
              title="Mark this fine as paid?" 
              onConfirm={() => markPaid(record._id)}
              okText="Yes"
              cancelText="No"
              overlayClassName="modern-popconfirm"
            >
              <button className="w-8 h-8 rounded-xl bg-green-500/10 hover:bg-green-500/20 text-[#DAF4E9] border border-green-500/20 flex items-center justify-center transition-all">
                <CheckCircleOutlined className="text-xs" />
              </button>
            </Popconfirm>
          )}
          <button 
            onClick={() => handleOpenEdit(record)}
            className="w-8 h-8 rounded-xl bg-[#DAF4E9]/10 hover:bg-[#DAF4E9]/20 text-[#DAF4E9] border border-white/10 flex items-center justify-center transition-all"
          >
            <EditOutlined className="text-xs" />
          </button>
          <Popconfirm
            title="Delete this fine?"
            onConfirm={() => deleteFine(record._id)}
            okText="Delete"
            cancelText="Cancel"
            overlayClassName="modern-popconfirm"
          >
            <button className="w-8 h-8 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 flex items-center justify-center transition-all">
              <DeleteOutlined className="text-xs" />
            </button>
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Fines" value={stats.totalPenalties} icon={<AuditOutlined />} color="blue" />
        <StatCard title="Unpaid Fines" value={stats.unpaidCount} icon={<ExclamationCircleOutlined />} color="red" />
        <StatCard title="Paid Fines" value={stats.paidCount} icon={<CheckCircleOutlined />} color="green" />
        <StatCard title="Total Amount" value={stats.totalAmount} prefix="PKR " icon={<DollarOutlined />} color="orange" />
      </div>

      {/* Control Center Strip */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
        <div className="relative">
          <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Fine Manager</h2>
          <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">Manage employee fines and tracking</p>
        </div>
        
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative group w-full sm:w-72">
            <SearchOutlined className="absolute left-6 top-1/2 -translate-y-1/2 text-[#DAF4E9]/20 group-focus-within:text-[#DAF4E9] transition-all" />
            <input
              placeholder="Filter archives..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full pl-14 pr-6 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-[#DAF4E9] placeholder-[#DAF4E9]/20 focus:outline-none focus:border-[#DAF4E9]/40 transition-all font-poppins text-xs"
            />
          </div>
          <button
            onClick={handleOpenCreate}
            className="px-8 py-3.5 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-[11px] capitalize tracking-widest border border-[#DAF4E9]/20 shadow-2xl transition-all flex items-center gap-3"
          >
            <PlusOutlined className="text-lg" />
            Assign Fine
          </button>
        </div>
      </div>

      <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
        {loading ? (
          <div className="flex items-center justify-center">
            <Loading 
              text="Decrypting financial archives..." 
              className="py-20"
            />
          </div>
        ) : (
          <Table
            dataSource={filteredFines}
            columns={columns}
            loading={false}
            pagination={filteredFines.length > 0 ? { pageSize: 8, className: "custom-pagination", hideOnSinglePage: true } : false}
            className="management-table"
            locale={{ emptyText: "No financial records found" }}
          />
        )}
      </div>

      {/* Strategic Interface Modal */}
      <Modal
        title={null}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={500}
        centered
        className="glass-modal"
        destroyOnClose
      >
        <div className="p-1">
          <div className="!mb-6 text-center">
             <h1 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">
               {editingFine ? "Edit Fine" : "Assign Fine"}
             </h1>
             <div className="w-16 h-1 bg-gradient-to-r from-[#17493E] to-transparent mx-auto mt-2 rounded-full"></div>
          </div>
          <Form 
            form={form} 
            layout="vertical" 
            onFinish={handleSubmit}
            requiredMark={false}
          >
            <Form.Item 
              name="userId" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Employee</span>}
              rules={[{ required: true, message: "'employee' is required" }]}
              className="!mb-3"
            >
              <Select 
                placeholder="Select agent for enforcement..." 
                className="glass-select" 
                popupClassName="glass-dropdown"
                showSearch
                optionFilterProp="children"
              >
                {users.map(u => (
                  <Option key={u._id} value={u._id}>{u.name}</Option>
                ))}
              </Select>
            </Form.Item>
            
            <Form.Item 
              name="amount" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Amount (PKR)</span>}
              rules={[{ required: true, message: "'amount' is required" }]}
              className="!mb-3"
            >
              <InputNumber 
                className="glass-input w-full"
                placeholder="Enter amount (e.g. 1000)"
                formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              />
            </Form.Item>

            <Form.Item 
              name="reason" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Reason</span>}
              rules={[{ required: true, message: "'reason' is required" }]}
              className="!mb-6"
            >
              <TextArea 
                placeholder="Declare infraction details..." 
                className="glass-input !h-24" 
              />
            </Form.Item>

            <Form.Item className="mb-0">
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-xs capitalize tracking-widest border border-white/10 shadow-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? <Spinner size="small" className="text-[#DAF4E9]" /> : <DollarOutlined />}
                {loading ? "Saving..." : editingFine ? "Update Fine" : "Assign Fine"}
              </button>
            </Form.Item>
          </Form>
        </div>
      </Modal>

      <style>{`
        .management-table .ant-table { background: transparent !important; }
        .management-table .ant-table-thead > tr > th {
          background: #000000 !important;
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
          font-family: 'Poppins', sans-serif !important;
        }
        .management-table .ant-table-tbody > tr:hover > td {
          background: rgba(255, 255, 255, 0.05) !important;
        }
        .management-table .ant-table-placeholder {
          background: transparent !important;
          border: none !important;
        }
        .management-table .ant-empty-description {
          color: rgba(218, 244, 233, 0.3) !important;
          font-family: 'Poppins', sans-serif !important;
          font-weight: 900 !important;
          text-transform: uppercase !important;
          letter-spacing: 2px !important;
          font-size: 10px !important;
        }
        .ant-modal-mask {
          backdrop-filter: blur(12px) !important;
          background: rgba(0, 0, 0, 0.4) !important;
        }
        .glass-modal .ant-modal-content {
          background: rgba(15, 23, 21, 0.8) !important;
          backdrop-filter: blur(40px) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 2.5rem !important;
          padding: 32px !important;
        }
        .glass-input {
          background: rgba(255, 255, 255, 0.05) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 1rem !important;
          color: #DAF4E9 !important;
          font-family: 'Poppins', sans-serif !important;
          padding: 10px 16px !important;
        }
        .glass-input:focus, .glass-input:focus-within {
          border-color: #17493E !important;
          box-shadow: none !important;
        }
        .glass-input input {
          background: transparent !important;
          color: #DAF4E9 !important;
        }
        .glass-input input::placeholder {
          color: rgba(218, 244, 233, 0.2) !important;
        }
        .glass-select .ant-select-selector {
          background: rgba(255, 255, 255, 0.05) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 1rem !important;
          color: #DAF4E9 !important;
          height: 50px !important;
          display: flex !important;
          align-items: center !important;
        }
        .glass-dropdown {
          background: #0F1715 !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 1rem !important;
        }
        .glass-dropdown .ant-select-item {
          color: rgba(218, 244, 233, 0.6) !important;
          font-family: 'Poppins', sans-serif !important;
        }
        .glass-dropdown .ant-select-item-option-selected {
          background: #184A3F !important;
          color: #DAF4E9 !important;
        }
        .ant-form-item { margin-bottom: 12px !important; }
        .ant-form-item-label { padding-bottom: 4px !important; }
        .ant-form-item-explain, .ant-form-item-extra {
          display: none !important;
        }
        .ant-modal-close {
          color: #DAF4E9 !important;
          top: 20px !important;
          right: 20px !important;
        }
        .custom-pagination .ant-pagination-item {
          background: transparent !important;
          border-color: rgba(255,255,255,0.1) !important;
        }
        .custom-pagination .ant-pagination-item a {
          color: #DAF4E9 !important;
          opacity: 0.5 !important;
        }
        .custom-pagination .ant-pagination-item-active {
          border-color: #DAF4E9 !important;
          background: #DAF4E9 !important;
        }
        .custom-pagination .ant-pagination-item-active a {
          color: #000 !important;
          opacity: 1 !important;
        }
        .custom-pagination .ant-pagination-prev button,
        .custom-pagination .ant-pagination-next button {
          color: #DAF4E9 !important;
          opacity: 0.5 !important;
        }
      `}</style>
    </div>
  );
}
