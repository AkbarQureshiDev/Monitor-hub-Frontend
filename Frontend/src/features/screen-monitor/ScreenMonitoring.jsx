import React, { useState, useRef, useEffect } from "react";
import { socket } from "../../shared/utils/socket";
import { 
    MonitorOutlined, 
    VideoCameraOutlined, 
    EyeOutlined, 
    CloudUploadOutlined,
    PoweroffOutlined,
    SyncOutlined,
    SafetyCertificateOutlined,
    InfoCircleOutlined
} from '@ant-design/icons';
import { StatCard } from '../../shared/components/admin/analytics/StatCard';
import { motion, AnimatePresence } from 'framer-motion';
import { message } from "antd";

const STREAM_INTERVAL = 3000; // Increased frequency for smoother updates

export default function ScreenMonitoring({ user }) {
    const [isStreaming, setIsStreaming] = useState(false);
    const [localScreenPreview, setLocalScreenPreview] = useState(null);
    const [localWebcamPreview, setLocalWebcamPreview] = useState(null);
    const [streamStats, setStreamStats] = useState({
        fps: 0,
        lastUpdate: null,
        frameCount: 0
    });
    
    const screenVideoRef = useRef(null);
    const webcamVideoRef = useRef(null);
    const intervalRef = useRef(null);
    const streamsRef = useRef({ screen: null, webcam: null });
    const frameCountRef = useRef(0);
    const lastUpdateRef = useRef(Date.now());

    useEffect(() => {
        console.log('🔧 ScreenMonitoring: Setting up for user:', user?.name);
        
        // Register user with socket
        if (user) {
            console.log('📡 Registering employee user with socket');
            socket.emit('registerUser', {
                userId: user?.id || user?._id,
                userRole: 'employee',
                userName: user?.name,
                userEmail: user?.email
            });
        }

        // Cleanup on unmount
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            if (isStreaming) {
                stopMonitoring();
            }
        };
    }, [user]);

    const captureFrame = (video) => {
        if (!video || video.paused || video.ended || video.readyState < 2) return null;
        
        const canvas = document.createElement("canvas");
        // Adjust dimensions for better quality/performance balance
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", 0.7); // Increased quality
    };

    const startMonitoring = async () => {
        try {
            message.loading({ content: "Initializing secure streams...", key: "streaming_status" });

            // Request both streams. Using Promise.all can sometimes be tricky with double prompts,
            // but requesting them one after another is standard.
            // We'll try to get the webcam first as it's often more sensitive to gesture timing.
            
            // CRITICAL: Check if we are in a Secure Context (HTTPS or localhost)
            if (!window.isSecureContext) {
                message.error({ content: "Security Error: Camera & Screen sharing require an HTTPS connection or 'localhost'.", key: "streaming_status", duration: 10 });
                return;
            }

            let screen = null;
            let webcam = null;

            // 1. Detect available cameras first
            const devices = await navigator.mediaDevices.enumerateDevices();
            const hasWebcam = devices.some(device => device.kind === 'videoinput');

            if (hasWebcam) {
                try {
                    // Try minimal constraints first for maximum compatibility
                    webcam = await navigator.mediaDevices.getUserMedia({ 
                        video: true, 
                        audio: false 
                    });
                } catch (camErr) {
                    console.error("Webcam Request Failed:", camErr);
                    if (camErr.name === 'NotAllowedError') {
                        message.warning({ content: "Permission Denied: Please click the CAMERA icon in your browser address bar to 'Allow' access.", key: "streaming_status", duration: 7 });
                    } else if (camErr.name === 'NotFoundError') {
                        message.warning({ content: "Webcam hardware found but could not be opened.", key: "streaming_status" });
                    }
                }
            } else {
                message.info({ content: "No webcam detected. Initializing screen capture only.", key: "streaming_status" });
            }

            try {
                // Now request screen sharing
                screen = await navigator.mediaDevices.getDisplayMedia({
                    video: { displaySurface: "monitor", frameRate: { ideal: 15, max: 30 } },
                    audio: false,
                });
            } catch (screenErr) {
                console.error("Screen Share Error:", screenErr);
                // If screen share is denied, we must stop the webcam if it was started
                if (webcam) {
                    webcam.getTracks().forEach(t => t.stop());
                }
                message.error({ content: "Screen sharing was denied. Broadcast aborted.", key: "streaming_status" });
                return;
            }

            message.success({ content: "Secure Link Established. Streaming Live.", key: "streaming_status" });

            streamsRef.current = { screen, webcam };

            // Set up video elements
            if (screenVideoRef.current) {
                screenVideoRef.current.srcObject = screen;
                screenVideoRef.current.play();
            }

            if (webcam && webcamVideoRef.current) {
                webcamVideoRef.current.srcObject = webcam;
                webcamVideoRef.current.play();
            }

            setIsStreaming(true);
            message.success("Screen sharing started! Admins can now view your screen.");
            
            // Reset stats
            frameCountRef.current = 0;
            lastUpdateRef.current = Date.now();

            // Start sending frames
            intervalRef.current = setInterval(() => {
                const screenData = captureFrame(screenVideoRef.current);
                const webcamData = webcam ? captureFrame(webcamVideoRef.current) : null;
                
                if (screenData) {
                    // Update local preview
                    setLocalScreenPreview(screenData);
                    if (webcamData) setLocalWebcamPreview(webcamData);
                    
                    // Send to server
                    console.log('📡 Sending stream data to server for user:', user?.name);
                    socket.emit("streamData", {
                        userId: user?.id || user?._id,
                        user: {
                            name: user?.name,
                            email: user?.email,
                            role: user?.role
                        },
                        screen: screenData,
                        webcam: webcamData,
                        timestamp: new Date().toISOString(),
                    });

                    // Update FPS stats
                    frameCountRef.current++;
                    const now = Date.now();
                    if (now - lastUpdateRef.current >= 1000) {
                        const fps = Math.round((frameCountRef.current * 1000) / (now - lastUpdateRef.current));
                        setStreamStats({
                            fps,
                            lastUpdate: new Date().toLocaleTimeString(),
                            frameCount: frameCountRef.current
                        });
                        frameCountRef.current = 0;
                        lastUpdateRef.current = now;
                    }
                }
            }, STREAM_INTERVAL);

            // Auto stop when browser sharing stops
            screen.getVideoTracks()[0].onended = () => {
                message.warning("Screen sharing stopped by browser");
                stopMonitoring();
            };

            if (webcam) {
                webcam.getVideoTracks()[0].onended = () => {
                    message.info("Webcam disconnected");
                    // Don't stop screen sharing, just update state
                    streamsRef.current.webcam = null;
                };
            }

        } catch (err) {
            console.error("Stream Error:", err);
            if (err.name === 'NotAllowedError') {
                message.error("Permission denied. Please allow screen sharing.");
            } else if (err.name === 'NotFoundError') {
                message.error("No screen/window available to share.");
            } else {
                message.error(`Error: ${err.message}`);
            }
        }
    };

    const stopMonitoring = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }

        // Stop all tracks
        if (streamsRef.current.screen) {
            streamsRef.current.screen.getTracks().forEach(track => track.stop());
        }
        if (streamsRef.current.webcam) {
            streamsRef.current.webcam.getTracks().forEach(track => track.stop());
        }

        streamsRef.current = { screen: null, webcam: null };
        setIsStreaming(false);
        setLocalScreenPreview(null);
        setLocalWebcamPreview(null);

        // Notify server
        socket.emit("endStream", user?.id || user?._id);
        message.info("Screen sharing stopped.");
    };

    return (
        <div className="space-y-6">
            {/* Command Strip / Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white/10 backdrop-blur-3xl p-8 rounded-[2rem] border border-white/10 shadow-3xl">
                <div className="flex items-center gap-6">
                    <div className="w-14 h-14 rounded-2xl bg-[#17493E] border border-white/10 flex items-center justify-center text-[#DAF4E9] shadow-2xl shadow-emerald-900/40">
                        <MonitorOutlined className="text-3xl" />
                    </div>
                    <div className="relative">
                        <div className="flex items-center gap-3">
                            <h2 className="text-[#DAF4E9] text-2xl font-poppins font-black capitalize tracking-tighter">Screen Monitoring</h2>
                            {isStreaming && (
                                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#17493E]/30 border border-[#DAF4E9]/20 text-emerald-400 text-[9px] font-black uppercase tracking-widest animate-pulse">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
                                    Live
                                </div>
                            )}
                        </div>
                        <p className="text-[#DAF4E9]/30 text-[10px] font-poppins font-black capitalize tracking-widest mt-1">Share your screen with administrators in real-time</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {!isStreaming ? (
                        <motion.button 
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={startMonitoring}
                            className="flex items-center gap-3 px-8 py-3.5 rounded-2xl bg-[#DAF4E9] text-[#0F1715] text-xs font-black uppercase tracking-widest shadow-xl border border-white/20 hover:bg-white transition-all"
                        >
                            <CloudUploadOutlined className="text-lg" /> Start Screen Sharing
                        </motion.button>
                    ) : (
                        <motion.button 
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={stopMonitoring}
                            className="flex items-center gap-3 px-8 py-3.5 rounded-2xl bg-red-500/10 text-red-400 text-xs font-black uppercase tracking-widest shadow-xl border border-red-500/20 hover:bg-red-500/20 transition-all"
                        >
                            <PoweroffOutlined className="text-lg" /> Stop Sharing
                        </motion.button>
                    )}
                </div>
            </div>

            {/* Viewport Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Screen Feed */}
                <div className="lg:col-span-2 relative group">
                    <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 p-2 overflow-hidden shadow-2xl transition-all duration-500">
                        <div className="flex items-center justify-between p-6 px-8">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-[#17493E]/20 flex items-center justify-center text-[#DAF4E9]/60">
                                    <MonitorOutlined />
                                </div>
                                <span className="text-[#DAF4E9] font-black uppercase tracking-widest text-[11px]">Your Screen Preview</span>
                            </div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-[#DAF4E9]/20 italic">
                                encrypted_stream_v2
                            </div>
                        </div>
                        
                        <div className="relative aspect-video rounded-[1.8rem] bg-black/40 border border-white/5 overflow-hidden flex items-center justify-center">
                            {localScreenPreview ? (
                                <img src={localScreenPreview} alt="Transmission" className="w-full h-full object-cover" />
                            ) : (
                                <div className="flex flex-col items-center gap-6 opacity-20">
                                    <MonitorOutlined className="text-7xl text-[#DAF4E9]" />
                                    <div className="text-center">
                                        <div className="text-[#DAF4E9] font-black uppercase tracking-[0.3em] text-[10px] mb-2">Screen preview will appear here</div>
                                        <div className="text-[#DAF4E9] text-[9px] font-medium opacity-50 uppercase tracking-widest">Click "Start Screen Sharing" to begin</div>
                                    </div>
                                </div>
                            )}
                            {/* Scanning Effect */}
                            {isStreaming && (
                                <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
                                    <div className="w-full h-1 bg-emerald-400/30 animate-scan shadow-[0_0_20px_#10b981]" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Hardware Sub-Feeds */}
                <div className="space-y-6">
                    {/* Webcam Feed */}
                    <div className="bg-white/10 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 p-2 overflow-hidden shadow-2xl aspect-square lg:aspect-auto">
                        <div className="flex items-center gap-3 p-6 px-8">
                            <div className="w-8 h-8 rounded-xl bg-[#17493E]/20 flex items-center justify-center text-[#DAF4E9]/60">
                                <VideoCameraOutlined />
                            </div>
                            <span className="text-[#DAF4E9] font-black uppercase tracking-widest text-[11px]">Webcam Preview</span>
                        </div>
                        
                        <div className="relative aspect-video rounded-[1.8rem] bg-black/40 border border-white/5 overflow-hidden flex items-center justify-center mx-2 mb-2">
                            {localWebcamPreview ? (
                                <img src={localWebcamPreview} alt="Hardware Feed" className="w-full h-full object-cover grayscale brightness-110 contrast-125" />
                            ) : (
                                <div className="flex flex-col items-center gap-3 opacity-10">
                                    <VideoCameraOutlined className="text-4xl text-[#DAF4E9]" />
                                    <span className="text-[#DAF4E9] font-black uppercase tracking-[0.2em] text-[8px]">Feed Inactive</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Operational Notice */}
                    <div className="bg-[#17493E]/20 backdrop-blur-3xl rounded-[2.5rem] border border-emerald-500/20 p-8">
                        <div className="flex items-start gap-4 mb-4">
                            <InfoCircleOutlined className="text-[#DAF4E9] text-xl mt-1" />
                            <div>
                                <h4 className="text-[#DAF4E9] font-black uppercase tracking-widest text-[11px] mb-2">Governance Protocol</h4>
                                <p className="text-[#DAF4E9]/40 text-[10px] font-medium leading-relaxed uppercase tracking-wider">
                                    Broadcast transmissions are restricted to operational objectives. Terminal activity is archived for compliance verification.
                                </p>
                            </div>
                        </div>
                        {isStreaming && (
                            <div className="flex items-center gap-3 mt-6 pt-6 border-t border-emerald-500/10">
                                <div className="p-2 rounded-lg bg-[#17493E]/30 text-emerald-400">
                                    <EyeOutlined />
                                </div>
                                <div>
                                    <span className="block text-emerald-400 text-[9px] font-black uppercase tracking-widest">Active Surveillance</span>
                                    <span className="block text-[#DAF4E9]/20 text-[8px] font-bold uppercase mt-0.5">Control Tower Link Active</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Hidden capture utilities */}
            <div className="hidden">
                <video ref={screenVideoRef} autoPlay muted playsInline />
                <video ref={webcamVideoRef} autoPlay muted playsInline />
            </div>

            <style>{`
                @keyframes scan {
                    from { top: 0% }
                    to { top: 100% }
                }
                .animate-scan {
                    position: absolute;
                    animation: scan 3s linear infinite;
                }
            `}</style>
        </div>
    );
}
