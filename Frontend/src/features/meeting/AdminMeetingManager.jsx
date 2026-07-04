import React, { useState, useEffect } from 'react';
import { 
  Modal, 
  Form, 
  Input, 
  Select, 
  message, 
  Table, 
  Popconfirm 
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined, 
  VideoCameraOutlined, 
  ClockCircleOutlined, 
  CheckCircleOutlined, 
  SearchOutlined,
  EnvironmentOutlined,
  LinkOutlined,
  ScheduleOutlined,
  PlayCircleOutlined,
  StopOutlined
} from '@ant-design/icons';
import { api, authHeader } from '../../shared/utils/api';
import { Spinner, Loading } from '../../shared/components/ui/spinner';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import moment from 'moment';
import { motion } from 'framer-motion';

const { TextArea } = Input;
const { Option } = Select;

export default function AdminMeetingManager({ token }) {
  const [meetings, setMeetings] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [form] = Form.useForm();

  useEffect(() => {
    fetchMeetings();
    fetchEmployees();
    fetchAnalytics();
  }, [token]);

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/meetings/admin/list', authHeader(token));
      setMeetings(response.data);
    } catch (error) {
      message.error('Failed to fetch meetings');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await api.get('/api/admin/employees', authHeader(token));
      setEmployees(response.data);
    } catch (error) {
      console.error('Failed to fetch employees');
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await api.get('/api/meetings/admin/analytics', authHeader(token));
      setAnalytics(response.data);
    } catch (error) {
      console.error('Failed to fetch analytics');
    }
  };

  const handleCreateMeeting = () => {
    setEditingMeeting(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEditMeeting = (meeting) => {
    setEditingMeeting(meeting);
    form.setFieldsValue({
      ...meeting,
      scheduledTime: moment(meeting.scheduledTime).format('DD/MM/YYYY HH:mm'),
      assignedTo: meeting.assignedTo?.map(u => u._id) || []
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values) => {
    try {
      setLoading(true);
      const formattedTime = moment(values.scheduledTime, 'DD/MM/YYYY HH:mm').toISOString();
      const meetingData = { ...values, scheduledTime: formattedTime };

      if (editingMeeting) {
        await api.put(`/api/meetings/admin/${editingMeeting._id}`, meetingData, authHeader(token));
        message.success('Strategic session updated');
      } else {
        await api.post('/api/meetings/admin/create', meetingData, authHeader(token));
        message.success('New session synchronized');
      }

      setModalVisible(false);
      form.resetFields();
      fetchMeetings();
      fetchAnalytics();
    } catch (error) {
      message.error(error.response?.data?.error || 'Synchronization failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMeeting = async (id) => {
    try {
      await api.delete(`/api/meetings/admin/${id}`, authHeader(token));
      message.success('Session record terminated');
      fetchMeetings();
      fetchAnalytics();
    } catch (error) {
      message.error('Failed to delete session');
    }
  };

  const handleStartMeeting = async (meeting) => {
    try {
      await api.post(`/api/meetings/admin/${meeting._id}/start`, {}, authHeader(token));
      message.success('Session initiated');
      fetchMeetings();
      if (meeting.meetingType === 'online' && meeting.meetingLink) {
        window.open(meeting.meetingLink, '_blank', 'noopener,noreferrer');
      }
    } catch (error) {
      message.error('Failed to start session');
    }
  };

  const handleEndMeeting = async (id) => {
    try {
      await api.post(`/api/meetings/${id}/end`, {}, authHeader(token));
      message.success('Session terminated');
      fetchMeetings();
      fetchAnalytics();
    } catch (error) {
      message.error('Failed to end session');
    }
  };

  const columns = [
    {
      title: 'Strategic Session',
      dataIndex: 'title',
      key: 'title',
      render: (text, record) => (
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#1C4C41] flex items-center justify-center text-[#DAF4E9] font-black border border-white/10 shadow-lg">
            <VideoCameraOutlined />
          </div>
          <div>
            <div className="font-bold text-[#DAF4E9] tracking-tight">{text}</div>
            <div className="text-[10px] text-[#DAF4E9]/40 font-black uppercase tracking-[0.2em]">{record.meetingId}</div>
          </div>
        </div>
      )
    },
    {
      title: 'Deployment',
      dataIndex: 'scheduledTime',
      key: 'scheduledTime',
      render: (time) => (
        <div className="flex items-center gap-2 text-[#DAF4E9] font-bold text-[11px] tracking-tight">
          <ClockCircleOutlined className="opacity-40" />
          {moment(time).format('DD/MM/YYYY HH:mm')}
        </div>
      )
    },
    {
      title: 'Duration',
      dataIndex: 'duration',
      key: 'duration',
      render: (d) => (
        <span className="text-[#DAF4E9]/60 font-bold text-[11px]">{d} min</span>
      )
    },
    {
      title: 'Operations',
      key: 'actions',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          {record.status !== 'completed' && record.status !== 'cancelled' && record.status !== 'live' && (
            <button
              onClick={() => handleStartMeeting(record)}
              className="p-2.5 bg-[#FFAF3F]/10 hover:bg-[#FFAF3F]/20 text-[#FFAF3F] rounded-xl transition-all border border-[#FFAF3F]/20"
              title="Initiate Session"
            >
              <PlayCircleOutlined />
            </button>
          )}
          {record.status === 'live' && (
            <button
              onClick={() => handleEndMeeting(record._id)}
              className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all border border-red-500/20"
              title="Terminate Session"
            >
              <StopOutlined />
            </button>
          )}
          <button
            onClick={() => handleEditMeeting(record)}
            className="p-2.5 bg-[#DAF4E9]/10 hover:bg-[#DAF4E9]/20 text-[#DAF4E9] rounded-xl transition-all border border-[#DAF4E9]/20"
            title="Edit Session"
          >
            <EditOutlined />
          </button>
          <Popconfirm
            title="Terminate Session"
            description="Permanently delete this strategic session?"
            onConfirm={() => handleDeleteMeeting(record._id)}
            okText="Terminate"
            cancelText="Abort"
            okButtonProps={{ danger: true }}
          >
            <button
              className="p-2.5 bg-[#D76C1E]/10 hover:bg-[#D76C1E]/20 text-[#D76C1E] rounded-xl transition-all border border-[#D76C1E]/20"
              title="Delete Records"
            >
              <DeleteOutlined />
            </button>
          </Popconfirm>
        </div>
      )
    }
  ];

  const filteredMeetings = meetings.filter(m =>
    m.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.meetingId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Analytics Command Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Sessions" value={analytics.totalMeetings || 0} icon={<VideoCameraOutlined />} color="green" delay={0} />
        <StatCard title="Upcoming" value={analytics.upcomingMeetings || 0} icon={<ClockCircleOutlined />} color="blue" delay={0.1} />
        <StatCard title="Completed" value={analytics.completedMeetings || 0} icon={<CheckCircleOutlined />} color="purple" delay={0.2} />
      </div>

      {/* Visual Intelligence Strip */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 p-8 shadow-[0_20px_50px_rgba(22,65,55,0.2)]"
      >
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
          <div>
            <h1 className="text-[#DAF4E9] text-3xl font-poppins font-black capitalize tracking-tighter flex items-center gap-4">
              <ScheduleOutlined />
              Strategic Meetings
            </h1>
            <p className="text-[#DAF4E9]/40 text-xs font-poppins font-black capitalize tracking-[0.2em] mt-2 ml-1">
              Command &amp; Coordination Dashboard
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
            <div className="relative group w-full sm:w-80">
              <SearchOutlined className="absolute left-6 top-1/2 -translate-y-1/2 text-[#DAF4E9]/20 group-focus-within:text-[#DAF4E9] transition-all" />
              <input
                placeholder="Search sessions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-14 pr-6 py-4 bg-black/40 border border-white/10 rounded-2xl text-[#DAF4E9] placeholder-[#DAF4E9]/20 focus:outline-none focus:border-[#DAF4E9]/40 transition-all font-poppins text-sm"
              />
            </div>
            <button
              onClick={handleCreateMeeting}
              className="w-full sm:w-auto px-8 py-4 bg-[#DAF4E9] hover:bg-white text-[#0F1715] rounded-2xl font-poppins font-black text-xs capitalize tracking-widest shadow-[0_10px_30px_rgba(218,244,233,0.3)] transition-all flex items-center justify-center gap-3"
            >
              <PlusOutlined />
              Schedule Session
            </button>
          </div>
        </div>
      </motion.div>

      {/* Main Mission Table */}
      <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
        {loading ? (
          <div className="flex items-center justify-center">
            <Loading 
              text="Synchronizing strategy sessions..." 
              className="py-20"
            />
          </div>
        ) : (
          <Table
            dataSource={filteredMeetings}
            columns={columns}
            rowKey="_id"
            loading={false}
            pagination={filteredMeetings.length > 0 ? { pageSize: 8, className: 'custom-pagination', hideOnSinglePage: true } : false}
            className="management-table"
            locale={{ emptyText: "No strategy sessions recorded" }}
          />
        )}
      </div>

      {/* Strategic Session Scheduler Modal */}
      <Modal
        title={null}
        open={modalVisible}
        onCancel={() => { setModalVisible(false); form.resetFields(); }}
        footer={null}
        width={520}
        centered
        className="glass-modal"
        destroyOnClose
      >
        <div className="p-1">
          <div className="mb-6 text-center">
            <h1 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">
              {editingMeeting ? 'Update Session Protocol' : 'Schedule New Directive'}
            </h1>
            <div className="w-16 h-1 bg-gradient-to-r from-[#17493E] to-transparent mx-auto mt-2 rounded-full"></div>
          </div>

          <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
            <Form.Item
              name="title"
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Session Title</span>}
              rules={[{ required: true }]}
              className="!mb-3"
            >
              <Input prefix={<VideoCameraOutlined className="text-[#DAF4E9]/20" />} placeholder="Enter session title..." className="glass-input" />
            </Form.Item>

            <Form.Item
              name="description"
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Operational Brief</span>}
              className="!mb-3"
            >
              <TextArea placeholder="Outline session objectives..." className="glass-input !h-20" />
            </Form.Item>

            <Form.Item noStyle shouldUpdate={(p, c) => p.meetingType !== c.meetingType}>
              {({ getFieldValue }) => getFieldValue('meetingType') === 'online' ? (
                <Form.Item
                  name="meetingLink"
                  label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Access Link</span>}
                  rules={[{ required: true }]}
                  className="!mb-3"
                >
                  <Input prefix={<LinkOutlined className="text-[#DAF4E9]/20" />} placeholder="https://zoom.us/j/..." className="glass-input" />
                </Form.Item>
              ) : (
                <Form.Item
                  name="location"
                  label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Location</span>}
                  rules={[{ required: true }]}
                  className="!mb-3"
                >
                  <Input prefix={<EnvironmentOutlined className="text-[#DAF4E9]/20" />} placeholder="Enter meeting location" className="glass-input" />
                </Form.Item>
              )}
            </Form.Item>

            <div className="grid grid-cols-2 gap-4">
              <Form.Item
                name="scheduledTime"
                label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Deployment Time</span>}
                rules={[
                  { required: true },
                  { pattern: /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4} ([01][0-9]|2[0-3]):[0-5][0-9]$/, message: 'Format: DD/MM/YYYY HH:mm' }
                ]}
                className="!mb-3"
              >
                <Input prefix={<ClockCircleOutlined className="text-[#DAF4E9]/20" />} placeholder="DD/MM/YYYY HH:mm" className="glass-input" />
              </Form.Item>
              <Form.Item
                name="duration"
                label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Duration</span>}
                rules={[{ required: true }]}
                className="!mb-3"
              >
                <Input type="number" suffix={<span className="text-[#DAF4E9]/20 text-[10px]">MIN</span>} placeholder="60" className="glass-input" />
              </Form.Item>
            </div>

            <Form.Item
              name="assignedTo"
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Target Personnel</span>}
              className="!mb-6"
            >
              <Select mode="multiple" placeholder="Mobilize employees..." className="glass-select" popupClassName="glass-dropdown" maxTagCount="responsive">
                {employees.map(emp => (
                  <Option key={emp._id} value={emp._id}>{emp.name}</Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item className="mb-0">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-xs capitalize tracking-widest border border-white/10 shadow-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? <Spinner size="small" className="text-[#DAF4E9]" /> : <ScheduleOutlined />}
                {editingMeeting ? 'Commit Protocol Changes' : 'Initialize Session'}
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
        .management-table .ant-table-tbody > tr:hover > td { background: rgba(255,255,255,0.05) !important; }
        .management-table .ant-table-placeholder { background: transparent !important; border: none !important; }
        .management-table .ant-empty-description {
          color: rgba(218, 244, 233, 0.3) !important;
          font-family: 'Poppins', sans-serif !important;
          font-weight: 900 !important;
          text-transform: uppercase !important;
          letter-spacing: 2px !important;
          font-size: 10px !important;
        }
        .ant-modal-mask { backdrop-filter: blur(12px) !important; background: rgba(0,0,0,0.4) !important; }
        .glass-modal .ant-modal-content {
          background: rgba(15, 23, 21, 0.92) !important;
          backdrop-filter: blur(40px) !important;
          border: 1px solid rgba(255,255,255,0.08) !important;
          border-radius: 2.5rem !important;
          padding: 32px !important;
        }
        .glass-input { background: rgba(255,255,255,0.05) !important; border: 1px solid rgba(255,255,255,0.1) !important; border-radius: 1rem !important; color: #DAF4E9 !important; font-family: 'Poppins', sans-serif !important; }
        .glass-input:focus, .glass-input:focus-within { border-color: #17493E !important; box-shadow: none !important; }
        .glass-input .ant-input { background: transparent !important; color: #DAF4E9 !important; }
        .glass-input .ant-input::placeholder { color: rgba(218,244,233,0.2) !important; }
        .glass-input .ant-input-suffix span { color: rgba(218,244,233,0.3) !important; }
        .glass-select .ant-select-selector { background: rgba(255,255,255,0.05) !important; border: 1px solid rgba(255,255,255,0.1) !important; border-radius: 1rem !important; color: #DAF4E9 !important; }
        .glass-dropdown { background: #0F1715 !important; border: 1px solid rgba(255,255,255,0.1) !important; border-radius: 1rem !important; }
        .glass-dropdown .ant-select-item { color: rgba(218,244,233,0.6) !important; font-family: 'Poppins', sans-serif !important; }
        .glass-dropdown .ant-select-item-option-selected { background: #184A3F !important; color: #DAF4E9 !important; }
        .ant-form-item { margin-bottom: 12px !important; }
        .ant-form-item-label { padding-bottom: 4px !important; }
        .ant-form-item-explain, .ant-form-item-extra { display: none !important; }
      `}</style>
    </div>
  );
}
