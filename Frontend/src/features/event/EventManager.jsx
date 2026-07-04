import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Button,
  Table,
  Popconfirm,
  Select,
  Modal,
  Form,
  Input,
  message,
} from "antd";
import { 
  CalendarOutlined, 
  PlusOutlined, 
  DeleteOutlined, 
  EditOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  FlagOutlined,
  InfoCircleOutlined,
  HistoryOutlined,
  ThunderboltOutlined,
  BulbOutlined
} from '@ant-design/icons';
import { Spinner, Loading } from '../../shared/components/ui/spinner';
import { motion, AnimatePresence } from "framer-motion";
import moment from "moment";
import { api, authHeader } from "../../shared/utils/api";
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import { DateTimePicker } from '../../shared/components/ui/DateTimePicker';

const { Option } = Select;
const { TextArea } = Input;

export default function EventManager({ token, isAdmin = true }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form] = Form.useForm();

  /* ================= FETCH DATA ================= */
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/events", authHeader(token));
      setEvents((res.data || []).map((e) => ({ ...e, key: e._id })));
    } catch (error) {
      message.error(error.response?.data?.error || "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  /* ================= SUMMARY STATS ================= */
  const stats = useMemo(() => {
    const now = moment();
    const total = events.length;
    const upcoming = events.filter(e => moment(e.startTime).isAfter(now)).length;
    const past = events.filter(e => moment(e.startTime).isBefore(now)).length;
    const today = events.filter(e => moment(e.startTime).isSame(now, 'day')).length;
    
    return { total, upcoming, past, today };
  }, [events]);

  /* ================= ACTIONS ================= */
  const handleOpenCreate = () => {
    setEditingEvent(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleOpenEdit = (event) => {
    setEditingEvent(event);
    form.setFieldsValue({
      ...event,
      startTime: event.startTime ? moment(event.startTime) : null
    });
    setIsModalVisible(true);
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const payload = {
        ...values,
        startTime: values.startTime ? values.startTime.toISOString() : null
      };

      if (editingEvent) {
        await api.put(`/api/events/${editingEvent._id}`, payload, authHeader(token));
        message.success("Event updated successfully.");
      } else {
        await api.post("/api/events", payload, authHeader(token));
        message.success("Event added successfully.");
      }
      
      setIsModalVisible(false);
      fetchEvents();
    } catch (error) {
      message.error(error.response?.data?.error || "Operation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (eventId) => {
    try {
      await api.delete(`/api/events/${eventId}`, authHeader(token));
      message.success("Event deleted successfully.");
      setEvents((prev) => prev.filter((e) => e._id !== eventId));
    } catch (error) {
      message.error(error.response?.data?.error || "Delete failed.");
    }
  };

  /* ================= UI RENDERERS ================= */
  const getTypePill = (type) => {
    const configs = {
      annual: { color: "#C084FC", bg: "rgba(192,132,252,0.1)", label: "Annual" },
      special: { color: "#F472B6", bg: "rgba(244,114,182,0.1)", label: "Special" },
      regular: { color: "#60A5FA", bg: "rgba(96,165,250,0.1)", label: "Regular" },
    };
    const c = configs[type] || configs.regular;
    return (
      <span className="inline-flex items-center gap-2 px-2 py-0.5 rounded-md border border-white/5 font-poppins font-black text-[8px] uppercase tracking-widest" style={{ color: c.color, backgroundColor: c.bg }}>
        {c.label}
      </span>
    );
  };

  const columns = [
    {
      title: 'Title',
      key: 'title',
      render: (_, row) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-[#DAF4E9] font-poppins font-bold text-sm tracking-tight">{row.title}</span>
            {getTypePill(row.type)}
          </div>
          <span className="text-[#DAF4E9]/30 text-[9px] font-black capitalize truncate max-w-[200px]">{row.description}</span>
        </div>
      ),
    },
    {
      title: 'Start Time',
      dataIndex: 'startTime',
      key: 'startTime',
      render: (date) => (
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-poppins font-black tracking-widest text-[#DAF4E9]/60">
            {moment(date).format("MMM D, YYYY")}
          </span>
          <span className="text-[10px] text-[#DAF4E9]/30 font-bold">• {moment(date).format("HH:mm")}</span>
        </div>
      ),
    },
    {
      title: 'Location',
      dataIndex: 'location',
      key: 'location',
      render: (loc) => (
        <div className="flex items-center gap-2">
          <EnvironmentOutlined className="text-[#DAF4E9]/20 text-[10px]" />
          <span className="text-[#DAF4E9]/60 font-bold text-[11px] tracking-tight">{loc}</span>
        </div>
      )
    },
    ...(isAdmin ? [{
      title: 'Actions',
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
            title="Delete this event?"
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Events" value={stats.total} icon={<CalendarOutlined />} color="blue" />
        <StatCard title="Upcoming" value={stats.upcoming} icon={<ThunderboltOutlined />} color="orange" />
        <StatCard title="Today's Events" value={stats.today} icon={<BulbOutlined />} color="green" />
        <StatCard title="Past Events" value={stats.past} icon={<HistoryOutlined />} color="red" />
      </div>

      {/* Control Center Strip */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
        <div className="relative">
          <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Event Manager</h2>
          <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">Manage company events and schedules</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleOpenCreate}
            className="px-8 py-3.5 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-[11px] capitalize tracking-widest border border-[#DAF4E9]/20 shadow-2xl transition-all flex items-center gap-3"
          >
            <PlusOutlined className="text-lg" />
            Add Event
          </button>
        )}
      </div>

      {/* Main Logistics Table */}
      <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
        {loading ? (
          <div className="flex items-center justify-center">
            <Loading 
              text="Compiling event logs..." 
              className="py-20"
            />
          </div>
        ) : (
          <Table
            dataSource={events}
            columns={columns}
            loading={false}
            pagination={events.length > 0 ? { pageSize: 8, className: "custom-pagination", hideOnSinglePage: true } : false}
            className="management-table"
            locale={{ emptyText: "No operational events recorded" }}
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
               {editingEvent ? "Update Event" : "Add New Event"}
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
                prefix={<FlagOutlined className="text-[#DAF4E9]/20" />}
                placeholder="Enter event title..." 
                className="glass-input"
              />
            </Form.Item>
            <Form.Item 
              name="description" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Description</span>}
              className="!mb-3"
            >
              <TextArea 
                placeholder="Outline event objectives..." 
                className="glass-input !h-24" 
              />
            </Form.Item>
            <div className="grid grid-cols-2 gap-4">
              <Form.Item 
                name="startTime" 
                label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Start Time</span>}
                rules={[{ required: true, message: "'startTime' is required" }]}
                className="!mb-3"
              >
                <DateTimePicker 
                  className="glass-date-picker"
                  showTime
                  format="DD/MM/YYYY HH:mm"
                />
              </Form.Item>
              <Form.Item 
                name="location" 
                label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Location</span>}
                rules={[{ required: true, message: "'location' is required" }]}
                className="!mb-3"
              >
                <Input 
                  prefix={<EnvironmentOutlined className="text-[#DAF4E9]/20" />}
                  placeholder="Enter location..." 
                  className="glass-input" 
                />
              </Form.Item>
            </div>
            <Form.Item 
              name="type" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Type</span>}
              initialValue="regular"
              className="!mb-6"
            >
              <Select 
                className="glass-select" 
                popupClassName="glass-dropdown"
              >
                <Option value="regular">Regular Deployment</Option>
                <Option value="annual">Annual Protocol</Option>
                <Option value="special">Special Operation</Option>
              </Select>
            </Form.Item>

            <Form.Item className="mb-0">
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-xs capitalize tracking-widest border border-white/10 shadow-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? <Spinner size="small" className="text-[#DAF4E9]" /> : <ThunderboltOutlined />}
                {loading ? "Saving..." : editingEvent ? "Update Event" : "Add Event"}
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
        .glass-input, .glass-date-picker {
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
        .glass-input .ant-input, .glass-date-picker input {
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
