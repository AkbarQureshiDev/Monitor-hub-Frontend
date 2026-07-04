import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { message } from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import CountUp from 'react-countup';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  FaSearch, FaSync, FaChevronLeft, FaChevronRight,
  FaTimes, FaCircle, FaClock, FaDesktop,
} from 'react-icons/fa';
import {
  ThunderboltOutlined,
  UserOutlined,
  DashboardOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SyncOutlined,
  SearchOutlined,
  HistoryOutlined,
  CloudOutlined,
  EnvironmentOutlined
} from '@ant-design/icons';
import {
  MdPerson, MdCheckCircle, MdCancel, MdAccessTime, MdArrowUpward, MdArrowDownward
} from 'react-icons/md';
import { IoTime, IoCheckmarkCircle, IoCloseCircle } from 'react-icons/io5';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import ApexChart from 'react-apexcharts';
import moment from 'moment';
import { api, authHeader } from '../../shared/utils/api';
import { socket } from '../../shared/utils/socket';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';

ChartJS.register(ArcElement, ChartTooltip, ChartLegend);

export default function ActiveSessions({ token }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [socketStatus, setSocketStatus] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [pulseData, setPulseData] = useState([]);

  const aggregatePulseData = useCallback((logs) => {
    // Last 12 hours buckets
    const buckets = [];
    const now = moment();
    
    for (let i = 11; i >= 0; i--) {
      const time = moment().subtract(i, 'hours').startOf('hour');
      buckets.push({
        time: time.format('h A'),
        timestamp: time,
        count: 0
      });
    }

    logs.forEach(log => {
      const start = moment(log.startTime);
      const end = log.endTime ? moment(log.endTime) : moment();
      
      buckets.forEach(bucket => {
        const bucketStart = bucket.timestamp;
        const bucketEnd = moment(bucket.timestamp).add(1, 'hour');
        
        // If session was active during this hour
        if (start.isBefore(bucketEnd) && end.isAfter(bucketStart)) {
          bucket.count++;
        }
      });
    });

    setPulseData(buckets.map(b => ({ x: b.time, y: b.count })));
  }, []);

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const usersRes = await api.get('/api/admin/employees', authHeader(token));
      const presenceRes = await api.get('/api/presence/all', authHeader(token));
      const presenceMap = new Map((presenceRes.data || []).map(p => [p.userId, p]));
      const updatedEmployees = (usersRes.data || []).map(user => {
        const presenceData = presenceMap.get(user._id);
        return {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: presenceData && presenceData.active ? 'Active' : 'Offline',
          checkInTime: presenceData?.startTime ? new Date(presenceData.startTime) : null,
          lastActivity: presenceData?.lastActivity ? new Date(presenceData.lastActivity) : null,
        };
      });
      setEmployees(updatedEmployees);
      aggregatePulseData(presenceRes.data || []);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching employees or presence:', error);
      message.error('Failed to load employee list.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const updateEmployeeRealtime = useCallback((userId, updates) => {
    setEmployees(prev => prev.map(emp => emp.id === userId ? { ...emp, ...updates } : emp));
    setLastUpdated(new Date());
  }, []);

  useEffect(() => { fetchInitialData(); }, [fetchInitialData]);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => { fetchInitialData(); }, 30000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, fetchInitialData]);

  useEffect(() => {
    if (!socket.connected) socket.connect();

    const handleOnlineUsersList = (onlineUsers) => { setSocketStatus(onlineUsers || {}); setLastUpdated(new Date()); };
    const handleCheckIn = ({ userId, startTime }) => updateEmployeeRealtime(userId, { status: 'Active', checkInTime: new Date(startTime), lastActivity: new Date(startTime) });
    const handleCheckOut = ({ userId }) => updateEmployeeRealtime(userId, { status: 'Offline', checkInTime: null, lastActivity: null });
    const handleActivityUpdate = ({ userId, lastActivity }) => updateEmployeeRealtime(userId, { lastActivity: new Date(lastActivity) });
    const handleUserConnected = ({ userId }) => { setSocketStatus(prev => ({ ...prev, [userId]: true })); setLastUpdated(new Date()); };
    const handleUserDisconnected = ({ userId }) => { setSocketStatus(prev => { const s = { ...prev }; delete s[userId]; return s; }); setLastUpdated(new Date()); };

    socket.emit('requestOnlineUsers');
    socket.on('onlineUsersList', handleOnlineUsersList);
    socket.on('userConnected', handleUserConnected);
    socket.on('userDisconnected', handleUserDisconnected);
    socket.on('checkInEvent', handleCheckIn);
    socket.on('checkOutEvent', handleCheckOut);
    socket.on('activityUpdateEvent', handleActivityUpdate);

    return () => {
      socket.off('onlineUsersList', handleOnlineUsersList);
      socket.off('userConnected', handleUserConnected);
      socket.off('userDisconnected', handleUserDisconnected);
      socket.off('checkInEvent', handleCheckIn);
      socket.off('checkOutEvent', handleCheckOut);
      socket.off('activityUpdateEvent', handleActivityUpdate);
    };
  }, [updateEmployeeRealtime]);

  const stats = useMemo(() => {
    const total = employees.length;
    const online = employees.filter(emp => socketStatus[emp.id]).length;
    const checkedIn = employees.filter(emp => emp.status === 'Active').length;
    const inactive = total - online;
    return { total, online, checkedIn, inactive };
  }, [employees, socketStatus]);

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const matchesSearch = emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchQuery.toLowerCase());
      const isOnline = !!socketStatus[emp.id];
      const isCheckedIn = emp.status === 'Active';
      let matchesStatus = true;
      if (statusFilter === 'online') matchesStatus = isOnline;
      else if (statusFilter === 'offline') matchesStatus = !isOnline;
      else if (statusFilter === 'checkedIn') matchesStatus = isCheckedIn;
      else if (statusFilter === 'notCheckedIn') matchesStatus = !isCheckedIn;
      return matchesSearch && matchesStatus;
    });
  }, [employees, searchQuery, statusFilter, socketStatus]);

  const columns = useMemo(() => [
    {
      accessorKey: 'name',
      header: 'Employee',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#1C4C41] flex items-center justify-center text-[#DAF4E9] font-black border border-white/10 flex-shrink-0 shadow-lg">
            {row.original.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-[#DAF4E9] truncate tracking-tight">{row.original.name}</div>
            <div className="text-[10px] text-[#DAF4E9]/40 font-medium truncate uppercase tracking-widest">{row.original.email}</div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ getValue }) => {
        const role = getValue();
        return (
          <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-widest bg-[#184A3F] text-[#DAF4E9] border border-white/5 uppercase shadow-md">
            {role}
          </span>
        );
      },
    },
    {
      accessorKey: 'onlineStatus',
      header: 'Online',
      cell: ({ row }) => {
        const isOnline = !!socketStatus[row.original.id];
        return (
          <div className="flex items-center gap-2">
            {isOnline ? (
              <>
                <div className="relative">
                  <FaCircle className="w-2.5 h-2.5 text-[#FFAF3F]" />
                  <div className="absolute inset-0 animate-ping"><FaCircle className="w-2.5 h-2.5 text-[#FFAF3F] opacity-75" /></div>
                </div>
                <span className="text-[#FFAF3F] font-black text-[11px] uppercase tracking-wider">Online</span>
              </>
            ) : (
              <>
                <FaCircle className="w-2.5 h-2.5 text-[#FFAF3F]/30" />
                <span className="text-[#FFAF3F]/40 font-black text-[11px] uppercase tracking-wider">Offline</span>
              </>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Session',
      cell: ({ getValue }) => {
        const status = getValue();
        return status === 'Active' ? (
          <div className="flex items-center gap-2 text-blue-400">
            <CheckCircleOutlined className="w-4 h-4 translate-y-[-1px]" />
            <span className="font-medium">Checked In</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-gray-500">
            <CloseCircleOutlined className="w-4 h-4 translate-y-[-1px]" />
            <span className="font-medium">Not In</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'checkInTime',
      header: 'Check-In',
      cell: ({ getValue }) => {
        const time = getValue();
        return time ? (
          <div className="flex items-center gap-2 text-[#DCF5EA]">
            <HistoryOutlined className="w-3.5 h-3.5 opacity-60" />
            <span className="font-bold text-[11px] tracking-tight">{moment(time).format('h:mm A')}</span>
          </div>
        ) : <span className="text-[#DAF4E9]/20 font-bold text-[11px] uppercase tracking-widest">N/A</span>;
      },
    },
    {
      accessorKey: 'lastActivity',
      header: 'Activity',
      cell: ({ getValue }) => {
        const activityTime = getValue();
        if (!activityTime) return <span className="text-[#DAF4E9]/20 font-bold text-[11px] uppercase tracking-widest">N/A</span>;
        const diffInMinutes = moment().diff(moment(activityTime), 'minutes');
        let statusText, Icon = HistoryOutlined, opacity = 'opacity-40';
        
        if (diffInMinutes < 5) { 
          statusText = 'Active'; 
          Icon = SyncOutlined; 
          opacity = 'opacity-100'; 
        } else if (diffInMinutes < 15) { 
          statusText = 'Idle'; 
          opacity = 'opacity-60';
        } else { 
          statusText = 'Inactive'; 
          opacity = 'opacity-40';
        }

        return (
          <div className={`flex items-center gap-2 text-[#FFAF3F] ${opacity} font-black text-[11px] uppercase tracking-wider`}>
            <Icon className={`w-3.5 h-3.5 ${statusText === 'Active' ? 'animate-spin' : ''}`} />
            <span>{statusText}</span>
          </div>
        );
      },
    },
  ], [socketStatus]);

  const table = useReactTable({
    data: filteredEmployees,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const filters = [
    { value: 'all', label: 'All' },
    { value: 'online', label: 'Online' },
    { value: 'offline', label: 'Offline' },
    { value: 'checkedIn', label: 'Checked In' },
    { value: 'notCheckedIn', label: 'Not Checked In' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Employees" 
          value={stats.total} 
          icon={<UserOutlined />} 
          color="blue" 
          delay={0}
        />
        <StatCard 
          title="Online" 
          value={stats.online} 
          icon={<SyncOutlined className="animate-spin" />} 
          color="green" 
          delay={0.1}
        />
        <StatCard 
          title="Checked In" 
          value={stats.checkedIn} 
          icon={<CheckCircleOutlined />} 
          color="purple" 
          delay={0.2}
        />
        <StatCard 
          title="Inactive" 
          value={stats.inactive} 
          icon={<CloseCircleOutlined />} 
          color="red" 
          delay={0.3}
        />
      </div>

      {/* Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SessionPulseChart data={pulseData} />
        </div>
        <div className="lg:col-span-1">
          <ConnectivityDonut stats={stats} />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-3xl rounded-3xl border border-white/20 overflow-hidden shadow-[0_10px_30px_rgba(22,65,55,0.2)]"
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[#DAF4E9] flex items-center gap-3">
                <DashboardOutlined className="text-[#DAF4E9]" />
                <span>Active Sessions Monitor</span>
              </h2>
              <p className="text-[#DAF4E9]/50 text-sm mt-1">
                Real-time workforce activity and connectivity tracking
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 text-xs uppercase tracking-widest ${
                  autoRefresh
                    ? 'bg-[#17493E] text-[#DAF4E9] shadow-[0_0_15px_rgba(23,73,62,0.4)]'
                    : 'bg-white/5 text-[#DAF4E9]/40 border border-white/10'
                }`}
              >
                <SyncOutlined className={autoRefresh ? 'animate-spin' : ''} />
                {autoRefresh ? 'Live' : 'Static'}
              </button>
              <button
                onClick={fetchInitialData}
                className="px-4 py-2 rounded-xl bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] font-bold text-xs uppercase tracking-widest shadow-xl transition-all flex items-center gap-2"
              >
                <SyncOutlined />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="p-6 border-b border-white/10 bg-white/5 space-y-4">
          <div className="relative group">
            <SearchOutlined className="absolute left-4 top-1/2 -translate-y-1/2 text-[#DAF4E9]/40 group-focus-within:text-[#DAF4E9] transition-colors" />
            <input
              type="text"
              placeholder="Search monitor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-black/20 border border-white/10 rounded-2xl text-[#DAF4E9] placeholder-[#DAF4E9]/20 focus:outline-none focus:border-[#DAF4E9]/40 transition-all text-sm font-medium"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {filters.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                className={`px-4 py-1.5 rounded-full font-bold transition-all text-[11px] uppercase tracking-wider ${
                  statusFilter === filter.value
                    ? 'bg-[#DAF4E9] text-[#17493E] shadow-[0_0_15px_rgba(218,244,233,0.3)]'
                    : 'bg-white/5 text-[#DAF4E9]/40 border border-white/10 hover:bg-white/10'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table — desktop / Card list — mobile */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-black">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-6 py-4 text-left text-[11px] font-black text-[#DAF4E9]/60 uppercase tracking-widest cursor-pointer hover:bg-white/5 transition-colors border-b border-white/10"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <div className="flex items-center gap-2">
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {header.column.getIsSorted() && (
                              <span className="text-[#DAF4E9]">
                                {header.column.getIsSorted() === 'asc'
                                  ? <MdArrowUpward className="w-3.5 h-3.5" />
                                  : <MdArrowDownward className="w-3.5 h-3.5" />}
                              </span>
                            )}
                          </div>
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-white/5">
                  {table.getRowModel().rows.map((row) => (
                    <motion.tr
                      key={row.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-gray-800/50 cursor-pointer transition-all"
                      onClick={() => setSelectedEmployee(row.original)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-6 py-4 whitespace-nowrap">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-gray-800">
              {table.getRowModel().rows.length === 0 ? (
                <div className="py-12 text-center text-gray-500 text-sm">No employees found</div>
              ) : (
                table.getRowModel().rows.map((row) => {
                  const emp = row.original;
                  const isOnline = !!socketStatus[emp.id];
                  const diffInMinutes = emp.lastActivity ? moment().diff(moment(emp.lastActivity), 'minutes') : null;
                  let activityColor = 'text-gray-500', activityText = 'N/A';
                  if (diffInMinutes !== null) {
                    if (diffInMinutes < 5) { activityColor = 'text-green-400'; activityText = 'Active'; }
                    else if (diffInMinutes < 15) { activityColor = 'text-yellow-400'; activityText = 'Idle'; }
                    else { activityColor = 'text-orange-400'; activityText = 'Inactive'; }
                  }
                  return (
                    <motion.div
                      key={row.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-4 hover:bg-gray-800/40 cursor-pointer transition-all"
                      onClick={() => setSelectedEmployee(emp)}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
                          {emp.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-white truncate">{emp.name}</div>
                          <div className="text-xs text-gray-400 truncate">{emp.email}</div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {isOnline ? (
                            <div className="relative">
                              <FaCircle className="w-2.5 h-2.5 text-green-500" />
                              <div className="absolute inset-0 animate-ping"><FaCircle className="w-2.5 h-2.5 text-green-500 opacity-75" /></div>
                            </div>
                          ) : (
                            <FaCircle className="w-2.5 h-2.5 text-red-500" />
                          )}
                          <span className={`text-xs font-medium ${isOnline ? 'text-green-400' : 'text-red-400'}`}>
                            {isOnline ? 'Online' : 'Offline'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="bg-gray-800/60 rounded-lg p-2">
                          <div className="text-gray-500 mb-1">Role</div>
                          <div className="text-blue-400 font-semibold uppercase">{emp.role}</div>
                        </div>
                        <div className="bg-gray-800/60 rounded-lg p-2">
                          <div className="text-gray-500 mb-1">Session</div>
                          <div className={emp.status === 'Active' ? 'text-blue-400 font-medium' : 'text-gray-500'}>
                            {emp.status === 'Active' ? 'Checked In' : 'Not In'}
                          </div>
                        </div>
                        <div className="bg-gray-800/60 rounded-lg p-2">
                          <div className="text-gray-500 mb-1">Activity</div>
                          <div className={`font-medium ${activityColor}`}>{activityText}</div>
                        </div>
                      </div>

                      {emp.checkInTime && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-purple-300">
                          <IoTime className="w-3 h-3" />
                          <span>Checked in at {moment(emp.checkInTime).format('h:mm A')}</span>
                        </div>
                      )}
                    </motion.div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* Pagination */}
        <div className="p-4 sm:p-6 border-t border-gray-800 bg-gray-900/30">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-gray-400 text-center sm:text-left">
              {filteredEmployees.length === 0
                ? 'No results'
                : `${table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–${Math.min(
                    (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                    filteredEmployees.length
                  )} of ${filteredEmployees.length}`}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="px-4 py-2 rounded-xl bg-white/5 text-[#DAF4E9]/60 disabled:opacity-20 disabled:cursor-not-allowed hover:bg-white/10 transition-all flex items-center gap-2 text-[11px] font-black uppercase tracking-widest border border-white/5"
              >
                <FaChevronLeft className="w-2.5 h-2.5" />
                <span>Prev</span>
              </button>
              <div className="px-4 py-2 bg-[#17493E]/40 rounded-xl text-[#DAF4E9] text-xs font-bold border border-[#DAF4E9]/20">
                {table.getState().pagination.pageIndex + 1} / {table.getPageCount() || 1}
              </div>
              <button
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="px-4 py-2 rounded-xl bg-white/5 text-[#DAF4E9]/60 disabled:opacity-20 disabled:cursor-not-allowed hover:bg-white/10 transition-all flex items-center gap-2 text-[11px] font-black uppercase tracking-widest border border-white/5"
              >
                <span>Next</span>
                <FaChevronRight className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {selectedEmployee && (
          <EmployeeDetailsDrawer
            employee={selectedEmployee}
            isOnline={!!socketStatus[selectedEmployee.id]}
            onClose={() => setSelectedEmployee(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}



function SessionPulseChart({ data }) {
  const options = {
    chart: {
      type: 'area',
      toolbar: { show: false },
      sparkline: { enabled: false },
      background: 'transparent',
      animations: { enabled: true, easing: 'easeinout', speed: 800 }
    },
    colors: ['#DAF4E9'],
    stroke: { curve: 'smooth', width: 3, colors: ['#DAF4E9'] },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.45,
        opacityTo: 0.05,
        stops: [20, 100, 100, 100]
      }
    },
    grid: { borderColor: 'rgba(218, 244, 233, 0.05)', strokeDashArray: 4 },
    xaxis: {
      categories: data.map(d => d.x),
      labels: { style: { colors: '#DAF4E9', opacity: 0.5, fontWeight: 600, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      forceNiceScale: true,
      labels: { style: { colors: '#DAF4E9', opacity: 0.5, fontWeight: 600, fontSize: '10px' } }
    },
    markers: { size: 4, colors: ['#17493E'], strokeColors: '#DAF4E9', strokeWidth: 2, hover: { size: 6 } },
    tooltip: {
      theme: 'dark',
      y: { formatter: (val) => `${val} Active Sessions` }
    }
  };

  const series = [{
    name: 'Active Sessions',
    data: data.map(d => d.y)
  }];

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-3xl border border-white/10 p-6 shadow-[0_10px_30px_rgba(22,65,55,0.2)] h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[#DAF4E9] text-lg font-black uppercase tracking-widest flex items-center gap-2">
          <ThunderboltOutlined className="text-[#FFAF3F]" />
          Session Pulse
        </h3>
        <span className="text-[10px] font-black uppercase tracking-widest text-[#DAF4E9]/40 bg-white/5 px-2 py-1 rounded-full border border-white/5">Trend (12h)</span>
      </div>
      <ApexChart options={options} series={series} type="area" height={260} />
    </div>
  );
}

function ConnectivityDonut({ stats }) {
  const data = {
    labels: ['Online', 'Offline', 'Idle'],
    datasets: [{
      data: [stats.online, stats.total - stats.online, Math.round(stats.online * 0.3)],
      backgroundColor: ['#DAF4E9', '#17493E', '#FFAF3F'],
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 2,
      hoverOffset: 15
    }]
  };

  const options = {
    cutout: '75%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#DAF4E9',
          font: { weight: '900', size: 10, family: 'Inter' },
          padding: 20,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      tooltip: {
        backgroundColor: '#1E1E1E',
        titleFont: { size: 14, weight: 'bold' },
        bodyFont: { size: 12 },
        padding: 15,
        cornerRadius: 12,
        displayColors: false
      }
    },
    maintainAspectRatio: false
  };

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-3xl border border-white/10 p-6 shadow-[0_10px_30px_rgba(22,65,55,0.2)] h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[#DAF4E9] text-lg font-black uppercase tracking-widest flex items-center gap-2">
          <CloudOutlined className="text-[#DAF4E9]" />
          Balance
        </h3>
      </div>
      <div className="relative h-[220px]">
        <Doughnut data={data} options={options} />
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none translate-y-[-10px]">
          <span className="text-[#DAF4E9] text-3xl font-black">{stats.online}</span>
          <span className="text-[#DAF4E9]/20 text-[10px] font-black uppercase">Live Online</span>
        </div>
      </div>
    </div>
  );
}

function EmployeeDetailsDrawer({ employee, isOnline, onClose }) {
  const sessionDuration = employee.checkInTime
    ? moment.duration(moment().diff(moment(employee.checkInTime)))
    : null;

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
      />
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 h-full w-full sm:w-[420px] md:w-[500px] bg-gray-900 border-l border-gray-800 z-50 overflow-y-auto"
      >
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-black text-[#DAF4E9] uppercase tracking-tighter">Session Profile</h3>
            <button
              onClick={onClose}
              className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-[#DAF4E9]/40 hover:text-[#DAF4E9] transition-all border border-white/10"
            >
              <CloseCircleOutlined className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 p-8 mb-8 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-[#17493E]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex flex-col items-center text-center relative z-10">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#17493E] to-[#203A31] border-4 border-white/10 flex items-center justify-center text-[#DAF4E9] text-4xl font-black mb-4 shadow-2xl">
                {employee.name.charAt(0).toUpperCase()}
              </div>
              <h4 className="text-2xl font-black text-[#DAF4E9] tracking-tight">{employee.name}</h4>
              <p className="text-[#DAF4E9]/40 text-sm font-medium mb-4">{employee.email}</p>
              
              <div className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 flex items-center gap-2">
                {isOnline ? (
                  <>
                    <SyncOutlined spin className="text-green-400 text-xs" />
                    <span className="text-green-400 text-[10px] font-black uppercase tracking-widest">Active Connection</span>
                  </>
                ) : (
                  <>
                    <CloseCircleOutlined className="text-red-400 text-xs" />
                    <span className="text-red-400 text-[10px] font-black uppercase tracking-widest">Disconnected</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4">
            <DetailItem icon={<MdPerson className="w-5 h-5" />} label="Role" value={employee.role.toUpperCase()} />
            <DetailItem
              icon={<IoCheckmarkCircle className="w-5 h-5" />}
              label="Session Status"
              value={employee.status === 'Active' ? 'Checked In' : 'Not Checked In'}
              valueColor={employee.status === 'Active' ? 'text-blue-400' : 'text-gray-400'}
            />
            <DetailItem
              icon={<IoTime className="w-5 h-5" />}
              label="Check-In Time"
              value={employee.checkInTime ? moment(employee.checkInTime).format('h:mm:ss A') : 'N/A'}
            />
            <DetailItem
              icon={<FaClock className="w-5 h-5" />}
              label="Session Duration"
              value={sessionDuration ? `${Math.floor(sessionDuration.asHours())}h ${sessionDuration.minutes()}m` : 'N/A'}
            />
            <DetailItem
              icon={<MdAccessTime className="w-5 h-5" />}
              label="Last Activity"
              value={employee.lastActivity ? moment(employee.lastActivity).fromNow() : 'N/A'}
            />
            <DetailItem icon={<FaDesktop className="w-5 h-5" />} label="Device Info" value="Web Browser" />
          </div>
        </div>
      </motion.div>
    </>
  );
}

function DetailItem({ icon, label, value, valueColor = 'text-white' }) {
  return (
    <div className="bg-gray-800/50 rounded-lg p-3 sm:p-4">
      <div className="flex items-center gap-3">
        <div className="text-green-400 flex-shrink-0">{icon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-gray-400 text-sm">{label}</p>
          <p className={`font-medium ${valueColor} mt-1 truncate`}>{value}</p>
        </div>
      </div>
    </div>
  );
}
