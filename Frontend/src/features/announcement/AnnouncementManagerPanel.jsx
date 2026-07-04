import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { 
  Button, 
  Modal, 
  Form, 
  Input, 
  Popconfirm, 
  message, 
  Select, 
  Table 
} from 'antd';
import { 
  NotificationOutlined, 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  SoundOutlined,
  SearchOutlined,
  UserOutlined,
  CheckCircleOutlined,
  AuditOutlined,
  ThunderboltOutlined,
  BulbOutlined
} from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import moment from 'moment';
import { api, authHeader } from '../../shared/utils/api';
import { Spinner } from '../../shared/components/ui/spinner';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';

const { TextArea } = Input;
const { Option } = Select;

export default function AnnouncementManagerPanel({ token, isAdmin }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [form] = Form.useForm();

  /* ================= FETCH DATA ================= */
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/announcements', authHeader(token));
      setData(res.data.map(item => ({ ...item, key: item._id })));
    } catch {
      message.error('Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ================= SUMMARY STATS ================= */
  const stats = useMemo(() => {
    return {
      total: data.length,
      urgent: data.filter(a => a.type?.toLowerCase() === 'urgent').length,
      general: data.filter(a => a.type?.toLowerCase() === 'general').length,
      event: data.filter(a => a.type?.toLowerCase() === 'event').length
    };
  }, [data]);

  /* ================= ACTIONS ================= */
  const handleOpenCreate = () => {
    setEditing(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleOpenEdit = (record) => {
    setEditing(record);
    form.setFieldsValue(record);
    setIsModalVisible(true);
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      if (editing) {
        await api.put(`/api/announcements/${editing._id}`, values, authHeader(token));
        message.success('Announcement updated.');
      } else {
        await api.post('/api/announcements', values, authHeader(token));
        message.success('Announcement created.');
      }
      setIsModalVisible(false);
      fetchData();
    } catch {
      message.error('Operation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/announcements/${id}`, authHeader(token));
      message.success('Announcement deleted.');
      setData(prev => prev.filter(i => i._id !== id));
    } catch {
      message.error('Delete failed.');
    }
  };

  /* ================= UI RENDERERS ================= */
  const filteredData = data.filter(item => {
    const searchLower = searchText.toLowerCase();
    return (
      item.title?.toLowerCase().includes(searchLower) ||
      item.content?.toLowerCase().includes(searchLower) ||
      item.type?.toLowerCase().includes(searchLower)
    );
  });

  const getTypePill = (type) => {
    const configs = {
      urgent: { color: "#EF4444", bg: "rgba(239, 68, 68, 0.1)", label: "Urgent" },
      event: { color: "#60A5FA", bg: "rgba(96, 165, 250, 0.1)", label: "Event" },
      general: { color: "#34D399", bg: "rgba(52, 211, 153, 0.1)", label: "General" },
    };
    const c = configs[type?.toLowerCase()] || configs.general;
    return (
      <span className="inline-flex items-center gap-2 px-2 py-0.5 rounded-md border border-white/5 font-poppins font-black text-[8px] uppercase tracking-widest" style={{ color: c.color, backgroundColor: c.bg }}>
        {c.label}
      </span>
    );
  };

  const columns = [
    {
      title: 'Title',
      key: 'intel',
      render: (_, row) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-[#DAF4E9] font-poppins font-bold text-sm tracking-tight">{row.title}</span>
            {getTypePill(row.type)}
          </div>
          <span className="text-[#DAF4E9]/30 text-[9px] font-black uppercase tracking-widest leading-tight truncate max-w-[300px] mt-1">
            {row.content}
          </span>
        </div>
      ),
    },
    {
      title: 'Date',
      key: 'date',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-poppins font-black tracking-widest text-[#DAF4E9]/60">
            {moment(record.createdAt).format("MMM D, YYYY")}
          </span>
          <span className="text-[10px] text-[#DAF4E9]/30 font-bold">• {moment(record.createdAt).format("HH:mm")}</span>
        </div>
      ),
    },
    {
      title: 'Posted By',
      key: 'postedBy',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-[#1C4C41] border border-white/10 flex items-center justify-center text-[#DAF4E9] text-[10px] font-black">
            {record.postedBy?.name?.charAt(0).toUpperCase() || 'A'}
          </div>
          <span className="text-[#DAF4E9]/60 font-bold text-[11px] tracking-tight">{record.postedBy?.name || 'System Admin'}</span>
        </div>
      ),
    },
    ...(isAdmin ? [{
      title: 'Operations',
      key: 'actions',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleOpenEdit(record)}
            className="w-8 h-8 rounded-xl bg-[#DAF4E9]/10 hover:bg-[#DAF4E9]/20 text-[#DAF4E9] border border-white/10 flex items-center justify-center transition-all"
          >
            <EditOutlined className="text-xs" />
          </button>
          <Popconfirm
            title="Delete this announcement?"
            onConfirm={() => handleDelete(record._id)}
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
    }] : []),
  ];

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      {isAdmin && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Announcements" value={stats.total} icon={<SoundOutlined />} color="blue" />
          <StatCard title="Urgent" value={stats.urgent} icon={<ExclamationCircleOutlined />} color="red" />
          <StatCard title="General" value={stats.general} icon={<CheckCircleOutlined />} color="green" />
          <StatCard title="Events" value={stats.event} icon={<NotificationOutlined />} color="orange" />
        </div>
      )}

      {/* Control Center Strip */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
        <div className="relative">
          <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Announcement Manager</h2>
          <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">Manage company announcements and notices</p>
        </div>
        
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative group w-full sm:w-72">
            <SearchOutlined className="absolute left-6 top-1/2 -translate-y-1/2 text-[#DAF4E9]/20 group-focus-within:text-[#DAF4E9] transition-all" />
            <input
              placeholder="Filter transmissions..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full pl-14 pr-6 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-[#DAF4E9] placeholder-[#DAF4E9]/20 focus:outline-none focus:border-[#DAF4E9]/40 transition-all font-poppins text-xs"
            />
          </div>
          {isAdmin && (
            <button
              onClick={handleOpenCreate}
              className="px-8 py-3.5 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-[11px] capitalize tracking-widest border border-[#DAF4E9]/20 shadow-2xl transition-all flex items-center gap-3"
            >
              <PlusOutlined className="text-lg" />
              New Announcement
            </button>
          )}
        </div>
      </div>

      {/* Main Broadcast Archive Table */}
      <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
        <Table
          dataSource={filteredData}
          columns={columns}
          loading={{ 
            spinning: loading, 
            indicator: <Spinner size="large" className="text-[#DAF4E9]" /> 
          }}
          pagination={filteredData.length > 0 ? { pageSize: 8, className: "custom-pagination", hideOnSinglePage: true } : false}
          className="management-table"
          locale={{ emptyText: "No broadcast records found" }}
        />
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
               {editing ? "Edit Announcement" : "New Announcement"}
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
              name="title" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Title</span>}
              rules={[{ required: true, message: "'title' is required" }]}
              className="!mb-3"
            >
              <Input 
                placeholder="Enter transmission title..." 
                className="glass-input"
              />
            </Form.Item>
            <Form.Item 
              name="type" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Type</span>}
              initialValue="general"
              className="!mb-3"
            >
              <Select 
                className="glass-select" 
                popupClassName="glass-dropdown"
              >
                <Option value="general">Standard General Memo</Option>
                <Option value="urgent">Urgent Strategic Alert</Option>
                <Option value="event">Operational Event Notice</Option>
              </Select>
            </Form.Item>
            <Form.Item 
              name="content" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Content</span>}
              rules={[{ required: true, message: "'content' is required" }]}
              className="!mb-6"
            >
              <TextArea 
                placeholder="Declare broadcast details..." 
                className="glass-input !h-32" 
              />
            </Form.Item>

            <Form.Item className="mb-0">
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-xs capitalize tracking-widest border border-white/10 shadow-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? <Spinner size="small" className="text-[#DAF4E9]" /> : <ThunderboltOutlined />}
                {loading ? "Saving..." : editing ? "Update Announcement" : "Create Announcement"}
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
        }
        .glass-input:focus, .glass-input:focus-within {
          border-color: #17493E !important;
          box-shadow: none !important;
        }
        .glass-input .ant-input {
          background: transparent !important;
          color: #DAF4E9 !important;
        }
        .glass-input .ant-input::placeholder {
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
