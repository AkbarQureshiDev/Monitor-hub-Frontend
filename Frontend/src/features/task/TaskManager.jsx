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
  ProjectOutlined, 
  PlusOutlined, 
  DeleteOutlined, 
  CheckCircleOutlined, 
  SyncOutlined, 
  ClockCircleOutlined, 
  ExclamationCircleOutlined,
  UserOutlined,
  CalendarOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import { DateTimePicker } from '../../shared/components/ui/DateTimePicker';
import { Spinner, Loading } from '../../shared/components/ui/spinner';
import { motion, AnimatePresence } from "framer-motion";
import moment from "moment";
import { api, authHeader } from "../../shared/utils/api";
import { StatCard } from '../../shared/components/admin/analytics/StatCard';

const { Option } = Select;

export default function TaskManager({ token }) {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();

  /* ================= FETCH DATA ================= */
  const fetchTasksAndEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const tasksRes = await api.get("/api/tasks", authHeader(token));
      setTasks(tasksRes.data.map((task) => ({ ...task, key: task._id })));
      const employeesRes = await api.get("/api/admin/employees", authHeader(token));
      setEmployees(employeesRes.data.filter((u) => u.role === "employee"));
    } catch (error) {
      message.error(error.response?.data?.error || "Failed to load management data.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTasksAndEmployees();
  }, [fetchTasksAndEmployees]);

  /* ================= SUMMARY STATS ================= */
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const inProgress = tasks.filter(t => t.status === 'in-progress').length;
    const overdue = tasks.filter(t => 
      t.status !== 'completed' && moment(t.dueDate).isBefore(moment(), 'day')
    ).length;
    
    return { total, completed, pending: inProgress, overdue };
  }, [tasks]);

  const handleValidationFailed = ({ errorFields }) => {
    if (errorFields && errorFields.length > 0) {
      message.error(errorFields[0].errors[0]);
    }
  };

  /* ================= ACTIONS ================= */
  const handleCreateTask = async (values) => {
    setLoading(true);
    try {
      const { assignee, ...rest } = values;
      const assignees = Array.isArray(assignee) ? assignee : [assignee];
      
      const creationPromises = assignees.map(async (empId) => {
        // Parse manual date string DD/MM/YYYY into ISO format
        const formattedDate = values.dueDate ? moment(values.dueDate, "DD/MM/YYYY").toISOString() : null;
        
        const payload = { 
          ...rest, 
          assignee: empId,
          dueDate: formattedDate 
        };
        return api.post("/api/tasks", payload, authHeader(token));
      });

      const results = await Promise.all(creationPromises);
      message.success(`${results.length} operational directives successfully assigned.`);
      
      // Refresh task list to show all new entries
      const tasksRes = await api.get("/api/tasks", authHeader(token));
      setTasks(tasksRes.data.map((task) => ({ ...task, key: task._id })));
      
      setIsModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error(error.response?.data?.error || "Task assignment sequence failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/api/tasks/${taskId}`, authHeader(token));
      message.success("Task record purged.");
      setTasks((prev) => prev.filter((task) => task._id !== taskId));
    } catch (error) {
      message.error(error.response?.data?.error || "Purge failed.");
    }
  };

  /* ================= UI RENDERERS ================= */
  const getStatusPill = (status) => {
    const configs = {
      "in-progress": { color: "#FFAF3F", bg: "rgba(255,175,63,0.1)", icon: <SyncOutlined spin />, label: "Active" },
      completed: { color: "#DAF4E9", bg: "rgba(218,244,233,0.1)", icon: <CheckCircleOutlined />, label: "Finished" },
      pending: { color: "#94A3B8", bg: "rgba(148,163,184,0.1)", icon: <ClockCircleOutlined />, label: "Standby" },
    };
    const c = configs[status] || configs.pending;
    return (
      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/5 font-poppins font-black text-[9px] uppercase tracking-widest" style={{ color: c.color, backgroundColor: c.bg }}>
        {c.icon} {c.label}
      </span>
    );
  };

  const columns = [
    {
      title: 'Operational Task',
      key: 'title',
      render: (_, row) => (
        <div className="flex flex-col">
          <span className="text-[#DAF4E9] font-poppins font-bold text-sm tracking-tight">{row.title}</span>
          <span className="text-[#DAF4E9]/30 text-[9px] font-black capitalize truncate max-w-[200px]">{row.description}</span>
        </div>
      ),
    },
    {
      title: 'Assignee',
      key: 'assignee',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#1C4C41] border border-white/10 flex items-center justify-center text-[#DAF4E9] text-[10px] font-black">
            {row.assignee?.name.charAt(0).toUpperCase()}
          </div>
          <span className="text-[#DAF4E9] font-bold text-[11px] tracking-tight">{row.assignee?.name}</span>
        </div>
      ),
    },
    {
      title: 'Current Status',
      dataIndex: 'status',
      key: 'status',
      render: getStatusPill,
    },
    {
      title: 'Deadline',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (date) => {
        const isOverdue = moment(date).isBefore(moment(), 'day') && tasks.find(t => t.dueDate === date)?.status !== 'completed';
        return (
          <div className="flex items-center gap-2">
            <span className={`text-[11px] font-poppins font-black tracking-widest ${isOverdue ? 'text-red-400' : 'text-[#DAF4E9]/60'}`}>
              {moment(date).format("MMM D, YYYY")}
            </span>
            {isOverdue && <ExclamationCircleOutlined className="text-red-500 animate-pulse" />}
          </div>
        );
      },
    },
    {
      title: 'Purge',
      key: 'actions',
      render: (_, record) => (
        <Popconfirm
          title="Archive this task permanently?"
          onConfirm={() => handleDeleteTask(record._id)}
          okText="Archive"
          cancelText="Cancel"
          overlayClassName="modern-popconfirm"
        >
          <button className="w-8 h-8 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 flex items-center justify-center transition-all">
            <DeleteOutlined />
          </button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Directives" value={stats.total} icon={<ProjectOutlined />} color="blue" />
        <StatCard title="Successful" value={stats.completed} icon={<CheckCircleOutlined />} color="green" />
        <StatCard title="Active Pulse" value={stats.pending} icon={<SyncOutlined />} color="orange" />
        <StatCard title="Deadline Alerts" value={stats.overdue} icon={<ExclamationCircleOutlined />} color="red" />
      </div>

      {/* Command Strip */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
        <div className="relative">
          <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Mission Control</h2>
          <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">Operational task management & tracking</p>
        </div>
        <button
          onClick={() => setIsModalVisible(true)}
          className="px-8 py-3.5 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-[11px] capitalize tracking-widest border border-[#DAF4E9]/20 shadow-2xl transition-all flex items-center gap-3"
        >
          <PlusOutlined className="text-lg" />
          Assign Directive
        </button>
      </div>

      <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-[0_20px_50px_rgba(22,65,55,0.2)]">
        {loading ? (
          <div className="flex items-center justify-center">
            <Loading 
              text="Retrieving mission data..." 
              className="py-20"
            />
          </div>
        ) : (
          <Table
            dataSource={tasks}
            columns={columns}
            loading={false}
            pagination={tasks.length > 0 ? { pageSize: 8, className: "custom-pagination", hideOnSinglePage: true } : false}
            className="management-table"
            locale={{ emptyText: "No mission directives recorded" }}
          />
        )}
      </div>

      {/* Assignment Interface */}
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
             <h1 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Assign New Directive</h1>
             <div className="w-16 h-1 bg-gradient-to-r from-[#17493E] to-transparent mx-auto mt-2 rounded-full"></div>
          </div>
          <Form 
            form={form} 
            layout="vertical" 
            onFinish={handleCreateTask}
            onFinishFailed={handleValidationFailed}
            requiredMark={false}
          >
            <Form.Item 
              name="title" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Directive Title</span>}
              help={null}
              rules={[{ required: true, message: "'title' is required" }]}
              className="!mb-3"
            >
              <Input 
                prefix={<ThunderboltOutlined className="text-[#DAF4E9]/20" />}
                placeholder="Enter assignment title..." 
                className="glass-input"
              />
            </Form.Item>
            <Form.Item 
              name="description" 
              label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Operational Details</span>}
              help={null}
              className="!mb-3"
            >
              <Input.TextArea 
                placeholder="Provide comprehensive task instructions..." 
                className="glass-input !h-24" 
                prefix={<FileTextOutlined />}
              />
            </Form.Item>
            <div className="grid grid-cols-1 gap-4">
              <Form.Item 
                name="assignee" 
                label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Target Agents</span>}
                help={null}
                rules={[{ required: true, message: "'assignee' is required" }]}
                className="!mb-3"
              >
                <Select 
                  mode="multiple"
                  placeholder="Select one or more agents..." 
                  className="glass-select" 
                  popupClassName="glass-dropdown"
                  maxTagCount="responsive"
                >
                  {employees.map(emp => (
                    <Option key={emp._id} value={emp._id}>{emp.name}</Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item 
                name="dueDate" 
                label={<span className="text-[#DAF4E9] font-poppins font-black text-[10px] uppercase tracking-widest opacity-60">Target Deadline</span>}
                help={null}
                rules={[
                  { required: true, message: "'dueDate' is required" },
                  { 
                    pattern: /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/, 
                    message: "Format must be DD/MM/YYYY" 
                  }
                ]}
                className="!mb-3"
              >
                <Input 
                  placeholder="DD/MM/YYYY" 
                  className="glass-input" 
                />
              </Form.Item>
            </div>

            <Form.Item className="mt-4 mb-0">
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-xs capitalize tracking-widest border border-white/10 shadow-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? <Spinner size="small" className="text-[#DAF4E9]" /> : <CheckCircleOutlined />}
                {loading ? "Authorizing..." : "Authorize Directives"}
              </button>
            </Form.Item>
          </Form>
        </div>
      </Modal>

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
        .management-table .ant-empty-description {
          color: rgba(218, 244, 233, 0.3) !important;
          font-family: 'Poppins', sans-serif !important;
          font-weight: 900 !important;
          text-transform: uppercase !important;
          letter-spacing: 2px !important;
          font-size: 10px !important;
        }
        .glass-modal .ant-modal-content {
          background: rgba(15, 23, 21, 0.8) !important;
          backdrop-filter: blur(40px) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 2.5rem !important;
          padding: 32px !important;
        }
        .ant-form-item { margin-bottom: 12px !important; }
        .ant-form-item-label { padding-bottom: 4px !important; }
        .ant-form-item-explain, .ant-form-item-extra {
          display: none !important;
        }
        .ant-modal-mask {
          backdrop-filter: blur(12px) !important;
          background: rgba(0, 0, 0, 0.4) !important;
        }
        .glass-input, .glass-date-picker input {
          background: rgba(255, 255, 255, 0.05) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 1rem !important;
          color: #DAF4E9 !important;
          padding: 8px 16px !important;
          font-family: 'Poppins', sans-serif !important;
        }
        .glass-input:focus { border-color: #17493E !important; box-shadow: none !important; }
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
        .ant-modal-mask {
          backdrop-filter: blur(12px) !important;
          background: rgba(0, 0, 0, 0.4) !important;
        }
        .ant-form-item-explain, .ant-form-item-extra {
          display: none !important;
        }
        .ant-modal-close { color: #DAF4E9 !important; top: 20px !important; right: 20px !important; }
      `}</style>
    </div>
  );
}


