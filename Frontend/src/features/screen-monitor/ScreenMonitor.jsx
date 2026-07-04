import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../../shared/utils/socket';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  DesktopOutlined, 
  VideoCameraOutlined, 
  TeamOutlined, 
  ThunderboltOutlined, 
  SyncOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
  EyeOutlined,
  UserOutlined,
  HistoryOutlined,
  LoadingOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import { message } from 'antd';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import moment from 'moment';

export default function ScreenMonitor({ adminUser }) {
    const [liveStreams, setLiveStreams] = useState({});
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [connectedUsers, setConnectedUsers] = useState([]);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [streamQuality, setStreamQuality] = useState('medium'); // low, medium, high
    const [isFullscreen, setIsFullscreen] = useState(false);
    
    const mainStreamRef = useRef(null);
    const autoRefreshRef = useRef(null);

    useEffect(() => {
        console.log('🔧 ScreenMonitor: Setting up socket listeners for admin user:', adminUser?.name);
        
        // Register admin user
        if (adminUser) {
            console.log('📡 Registering admin user with socket');
            socket.emit('registerUser', {
                userId: adminUser?.id || adminUser?._id,
                userRole: 'admin',
                userName: adminUser?.name,
                userEmail: adminUser?.email
            });
        }

        const handleStreamData = (data) => {
            console.log('📺 Received stream data from:', data.user?.name, 'userId:', data.userId);
            setLiveStreams(prev => ({
                ...prev,
                [data.userId]: {
                    screen: data.screen,
                    webcam: data.webcam,
                    timestamp: data.timestamp,
                    user: data.user,
                    lastUpdated: new Date().toISOString()
                }
            }));
            
            if (!selectedUserId) setSelectedUserId(data.userId);
            setLastUpdated(new Date().toLocaleTimeString());
        };

        const handleEndStream = (userId) => {
            console.log('🔴 Stream ended for user:', userId);
            setLiveStreams(prev => {
                const newState = { ...prev };
                delete newState[userId];
                return newState;
            });
            if (selectedUserId === userId) setSelectedUserId(Object.keys(liveStreams)[0] || null);
        };

        const handleUserConnected = (user) => {
            console.log('🟢 User connected:', user);
            setConnectedUsers(prev => {
                const exists = prev.find(u => u.userId === user.userId);
                if (exists) return prev;
                return [...prev, { ...user, lastSeen: new Date().toISOString() }];
            });
        };

        const handleUserDisconnected = (userId) => {
            console.log('🔴 User disconnected:', userId);
            setConnectedUsers(prev => prev.filter(u => u.userId !== userId));
        };

        const handleInitialStreams = (streams) => {
            console.log('📋 Received initial streams:', streams);
            const streamsObj = {};
            streams.forEach(stream => {
                streamsObj[stream.userId] = stream;
            });
            setLiveStreams(streamsObj);
            if (streams.length > 0 && !selectedUserId) {
                setSelectedUserId(streams[0].userId);
            }
        };

        // Request specific stream if needed
        const requestStream = (userId) => {
            socket.emit('requestStream', userId);
        };

        socket.on('liveStream', handleStreamData);
        socket.on('endStream', handleEndStream);
        socket.on('userConnected', handleUserConnected);
        socket.on('userDisconnected', handleUserDisconnected);
        socket.on('initialStreams', handleInitialStreams);
        socket.on('streamUpdate', handleStreamData);

        // Auto-refresh selected stream
        if (autoRefresh && selectedUserId) {
            autoRefreshRef.current = setInterval(() => {
                if (selectedUserId && liveStreams[selectedUserId]) {
                    requestStream(selectedUserId);
                }
            }, 2000);
        }

        return () => {
            socket.off('liveStream', handleStreamData);
            socket.off('endStream', handleEndStream);
            socket.off('userConnected', handleUserConnected);
            socket.off('userDisconnected', handleUserDisconnected);
            socket.off('initialStreams', handleInitialStreams);
            socket.off('streamUpdate', handleStreamData);
            
            if (autoRefreshRef.current) {
                clearInterval(autoRefreshRef.current);
            }
        };
    }, [selectedUserId, autoRefresh, adminUser]);

    const activeUsers = Object.keys(liveStreams).map(id => ({
        id,
        ...liveStreams[id].user,
        status: 'Online',
        lastActivity: liveStreams[id].timestamp
    }));

    const selectedStream = liveStreams[selectedUserId];

    const handleFullscreen = () => {
        if (!mainStreamRef.current) return;
        
        if (!document.fullscreenElement) {
            mainStreamRef.current.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable fullscreen: ${err.message}`);
            });
            setIsFullscreen(true);
        } else {
            document.exitFullscreen();
            setIsFullscreen(false);
        }
    };

    const refreshSelectedStream = () => {
        if (selectedUserId) {
            socket.emit('requestStream', selectedUserId);
            message.success("Stream refreshed");
        }
    };

    const getTimeSince = (timestamp) => {
        if (!timestamp) return 'N/A';
        const diff = new Date() - new Date(timestamp);
        const minutes = Math.floor(diff / 60000);
        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        return `${hours}h ago`;
    };

    return (
        <div className="space-y-6">
            {/* Top Stat Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <StatCard 
                    title="Active Streams" 
                    value={activeUsers.length} 
                    icon={<DesktopOutlined />} 
                    color="green" 
                />
                <StatCard 
                    title="Socket Users" 
                    value={connectedUsers.length} 
                    icon={<TeamOutlined />} 
                    color="blue" 
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[80vh]">
                {/* Sidebar - User List */}
                <div className="lg:col-span-1 bg-white/10 backdrop-blur-3xl rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col h-full">
                    <div className="mb-6">
                        <h3 className="text-[#DAF4E9] font-poppins font-black text-xs capitalize tracking-widest mb-4 flex items-center gap-3">
                            <EyeOutlined className="text-[#DAF4E9]/40" />
                            Live Workforce
                        </h3>
                        <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
                            <p className="flex items-center justify-between text-[10px] font-poppins font-black capitalize tracking-widest text-[#DAF4E9]/60">
                                <span>Broadcasting Now</span>
                                <span className="text-green-400 animate-pulse">{activeUsers.length} Live</span>
                            </p>
                        </div>
                    </div>

                    <div className="space-y-3 overflow-y-auto flex-grow pr-2 custom-scrollbar">
                        {activeUsers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-12 text-center opacity-40">
                                <LoadingOutlined className="text-4xl mb-4" />
                                <p className="text-[10px] font-poppins font-black capitalize tracking-widest text-[#DAF4E9]">Waiting for streams...</p>
                            </div>
                        ) : (
                            activeUsers.map(user => (
                                <motion.div
                                    key={user.id}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setSelectedUserId(user.id)}
                                    className={`p-4 rounded-2xl cursor-pointer transition-all border ${
                                        selectedUserId === user.id 
                                            ? 'bg-[#17493E] border-[#DAF4E9]/40 shadow-2xl shadow-[#164137]' 
                                            : 'bg-white/5 border-white/10 hover:bg-white/10'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="relative">
                                                <div className="w-10 h-10 rounded-full bg-[#1C4C41] border border-white/10 flex items-center justify-center text-[#DAF4E9] font-black shadow-lg">
                                                    {user.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-2 border-[#0F1715] rounded-full shadow-lg"></div>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[#DAF4E9] font-poppins font-bold truncate tracking-tight">{user.name}</p>
                                                <p className="text-[#DAF4E9]/40 text-[9px] font-poppins font-black capitalize tracking-widest truncate">{user.email}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="flex flex-col items-end gap-1">
                                                <span className="text-[8px] font-poppins font-black text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full border border-green-400/20">Live</span>
                                                <span className="text-[9px] font-poppins font-bold text-[#DAF4E9]/40">{getTimeSince(user.lastActivity)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>

                {/* Main View - Command Feed */}
                <div className="lg:col-span-3 bg-white/10 backdrop-blur-3xl rounded-3xl p-8 border border-white/10 shadow-2xl flex flex-col">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-6">
                        <div>
                            <h3 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter flex items-center gap-3">
                                <DesktopOutlined className="text-[#DAF4E9]" />
                                Visual Intelligence
                            </h3>
                            <div className="flex items-center gap-3 mt-1">
                                <p className="text-[#DAF4E9]/40 text-[10px] font-poppins font-black capitalize tracking-widest">
                                    {selectedStream ? `Secure Feed: ${selectedStream.user?.name}` : 'Awaiting manual feed selection'}
                                </p>
                                {selectedStream && <span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span>}
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setAutoRefresh(!autoRefresh)}
                                className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-poppins font-black text-[10px] capitalize tracking-widest transition-all ${
                                    autoRefresh 
                                        ? 'bg-[#184A3F] text-[#DAF4E9] border border-[#DAF4E9]/20 shadow-xl' 
                                        : 'bg-white/5 text-[#DAF4E9]/40 border border-white/10'
                                }`}
                            >
                                <SyncOutlined className={autoRefresh ? 'animate-spin' : ''} />
                                Auto-Sync
                            </button>
                            <button
                                onClick={refreshSelectedStream}
                                className="px-6 py-3 bg-[#203A31] hover:bg-[#17493E] text-[#DAF4E9] rounded-2xl font-poppins font-black text-[10px] capitalize tracking-widest border border-white/10 transition-all shadow-xl flex items-center gap-2"
                            >
                                <ThunderboltOutlined />
                                Refresh
                            </button>
                        </div>
                    </div>

                    {!selectedStream ? (
                        <div className="flex flex-col items-center justify-center flex-grow text-center opacity-20 py-20">
                            <DesktopOutlined className="text-8xl mb-8 text-[#DAF4E9]" />
                            <h4 className="text-2xl font-poppins font-black text-[#DAF4E9] capitalize tracking-widest">No Active Target</h4>
                            <p className="text-[#DAF4E9] font-poppins max-w-sm mt-2 text-sm">Initialize a session by selecting an available employee from the Live Workforce panel.</p>
                        </div>
                    ) : (
                        <AnimatePresence mode="wait">
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-8 flex-grow" 
                                ref={mainStreamRef}
                            >
                                {/* Selected User Dashboard Bar */}
                                <div className="bg-black/60 rounded-3xl p-6 border border-white/10 shadow-2xl relative overflow-hidden group">
                                    <div className="absolute inset-0 bg-gradient-to-r from-[#17493E]/20 to-transparent pointer-events-none"></div>
                                    <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                                        <div className="flex items-center gap-5">
                                            <div className="w-16 h-16 rounded-2xl bg-[#1C4C41] border border-white/10 flex items-center justify-center text-3xl font-black text-[#DAF4E9] shadow-inner">
                                                {selectedStream.user?.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="text-2xl text-[#DAF4E9] font-poppins font-black tracking-tighter">{selectedStream.user?.name}</p>
                                                <div className="flex items-center gap-4 mt-1">
                                                    <span className="text-[10px] font-poppins font-black capitalize tracking-widest text-[#DAF4E9]/40">{selectedStream.user?.role || 'Unit Agent'}</span>
                                                    <span className="flex items-center gap-2 text-[10px] font-poppins font-black capitalize border border-green-500/20 bg-green-500/10 text-green-400 px-3 py-1 rounded-full">
                                                        <HistoryOutlined /> {new Date(selectedStream.timestamp).toLocaleTimeString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="flex items-center gap-4">
                                            <button
                                                onClick={handleFullscreen}
                                                className="px-6 py-3 bg-[#DAF4E9]/10 hover:bg-[#DAF4E9]/20 text-[#DAF4E9] rounded-2xl font-poppins font-black text-[10px] capitalize tracking-widest transition-all border border-white/10 flex items-center gap-2"
                                            >
                                                {isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
                                                {isFullscreen ? 'Exit Mode' : 'Immersive'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                
                                {/* Feeds Visualizer */}
                                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 flex-grow">
                                    <div className="lg:col-span-3">
                                        <div className="bg-black/80 rounded-3xl border-2 border-[#184A3F] overflow-hidden shadow-2xl relative group">
                                            <div className="bg-black/90 px-6 py-4 border-b border-white/5 flex items-center justify-between">
                                                <h4 className="text-[#DAF4E9] text-xs font-poppins font-black capitalize tracking-widest flex items-center gap-3">
                                                    <DesktopOutlined className="text-blue-400" />
                                                    Encrypted Screen Feed
                                                </h4>
                                                <span className="text-[9px] font-poppins font-black capitalize tracking-widest text-[#DAF4E9]/20">720P Secure Stream</span>
                                            </div>
                                            <div className="p-4 bg-gradient-to-b from-transparent to-[#164137]/10">
                                                <img 
                                                    src={selectedStream.screen} 
                                                    alt="Feed" 
                                                    className="w-full rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-8 lg:col-span-1">
                                        {/* Webcam Frame */}
                                        <div className="bg-black/80 rounded-3xl border-2 border-[#184A3F] overflow-hidden shadow-2xl group">
                                            <div className="bg-black/90 px-6 py-3 border-b border-white/5">
                                                <h4 className="text-[#DAF4E9] text-xs font-poppins font-black capitalize tracking-widest flex items-center gap-3">
                                                    <VideoCameraOutlined className="text-red-400" />
                                                    Identity CAM
                                                </h4>
                                            </div>
                                            <div className="p-4">
                                                {selectedStream.webcam ? (
                                                    <img 
                                                        src={selectedStream.webcam} 
                                                        alt="CAM" 
                                                        className="w-full rounded-2xl aspect-video object-cover border border-white/5"
                                                    />
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center bg-white/5 rounded-2xl aspect-video p-6 border border-white/5">
                                                        <VideoCameraOutlined className="text-4xl text-[#DAF4E9]/10 mb-2" />
                                                        <p className="text-[9px] font-poppins font-black capitalize tracking-widest text-[#DAF4E9]/30 text-center leading-relaxed">No Optical Signal Detected</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Feed Statistics */}
                                        <div className="bg-[#17493E]/20 rounded-3xl border border-[#DAF4E9]/10 p-6 flex flex-col justify-between">
                                            <h4 className="text-[#DAF4E9] text-xs font-poppins font-black capitalize tracking-widest mb-6 flex items-center gap-3">
                                                <UserOutlined /> Session Details
                                            </h4>
                                            <div className="space-y-4">
                                                <div>
                                                    <p className="text-[9px] font-poppins font-black capitalize tracking-widest text-[#DAF4E9]/40 mb-1">Last Transmission</p>
                                                    <p className="text-[#DAF4E9] font-poppins font-bold text-xs">{new Date(selectedStream.timestamp).toLocaleString()}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-poppins font-black capitalize tracking-widest text-[#DAF4E9]/40 mb-1">Stream Delay</p>
                                                    <p className="text-green-400 font-poppins font-bold text-xs flex items-center gap-2">
                                                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                                                        {getTimeSince(selectedStream.lastUpdated)}
                                                    </p>
                                                </div>
                                                <div className="pt-4 border-t border-[#DAF4E9]/5">
                                                    <div className="flex justify-between items-center bg-black/40 px-4 py-2 rounded-xl text-[9px] font-poppins font-black">
                                                        <span className="text-[#DAF4E9]/40 capitalize">Compression</span>
                                                        <span className="text-[#DAF4E9] capitalize">Medium</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    )}
                </div>
            </div>
        </div>
    );
}
