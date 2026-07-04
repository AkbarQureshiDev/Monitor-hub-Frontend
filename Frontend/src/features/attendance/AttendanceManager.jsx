import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { message, Table } from 'antd';
import { api, authHeader } from '../../shared/utils/api';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import { 
  ThunderboltOutlined, 
  TeamOutlined, 
  CheckCircleOutlined, 
  CloseCircleOutlined, 
  CalendarOutlined,
  SyncOutlined,
  FileExcelOutlined,
  CloudOutlined,
  DashboardOutlined 
} from '@ant-design/icons';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import ApexChart from 'react-apexcharts';
import moment from 'moment';
import { Spinner, Loading } from '../../shared/components/ui/spinner';

ChartJS.register(ArcElement, ChartTooltip, ChartLegend);

const STATUS_COLORS = {
  present: { bg: 'bg-[#184A3F]', text: 'text-[#DAF4E9]', icon: <CheckCircleOutlined className="text-green-400" /> },
  absent:  { bg: 'bg-red-500/10', text: 'text-red-400', icon: <CloseCircleOutlined className="text-red-500" /> },
  leave:   { bg: 'bg-orange-500/10', text: 'text-orange-400', icon: <SyncOutlined className="text-orange-400" /> },
};

function StatusPill({ status }) {
  const c = STATUS_COLORS[status] || STATUS_COLORS.absent;
  return (
    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border border-white/5 ${c.bg} ${c.text} shadow-lg`}>
      {c.icon}
      {status}
    </span>
  );
}

export default function AttendanceManager({ token }) {
  const [records, setRecords]         = useState([]);
  const [employees, setEmployees]     = useState([]);
  const [loading, setLoading]         = useState(false);
  const [exporting, setExporting]     = useState(null);
  const [expandedEmp, setExpandedEmp] = useState(null);
  const [filterDate, setFilterDate]   = useState('');
  const [trendData, setTrendData]     = useState([]);

  const processTrendData = useCallback((allRecords) => {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = moment().subtract(i, 'days').format('YYYY-MM-DD');
      const dailyRecords = allRecords.filter(r => r.date === date);
      const presentCount = dailyRecords.filter(r => r.status === 'present').length;
      last7Days.push({ x: moment(date).format('ddd'), y: presentCount });
    }
    setTrendData(last7Days);
  }, []);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [attRes, empRes] = await Promise.all([
        api.get('/api/attendance/all', authHeader(token)),
        api.get('/api/admin/employees', authHeader(token)),
      ]);
      setRecords(attRes.data || []);
      setEmployees(empRes.data || []);
      processTrendData(attRes.data || []);
    } catch {
      message.error('Failed to load attendance data.');
    } finally {
      setLoading(false);
    }
  }, [token, processTrendData]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleExport(employeeId, employeeName) {
    try {
      setExporting(employeeId);
      const res = await api.get(`/api/attendance/export/${employeeId}`, {
        ...authHeader(token),
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${employeeName.replace(/\s+/g, '_')}_Attendance.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      message.success(`Exported ${employeeName}'s attendance.`);
    } catch {
      message.error('Export failed.');
    } finally {
      setExporting(null);
    }
  }

  // ── Group records by employee — one row per employee ──
  const todayStr = new Date().toISOString().split('T')[0];

  const grouped = {};
  records.forEach(r => {
    const id = r.userId?._id || r.userId;
    if (!id) return;
    if (!grouped[id]) {
      grouped[id] = {
        empId: id,
        name: r.userId?.name || 'Unknown',
        email: r.userId?.email || '',
        records: [],
      };
    }
    grouped[id].records.push(r);
  });

  // Build one summary row per employee
  let summaryRows = Object.values(grouped).map(emp => {
    const sorted = [...emp.records].sort((a, b) => new Date(b.date) - new Date(a.date));
    const latest = sorted[0];
    const todayRecord = emp.records.find(r => r.date === todayStr);
    return {
      empId: emp.empId,
      name: emp.name,
      email: emp.email,
      totalDays: emp.records.length,
      latestDate: latest?.date || '—',
      todayStatus: todayRecord?.status || null,
      latestLogin: latest?.loginTime || null,
      latestLogout: latest?.logoutTime || null,
      history: sorted,
    };
  });

  // Apply date filter — if a date is selected, only show employees who have a record on that date
  if (filterDate) {
    summaryRows = summaryRows.filter(row =>
      row.history.some(r => r.date === filterDate)
    );
  }

  // Stats
  const presentToday = summaryRows.filter(r => r.todayStatus === 'present').length;
  const absentToday  = Math.max(0, employees.length - presentToday);

  const historyColumns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      render: d => <span className="text-[#DAF4E9]/60 font-bold text-[11px] uppercase tracking-wider">{d}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: s => <StatusPill status={s} />,
    },
    {
      title: 'Login',
      dataIndex: 'loginTime',
      key: 'loginTime',
      render: t => <span className="text-[#DAF4E9] font-black text-[11px] tracking-tight">{t ? moment(t).format('h:mm A') : '—'}</span>,
    },
    {
      title: 'Logout',
      dataIndex: 'logoutTime',
      key: 'logoutTime',
      render: t => <span className="text-[#DAF4E9]/40 font-bold text-[11px] tracking-tight">{t ? moment(t).format('h:mm A') : '—'}</span>,
    },
  ];

  // Main summary columns
  const columns = [
    {
      title: 'Employee',
      key: 'employee',
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#1C4C41] flex items-center justify-center text-[#DAF4E9] font-black border border-white/10 flex-shrink-0 shadow-lg">
            {row.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-[#DAF4E9] truncate tracking-tight">{row.name}</div>
            <div className="text-[10px] text-[#DAF4E9]/40 font-medium truncate uppercase tracking-widest">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Logs',
      key: 'totalDays',
      render: (_, row) => (
        <span className="text-[#DAF4E9] font-black text-sm tracking-tighter">
          {row.totalDays} Days
        </span>
      ),
    },
    {
      title: 'Today',
      key: 'todayStatus',
      render: (_, row) => row.todayStatus
        ? <StatusPill status={row.todayStatus} />
        : <span className="text-[#DAF4E9]/20 font-black text-[10px] uppercase tracking-widest">Unmarked</span>,
    },
    {
      title: 'Recent',
      key: 'latestDate',
      render: (_, row) => (
        <span className="text-[#DAF4E9]/60 font-bold text-[11px] uppercase tracking-wider">{row.latestDate}</span>
      ),
    },
    {
      title: 'History',
      key: 'history',
      render: (_, row) => (
        <button
          onClick={() => setExpandedEmp(expandedEmp === row.empId ? null : row.empId)}
          className={`px-4 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${
            expandedEmp === row.empId 
              ? 'bg-[#17493E] text-[#DAF4E9] border border-[#DAF4E9]/20 shadow-xl scale-105' 
              : 'bg-white/5 text-[#DAF4E9]/40 border border-white/10 hover:bg-white/10'
          }`}
        >
          <CalendarOutlined className={expandedEmp === row.empId ? 'animate-pulse' : ''} />
          {expandedEmp === row.empId ? 'Hide' : 'Logs'}
        </button>
      ),
    },
    {
      title: 'Export',
      key: 'export',
      render: (_, row) => (
        <button
          onClick={() => handleExport(row.empId, row.name)}
          disabled={exporting === row.empId}
          className="px-4 py-1.5 rounded-xl bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] font-black text-[10px] uppercase tracking-widest shadow-lg transition-all flex items-center gap-2 disabled:opacity-30"
        >
          <FileExcelOutlined />
          {exporting === row.empId ? 'Wait..' : 'Excel'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Workforce" 
          value={employees.length} 
          icon={<TeamOutlined />} 
          color="blue"
        />
        <StatCard 
          title="Present Today" 
          value={presentToday} 
          icon={<CheckCircleOutlined />} 
          color="green" 
        />
        <StatCard 
          title="Absent" 
          value={absentToday} 
          icon={<CloseCircleOutlined />} 
          color="red" 
        />
        <StatCard 
          title="Total Logs" 
          value={records.length} 
          icon={<CalendarOutlined />} 
          color="purple" 
        />
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <AttendanceTrendChart data={trendData} />
        </div>
        <div className="lg:col-span-1">
          <AttendanceDonut stats={{ present: presentToday, total: employees.length }} />
        </div>
      </div>

      {/* Filters & Refresh */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/10 backdrop-blur-2xl p-6 rounded-3xl border border-white/10 shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="relative group">
            <CalendarOutlined className="absolute left-4 top-1/2 -translate-y-1/2 text-[#DAF4E9]/40 group-focus-within:text-[#DAF4E9] transition-colors" />
            <input
              type="date"
              value={filterDate}
              onChange={e => setFilterDate(e.target.value)}
              className="pl-12 pr-4 py-2.5 bg-black/20 border border-white/10 rounded-2xl text-[#DAF4E9] focus:outline-none focus:border-[#DAF4E9]/40 transition-all text-sm font-bold uppercase tracking-widest"
              style={{ colorScheme: 'dark' }}
            />
          </div>
          {filterDate && (
            <button 
              onClick={() => setFilterDate('')}
              className="px-4 py-2.5 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20 font-black text-[10px] uppercase tracking-widest hover:bg-red-500/20 transition-all"
            >
              Clear
            </button>
          )}
        </div>
        <button
          onClick={fetchAll}
          className="flex-1 sm:flex-none px-6 py-2.5 rounded-2xl bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] font-black text-[11px] uppercase tracking-widest shadow-xl transition-all flex items-center justify-center gap-2"
        >
          <SyncOutlined className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white/10 backdrop-blur-3xl rounded-3xl border border-white/20 overflow-hidden shadow-[0_10px_30px_rgba(22,65,55,0.2)]">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-xl font-black text-[#DAF4E9] uppercase tracking-tighter flex items-center gap-3">
            <DashboardOutlined className="text-[#DAF4E9]" />
            Attendance Summary
          </h2>
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center">
            <Loading 
              text="Synchronizing attendance data..." 
              className="py-20"
            />
          </div>
        ) : (
          <Table
            dataSource={summaryRows}
            columns={columns}
            rowKey="empId"
            loading={false}
            pagination={summaryRows.length > 0 ? { pageSize: 8, style: { padding: '24px' }, hideOnSinglePage: true } : false}
            className="attendance-table"
            expandable={{
              expandedRowKeys: expandedEmp ? [expandedEmp] : [],
              showExpandColumn: false,
              expandedRowRender: (row) => (
                <div className="p-8 bg-black/40 border-y border-white/5 backdrop-blur-3xl shadow-inner relative overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#17493E]/5 to-transparent pointer-events-none" />
                  <div className="relative z-10">
                    <h4 className="text-[10px] font-black text-[#DAF4E9]/40 uppercase tracking-[0.2em] mb-6 flex items-center gap-3">
                      <CalendarOutlined className="text-[#DAF4E9]/20" />
                      <span>Attendance Log Timeline — {row.name}</span>
                    </h4>
                    <Table
                      dataSource={row.history}
                      columns={historyColumns}
                      rowKey="_id"
                      pagination={{ pageSize: 5, showSizeChanger: false }}
                      className="attendance-table"
                      style={{ background: 'transparent' }}
                      size="small"
                    />
                  </div>
                </div>
              ),
            }}
          />
        )}
      </div>

      <style>{`
        .attendance-table { background: transparent !important; }
        .attendance-table .ant-table { background: transparent !important; }
        .attendance-table .ant-table-thead > tr > th {
          background: black !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
          color: rgba(218, 244, 233, 0.6) !important;
          font-family: 'Inter', sans-serif !important;
          font-weight: 900 !important;
          letter-spacing: 0.1em !important;
          text-transform: uppercase !important;
          font-size: 11px !important;
          padding: 20px 24px !important;
        }
        .attendance-table .ant-table-tbody > tr > td {
          background: rgba(255, 255, 255, 0.02) !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
          color: #DAF4E9 !important;
          padding: 16px 24px !important;
        }
        .attendance-table .ant-table-tbody > tr:hover > td {
          background: rgba(255, 255, 255, 0.05) !important;
        }
        .attendance-table .ant-pagination-item { 
          background: rgba(255, 255, 255, 0.05) !important; 
          border: 1px solid rgba(255, 255, 255, 0.1) !important; 
          border-radius: 12px !important; 
        }
        .attendance-table .ant-pagination-item a { color: #DAF4E9 !important; font-weight: 800 !important; }
        .attendance-table .ant-pagination-item-active { 
          background: #184A3F !important; 
          border-color: #DAF4E9 !important; 
        }
        .attendance-table .ant-pagination-prev button, .attendance-table .ant-pagination-next button { 
          color: #DAF4E9 !important; 
          background: rgba(255, 255, 255, 0.05) !important; 
          border-radius: 12px !important;
        }
      `}</style>
    </div>
  );
}

function AttendanceTrendChart({ data }) {
  const options = {
    chart: { type: 'area', toolbar: { show: false }, background: 'transparent' },
    colors: ['#DAF4E9'],
    stroke: { curve: 'smooth', width: 3 },
    fill: {
      type: 'gradient',
      gradient: { shadeIntensity: 1, opacityFrom: 0.45, opacityTo: 0.05 }
    },
    grid: { borderColor: 'rgba(218, 244, 233, 0.05)', strokeDashArray: 4 },
    xaxis: {
      categories: data.map(d => d.x),
      labels: { style: { colors: '#DAF4E9', opacity: 0.5, fontWeight: 600, fontSize: '10px' } }
    },
    yaxis: { labels: { style: { colors: '#DAF4E9', opacity: 0.5, fontWeight: 600, fontSize: '10px' } } },
    tooltip: { theme: 'dark' }
  };

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-3xl border border-white/10 p-6 shadow-2xl h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[#DAF4E9] text-lg font-black uppercase tracking-widest flex items-center gap-2">
          <ThunderboltOutlined className="text-[#FFAF3F]" />
          Attendance Pulse
        </h3>
        <span className="text-[10px] font-black uppercase tracking-widest text-[#DAF4E9]/40 bg-white/5 px-2 py-1 rounded-full border border-white/5">Weekly Pattern</span>
      </div>
      <ApexChart options={options} series={[{ name: 'Present', data: data.map(d => d.y) }]} type="area" height={260} />
    </div>
  );
}

function AttendanceDonut({ stats }) {
  const data = {
    labels: ['Present', 'Absent'],
    datasets: [{
      data: [stats.present, stats.total - stats.present],
      backgroundColor: ['#DAF4E9', '#17493E'],
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 2,
    }]
  };

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-3xl border border-white/10 p-6 shadow-2xl h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[#DAF4E9] text-lg font-black uppercase tracking-widest flex items-center gap-2">
          <CloudOutlined className="text-[#DAF4E9]" />
          Distribution
        </h3>
      </div>
      <div className="relative h-[220px]">
        <Doughnut data={data} options={{ cutout: '75%', plugins: { legend: { display: false } }, maintainAspectRatio: false }} />
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none translate-y-[-10px]">
          <span className="text-[#DAF4E9] text-3xl font-black">{Math.round((stats.present / stats.total) * 100)}%</span>
          <span className="text-[#DAF4E9]/20 text-[10px] font-black uppercase tracking-widest">Rate</span>
        </div>
      </div>
    </div>
  );
}


