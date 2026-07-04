import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  IoSend, IoAttach, IoClose, IoEllipsisVertical,
  IoCheckmark, IoCheckmarkDone, IoImage, IoDocument,
  IoMic, IoStop, IoTrash
} from "react-icons/io5";
import { MdMenu, MdInfo, MdReply, MdDelete, MdMoreVert } from "react-icons/md";
import { FaSmile, FaPaperclip, FaHeart, FaThumbsUp, FaLaugh } from "react-icons/fa";
import Picker from '@emoji-mart/react';
import data from '@emoji-mart/data';
import moment from "moment";
import ModernChatSidebar from "./ChatSidebar";
import { socket, connectSocket } from "../../shared/utils/socket";
import { api, authHeader } from "../../shared/utils/api";

const getPrivateRoomId = (a, b) => [a, b].sort().join("_");

export default function ModernChatPanel({ userId, userName, userAvatar, token }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [infoPanelOpen, setInfoPanelOpen] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [uploading, setUploading] = useState(false);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showReactionPicker, setShowReactionPicker] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showClearChatDialog, setShowClearChatDialog] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [contextMenu, setContextMenu] = useState({ show: false, x: 0, y: 0, message: null });
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const textareaRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordingIntervalRef = useRef(null);

  const roomId = selectedRoom?.isDM
    ? getPrivateRoomId(userId, selectedRoom._id)
    : selectedRoom?.isGroup ? selectedRoom._id : "global";

  // Socket Connection
  useEffect(() => {
    if (!token) return;

    const connected = connectSocket(token);
    if (!connected) return;

    socket.on("connect", () => {
      setIsSocketConnected(true);
      if (roomId && selectedRoom) {
        socket.emit("joinRoom", roomId);
      }
    });

    socket.on("disconnect", () => {
      setIsSocketConnected(false);
    });

    socket.on("userOnline", (userData) => {
      setOnlineUsers(prev => [...new Set([...prev, userData.userId])]);
    });

    socket.on("userOffline", ({ userId: offlineUserId }) => {
      setOnlineUsers(prev => prev.filter(id => id !== offlineUserId));
    });

    socket.on("onlineUsers", (users) => {
      setOnlineUsers(users);
    });

    socket.on("userTyping", ({ userId: typingUserId, roomId: typingRoomId, name }) => {
      if (typingRoomId === roomId) {
        setTypingUsers(prev => ({ ...prev, [typingUserId]: true }));
        setTimeout(() => {
          setTypingUsers(prev => ({ ...prev, [typingUserId]: false }));
        }, 3000);
      }
    });

    socket.on("receiveChatMessage", (msg) => {
      if (msg.room === roomId) {
        setMessages((prev) => [...prev, msg]);
        scrollBottom();
      } else {
        const msgRoom = msg.senderId === userId ? msg.room : msg.senderId;
        setUnreadCounts(prev => ({
          ...prev,
          [msgRoom]: (prev[msgRoom] || 0) + 1
        }));
      }
    });

    socket.on("messageDeleted", ({ messageId }) => {
      setMessages(prev => prev.filter(msg => msg._id !== messageId));
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("userOnline");
      socket.off("userOffline");
      socket.off("onlineUsers");
      socket.off("userTyping");
      socket.off("receiveChatMessage");
      socket.off("messageDeleted");
      
      if (socket.connected) {
        socket.disconnect();
      }
      setIsSocketConnected(false);
    };
  }, [token]);

  // Close context menu on click outside
  useEffect(() => {
    const handleClick = () => {
      if (contextMenu.show) {
        setContextMenu({ show: false, x: 0, y: 0, message: null });
      }
    };
    
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [contextMenu.show]);

  // Join room when roomId changes
  useEffect(() => {
    if (isSocketConnected && roomId && selectedRoom) {
      socket.emit("joinRoom", roomId);
      if (unreadCounts[selectedRoom._id]) {
        setUnreadCounts(prev => ({ ...prev, [selectedRoom._id]: 0 }));
      }
    }
  }, [roomId, selectedRoom, isSocketConnected]);

  // Load Chat History
  const loadHistory = useCallback(async () => {
    if (!selectedRoom) return;

    setLoading(true);
    try {
      const roomIdToFetch = selectedRoom._id === "global" || 
                           selectedRoom.isGroup ? 
                           selectedRoom._id : 
                           getPrivateRoomId(userId, selectedRoom._id);

      const res = await api.get(
        `/api/chat/history/${roomIdToFetch}`,
        authHeader(token)
      );

      setMessages(
        res.data.map((m) => ({
          _id: m._id,
          senderId: m.sender?._id,
          senderName: m.sender?.name || "Unknown",
          senderAvatar: m.sender?.avatar,
          message: m.message,
          timestamp: m.createdAt,
          room: m.room,
          readBy: m.readBy || [],
          reactions: m.reactions || {},
          attachments: m.attachments || []
        }))
      );
    } catch (error) {
      console.error("Failed to load messages:", error);
      setMessages([]);
    } finally {
      setLoading(false);
      setTimeout(scrollBottom, 100);
    }
  }, [selectedRoom, token, userId]);

  useEffect(() => {
    if (selectedRoom) {
      loadHistory();
    }
  }, [selectedRoom, loadHistory]);

  // Typing Indicator
  const handleTyping = () => {
    if (!selectedRoom || !isSocketConnected) return;
    
    socket.emit("typing", { roomId, userId });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stopTyping", { roomId });
    }, 3000);
  };

  // Send Message
  const sendMessage = async () => {
    if (!input.trim() || !selectedRoom || !isSocketConnected) return;

    const messageData = {
      recipientId: selectedRoom._id,
      message: input,
      attachments: [],
      replyTo: replyingTo?._id
    };

    socket.emit("sendChatMessage", messageData, (response) => {
      if (response?.success) {
        const tempMessage = {
          _id: response.messageId || `temp-${Date.now()}`,
          senderId: userId,
          senderName: userName,
          senderAvatar: userAvatar,
          message: input,
          timestamp: new Date(),
          room: roomId,
          readBy: [],
          reactions: {},
          attachments: [],
          replyTo: replyingTo
        };
        
        setMessages(prev => [...prev, tempMessage]);
        scrollBottom();
      }
    });

    setInput("");
    setReplyingTo(null);
    setShowEmojiPicker(false);
  };

  // File Upload
  const handleFileUpload = async (file) => {
    if (!isSocketConnected || !file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File size must be less than 10MB");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await api.post(
        "/api/chat/upload",
        formData,
        {
          headers: {
            ...authHeader(token).headers,
            "Content-Type": "multipart/form-data"
          }
        }
      );

      const messageData = {
        recipientId: selectedRoom._id,
        message: `Sent a file: ${res.data.name}`,
        attachments: [res.data]
      };

      socket.emit("sendChatMessage", messageData);
    } catch (error) {
      console.error("File upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  // Delete Message
  const handleDeleteMessage = async (message, forEveryone) => {
    try {
      await api.delete(
        `/api/chat/messages/${message._id}`,
        {
          ...authHeader(token),
          data: { forEveryone }
        }
      );

      if (forEveryone) {
        // Remove from local state immediately
        setMessages(prev => prev.filter(msg => msg._id !== message._id));
        // Emit socket event
        socket.emit("deleteMessage", {
          messageId: message._id,
          roomId,
          forEveryone: true
        });
      } else {
        // Just hide it locally
        setMessages(prev => prev.filter(msg => msg._id !== message._id));
      }

      setShowDeleteDialog(false);
      setSelectedMessage(null);
    } catch (error) {
      console.error("Delete message error:", error);
      alert("Failed to delete message");
    }
  };

  // Reply to Message
  const handleReplyToMessage = (message) => {
    setReplyingTo(message);
    textareaRef.current?.focus();
  };

  // React to Message
  const handleReactToMessage = async (message, emoji) => {
    try {
      await api.post(
        `/api/chat/messages/${message._id}/react`,
        { emoji },
        authHeader(token)
      );

      // Update local state
      setMessages(prev => prev.map(msg => {
        if (msg._id === message._id) {
          const reactions = { ...msg.reactions };
          if (!reactions[emoji]) {
            reactions[emoji] = [];
          }
          if (!reactions[emoji].includes(userId)) {
            reactions[emoji].push(userId);
          } else {
            reactions[emoji] = reactions[emoji].filter(id => id !== userId);
            if (reactions[emoji].length === 0) {
              delete reactions[emoji];
            }
          }
          return { ...msg, reactions };
        }
        return msg;
      }));

      setShowReactionPicker(null);
    } catch (error) {
      console.error("React to message error:", error);
    }
  };

  // Clear Chat
  const handleClearChat = async () => {
    if (!selectedRoom || !roomId) {
      alert("No chat selected");
      return;
    }

    try {
      const response = await api.delete(
        `/api/chat/clear/${roomId}`,
        authHeader(token)
      );
      
      if (response.data.success) {
        setMessages([]);
        setShowClearChatDialog(false);
        
        // Emit socket event to notify other users
        if (isSocketConnected) {
          socket.emit("chatCleared", { roomId });
        }
      }
    } catch (error) {
      console.error("Clear chat error:", error);
      alert("Failed to clear chat. Please try again.");
    }
  };

  // Voice Recording
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
        
        // Upload voice note
        await handleFileUpload(file);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
        setIsRecording(false);
        setRecordingTime(0);
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current);
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);

      // Start timer
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Voice recording error:", error);
      alert("Failed to access microphone");
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setRecordingTime(0);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  // Scroll to bottom
  const scrollBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Get typing text
  const getTypingUsers = () => {
    return Object.keys(typingUsers).filter(id => typingUsers[id] && id !== userId);
  };

  const typingUsersList = getTypingUsers();

  return (
    <div className="flex h-[calc(100vh-120px)] bg-black rounded-2xl overflow-hidden shadow-2xl">
      {/* Sidebar */}
      <AnimatePresence>
        {!sidebarCollapsed && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 320, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="border-r border-gray-700"
          >
            <ModernChatSidebar
              userId={userId}
              token={token}
              selectedRoom={selectedRoom}
              setSelectedRoom={setSelectedRoom}
              onlineUsers={onlineUsers}
              unreadCounts={unreadCounts}
              onClearUnread={(roomId) => {
                setUnreadCounts(prev => ({ ...prev, [roomId]: 0 }));
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-gradient-to-br from-[#1a1a1a] to-black">
        {/* Chat Header */}
        {selectedRoom && (
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="h-20 px-6 flex items-center justify-between border-b border-gray-700 bg-[#2A394B]/50 backdrop-blur-sm"
          >
            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-2 rounded-lg hover:bg-white/10 text-white transition-colors"
              >
                <MdMenu size={24} />
              </motion.button>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#16A34A] to-[#15803d] flex items-center justify-center text-white font-semibold overflow-hidden">
                    {selectedRoom._id === "global" ? (
                      <span className="text-2xl">🌍</span>
                    ) : selectedRoom.avatar ? (
                      <img src={selectedRoom.avatar} alt={selectedRoom.name} className="w-full h-full object-cover" />
                    ) : (
                      selectedRoom.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  {selectedRoom.online && selectedRoom._id !== "global" && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#16A34A] rounded-full border-2 border-[#2A394B]" />
                  )}
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-white">{selectedRoom.name}</h2>
                  <p className="text-sm text-gray-400">
                    {typingUsersList.length > 0 
                      ? `${typingUsersList.length} typing...`
                      : selectedRoom.online && selectedRoom._id !== "global"
                        ? "Online"
                        : selectedRoom.lastSeen && selectedRoom._id !== "global"
                          ? `Last seen ${moment(selectedRoom.lastSeen).fromNow()}`
                          : ""}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowClearChatDialog(true)}
                className="p-2 rounded-lg hover:bg-white/10 text-white transition-colors"
                title="More options"
              >
                <IoEllipsisVertical size={24} />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setInfoPanelOpen(!infoPanelOpen)}
                className="p-2 rounded-lg hover:bg-white/10 text-white transition-colors"
              >
                <MdInfo size={24} />
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Clear Chat Confirmation Dialog */}
        <AnimatePresence>
          {showClearChatDialog && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
              onClick={() => setShowClearChatDialog(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-[#2A394B] rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl"
              >
                <h3 className="text-xl font-semibold text-white mb-4">Clear Chat?</h3>
                <p className="text-gray-300 mb-6">
                  Are you sure you want to clear all messages in this chat? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowClearChatDialog(false)}
                    className="flex-1 px-4 py-2 rounded-lg bg-gray-600 hover:bg-gray-700 text-white transition-colors"
                  >
                    No
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleClearChat}
                    className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
                  >
                    Yes, Clear
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Message Dialog */}
        <AnimatePresence>
          {showDeleteDialog && selectedMessage && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedMessage(null);
              }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-[#2A394B] rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl"
              >
                <h3 className="text-xl font-semibold text-white mb-4">Delete Message?</h3>
                <p className="text-gray-300 mb-6">
                  {selectedMessage.senderId === userId 
                    ? "Choose how you want to delete this message."
                    : "This message will be deleted for you only."}
                </p>
                <div className="flex flex-col gap-3">
                  {/* Always show "Delete for me" option */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleDeleteMessage(selectedMessage, false)}
                    className="w-full px-4 py-3 rounded-lg bg-gray-600 hover:bg-gray-700 text-white transition-colors text-left"
                  >
                    <div className="font-semibold">Delete for me</div>
                    <div className="text-sm text-gray-300">Remove from your chat only</div>
                  </motion.button>
                  
                  {/* Only show "Delete for everyone" if it's the user's own message */}
                  {selectedMessage.senderId === userId && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleDeleteMessage(selectedMessage, true)}
                      className="w-full px-4 py-3 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors text-left"
                    >
                      <div className="font-semibold">Delete for everyone</div>
                      <div className="text-sm text-red-200">Remove for all participants</div>
                    </motion.button>
                  )}
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setShowDeleteDialog(false);
                      setSelectedMessage(null);
                    }}
                    className="w-full px-4 py-2 rounded-lg bg-transparent border border-gray-600 hover:bg-gray-700 text-white transition-colors"
                  >
                    Cancel
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Context Menu */}
        <AnimatePresence>
          {contextMenu.show && contextMenu.message && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              style={{
                position: 'fixed',
                left: contextMenu.x,
                top: contextMenu.y,
                zIndex: 1000
              }}
              className="bg-[#2A394B] rounded-lg shadow-2xl py-2 min-w-[160px] border border-gray-700"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => {
                  handleReplyToMessage(contextMenu.message);
                  setContextMenu({ show: false, x: 0, y: 0, message: null });
                }}
                className="w-full px-4 py-2 text-left text-white hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                <MdReply size={18} />
                <span>Reply</span>
              </button>
              <button
                onClick={() => {
                  setShowReactionPicker(contextMenu.message._id);
                  setContextMenu({ show: false, x: 0, y: 0, message: null });
                }}
                className="w-full px-4 py-2 text-left text-white hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                <FaSmile size={18} />
                <span>React</span>
              </button>
              <button
                onClick={() => {
                  setSelectedMessage(contextMenu.message);
                  setShowDeleteDialog(true);
                  setContextMenu({ show: false, x: 0, y: 0, message: null });
                }}
                className="w-full px-4 py-2 text-left text-red-400 hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                <IoTrash size={18} />
                <span>Delete</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar">
          {!selectedRoom ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="text-center"
              >
                <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-[#16A34A]/20 flex items-center justify-center">
                  <MdMenu size={48} className="text-[#16A34A]" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Select a conversation</h3>
                <p className="text-gray-400">Choose a chat from the sidebar to start messaging</p>
              </motion.div>
            </div>
          ) : loading ? (
            <div className="h-full flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-12 h-12 border-4 border-[#16A34A] border-t-transparent rounded-full"
              />
            </div>
          ) : (
            <AnimatePresence>
              {messages.map((msg, index) => {
                const isSent = msg.senderId === userId;
                const showAvatar = index === 0 || messages[index - 1].senderId !== msg.senderId;

                return (
                  <motion.div
                    key={msg._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.3 }}
                    className={`flex gap-3 mb-4 ${isSent ? "flex-row-reverse" : "flex-row"}`}
                  >
                    {/* Avatar */}
                    <div className="flex-shrink-0">
                      {showAvatar ? (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#16A34A] to-[#15803d] flex items-center justify-center text-white font-semibold overflow-hidden">
                          {msg.senderAvatar ? (
                            <img src={msg.senderAvatar} alt={msg.senderName} className="w-full h-full object-cover" />
                          ) : (
                            msg.senderName.charAt(0).toUpperCase()
                          )}
                        </div>
                      ) : (
                        <div className="w-10" />
                      )}
                    </div>

                    {/* Message Bubble with Side Actions */}
                    <div className={`max-w-[60%] ${isSent ? "items-end" : "items-start"} flex flex-col`}>
                      {showAvatar && (
                        <span className={`text-xs text-gray-400 mb-1 ${isSent ? "text-right" : "text-left"}`}>
                          {isSent ? "You" : msg.senderName}
                        </span>
                      )}
                      
                      <div className={`flex items-center gap-2 ${isSent ? "flex-row-reverse" : "flex-row"} group`}>
                        {/* Message Bubble */}
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setContextMenu({
                              show: true,
                              x: e.clientX,
                              y: e.clientY,
                              message: msg
                            });
                          }}
                          className={`px-4 py-3 rounded-2xl ${
                            isSent 
                              ? "bg-[#16A34A] text-white rounded-br-sm" 
                              : "bg-[#2A394B] text-gray-200 rounded-bl-sm"
                          } shadow-lg relative cursor-pointer`}
                        >
                          {/* Reply Reference */}
                          {msg.replyTo && (
                            <div className="mb-2 pb-2 border-b border-white/20">
                              <div className="text-xs opacity-75">
                                <MdReply className="inline mr-1" />
                                Replying to {msg.replyTo.senderName}
                              </div>
                              <div className="text-xs opacity-60 truncate">
                                {msg.replyTo.message}
                              </div>
                            </div>
                          )}

                          <p className="text-sm leading-relaxed break-words">{msg.message}</p>
                          
                          {/* Attachments */}
                          {msg.attachments?.map((att, idx) => (
                            <div key={idx} className="mt-2">
                              {att.type?.startsWith('image/') ? (
                                <img 
                                  src={att.url} 
                                  alt="Attachment" 
                                  className="max-w-full rounded-lg"
                                />
                              ) : att.type?.startsWith('audio/') ? (
                                <div className="flex items-center gap-2 p-2 bg-black/20 rounded-lg">
                                  <IoMic size={20} />
                                  <audio src={att.url} controls className="max-w-full" />
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 p-2 bg-black/20 rounded-lg">
                                  <IoDocument size={20} />
                                  <span className="text-xs">{att.name}</span>
                                </div>
                              )}
                            </div>
                          ))}

                          {/* Reaction Picker */}
                          {showReactionPicker === msg._id && (
                            <div className="absolute -bottom-12 left-0 z-50 bg-[#2A394B] rounded-lg p-2 shadow-xl flex gap-2">
                              {['❤️', '👍', '😂', '😮', '😢', '🙏'].map(emoji => (
                                <button
                                  key={emoji}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleReactToMessage(msg, emoji);
                                  }}
                                  className="text-2xl hover:scale-125 transition-transform"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </motion.div>

                        {/* Quick Actions (on side) */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReplyToMessage(msg);
                            }}
                            className="p-1.5 hover:bg-[#2A394B] rounded-full transition-colors"
                            title="Reply"
                          >
                            <MdReply size={18} className="text-gray-400 hover:text-[#16A34A]" />
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowReactionPicker(msg._id);
                            }}
                            className="p-1.5 hover:bg-[#2A394B] rounded-full transition-colors"
                            title="React"
                          >
                            <FaSmile size={18} className="text-gray-400 hover:text-[#16A34A]" />
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMessage(msg);
                              setShowDeleteDialog(true);
                            }}
                            className="p-1.5 hover:bg-[#2A394B] rounded-full transition-colors"
                            title="Delete"
                          >
                            <IoTrash size={18} className="text-gray-400 hover:text-red-400" />
                          </motion.button>
                        </div>
                      </div>

                      {/* Reactions Display */}
                      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {Object.entries(msg.reactions).map(([emoji, users]) => (
                            <motion.button
                              key={emoji}
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleReactToMessage(msg, emoji)}
                              className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 ${
                                users.includes(userId)
                                  ? 'bg-[#16A34A] text-white'
                                  : 'bg-[#2A394B] text-gray-300'
                              }`}
                            >
                              <span>{emoji}</span>
                              <span>{users.length}</span>
                            </motion.button>
                          ))}
                        </div>
                      )}

                      <div className={`flex items-center gap-2 mt-1 ${isSent ? "flex-row-reverse" : "flex-row"}`}>
                        <span className="text-xs text-gray-500">
                          {moment(msg.timestamp).format('HH:mm')}
                        </span>
                        {isSent && (
                          <div className="text-gray-400">
                            {msg.readBy?.length > 0 ? (
                              <IoCheckmarkDone size={14} className="text-[#16A34A]" />
                            ) : (
                              <IoCheckmark size={14} />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
          <div ref={messagesEndRef} />

          {/* Typing Indicator */}
          {typingUsersList.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex items-center gap-2 mb-4"
            >
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.2 }}
                    className="w-2 h-2 bg-[#16A34A] rounded-full"
                  />
                ))}
              </div>
              <span className="text-sm text-gray-400">typing...</span>
            </motion.div>
          )}
        </div>

        {/* Message Input */}
        {selectedRoom && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="p-4 border-t border-gray-700 bg-[#2A394B]/30 backdrop-blur-sm"
          >
            {/* Reply Preview */}
            <AnimatePresence>
              {replyingTo && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="mb-3 p-3 bg-[#2A394B] rounded-lg border-l-4 border-[#16A34A] flex items-start justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <MdReply className="text-[#16A34A]" size={16} />
                      <span className="text-sm font-semibold text-[#16A34A]">
                        Replying to {replyingTo.senderName}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300 truncate">
                      {replyingTo.message}
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setReplyingTo(null)}
                    className="p-1 rounded-full hover:bg-white/10 text-gray-400"
                  >
                    <IoClose size={18} />
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Voice Recording UI */}
            <AnimatePresence>
              {isRecording && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="mb-3 p-4 bg-red-600/20 rounded-lg border border-red-600 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="w-3 h-3 bg-red-600 rounded-full"
                    />
                    <div>
                      <div className="text-white font-semibold">Recording...</div>
                      <div className="text-sm text-gray-300">
                        {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={cancelVoiceRecording}
                      className="px-4 py-2 rounded-lg bg-gray-600 hover:bg-gray-700 text-white transition-colors"
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={stopVoiceRecording}
                      className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803d] text-white transition-colors flex items-center gap-2"
                    >
                      <IoStop size={18} />
                      Send
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-end gap-3">
              {/* Attachment Button */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || !isSocketConnected || isRecording}
                className="p-3 rounded-full bg-[#2A394B] hover:bg-[#16A34A] text-white transition-colors disabled:opacity-50"
              >
                {uploading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                  />
                ) : (
                  <FaPaperclip size={20} />
                )}
              </motion.button>

              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                    e.target.value = '';
                  }
                }}
              />

              {/* Text Input */}
              {!isRecording && (
                <div className="flex-1 relative">
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      handleTyping();
                    }}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    placeholder={!isSocketConnected ? "Not connected..." : `Message ${selectedRoom.name}...`}
                    disabled={!isSocketConnected}
                    rows={1}
                    className="w-full px-4 py-3 pr-12 bg-[#2A394B] text-white placeholder-gray-400 rounded-2xl outline-none resize-none transition-all disabled:opacity-50"
                    style={{ maxHeight: '120px' }}
                  />

                  {/* Emoji Button */}
                  <button
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="absolute right-3 bottom-3 text-gray-400 hover:text-[#16A34A] transition-colors"
                  >
                    <FaSmile size={20} />
                  </button>

                  {/* Emoji Picker */}
                  {showEmojiPicker && (
                    <div className="absolute bottom-full right-0 mb-2 z-50">
                      <Picker
                        data={data}
                        onEmojiSelect={(emoji) => {
                          setInput(prev => prev + emoji.native);
                          setShowEmojiPicker(false);
                        }}
                        theme="dark"
                        emojiSize={20}
                        perLine={8}
                        previewPosition="none"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Send or Mic Button */}
              {!isRecording && input.trim() ? (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={sendMessage}
                  disabled={!input.trim() || !isSocketConnected}
                  className="p-3 rounded-full bg-[#16A34A] hover:bg-[#15803d] text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-[#16A34A]/50"
                >
                  <IoSend size={20} />
                </motion.button>
              ) : !isRecording ? (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={startVoiceRecording}
                  disabled={!isSocketConnected}
                  className="p-3 rounded-full bg-[#2A394B] hover:bg-[#16A34A] text-white transition-colors disabled:opacity-50"
                  title="Record voice message"
                >
                  <IoMic size={20} />
                </motion.button>
              ) : null}
            </div>
          </motion.div>
        )}
      </div>

      {/* Right Info Panel */}
      <AnimatePresence>
        {infoPanelOpen && selectedRoom && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 300, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="border-l border-gray-700 bg-[#2A394B] p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white">Chat Info</h3>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setInfoPanelOpen(false)}
                className="p-2 rounded-lg hover:bg-white/10 text-white"
              >
                <IoClose size={20} />
              </motion.button>
            </div>

            <div className="flex flex-col items-center mb-6">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#16A34A] to-[#15803d] flex items-center justify-center text-white text-3xl font-bold mb-3 overflow-hidden">
                {selectedRoom.avatar ? (
                  <img src={selectedRoom.avatar} alt={selectedRoom.name} className="w-full h-full object-cover" />
                ) : (
                  selectedRoom.name.charAt(0).toUpperCase()
                )}
              </div>
              <h4 className="text-xl font-semibold text-white mb-1">{selectedRoom.name}</h4>
              <span className="px-3 py-1 bg-[#16A34A]/20 text-[#16A34A] rounded-full text-sm">
                {selectedRoom.isGroup ? "Group" : "Direct Message"}
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <h5 className="text-sm font-semibold text-gray-400 mb-2">Status</h5>
                <p className="text-white">
                  {selectedRoom.online && selectedRoom._id !== "global" 
                    ? "Online" 
                    : selectedRoom.lastSeen 
                      ? `Last seen ${moment(selectedRoom.lastSeen).fromNow()}`
                      : "Offline"}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #16A34A;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #15803d;
        }
      `}</style>
    </div>
  );
}
