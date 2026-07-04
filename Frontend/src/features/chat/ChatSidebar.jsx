import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MdSearch, MdPeople, MdPublic, MdPerson
} from "react-icons/md";
import { api, authHeader } from "../../shared/utils/api";
import moment from "moment";

export default function ModernChatSidebar({
  userId,
  token,
  selectedRoom,
  setSelectedRoom,
  onlineUsers = [],
  unreadCounts = {},
  onClearUnread
}) {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    loadUsers();
  }, [token]);

  useEffect(() => {
    if (searchQuery) {
      const filtered = users.filter(user => 
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.email && user.email.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredUsers(filtered);
    } else {
      setFilteredUsers(users);
    }
  }, [searchQuery, users]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/chat/users", authHeader(token));
      setUsers(res.data);
      setFilteredUsers(res.data);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (user) => {
    if (user._id === "global") return <MdPublic className="text-[#16A34A]" />;
    if (user.isGroup) return <MdPeople className="text-[#16A34A]" />;
    return <MdPerson className={user.online ? "text-[#16A34A]" : "text-gray-400"} />;
  };

  const isUserOnline = (user) => {
    return user._id !== "global" && user._id !== userId && onlineUsers.includes(user._id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-[#2A394B]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-4 border-[#16A34A] border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="h-full bg-[#2A394B] flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">Messages</h2>
        </div>

        {/* Search Bar */}
        <motion.div
          animate={{
            borderColor: searchFocused ? "#16A34A" : "transparent"
          }}
          className="relative border-2 rounded-full bg-[#1a2332] transition-all"
        >
          <MdSearch 
            className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${
              searchFocused ? "text-[#16A34A]" : "text-gray-400"
            }`} 
            size={20} 
          />
          <input
            ref={searchRef}
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="w-full py-3 pl-12 pr-4 bg-transparent text-white placeholder-gray-400 outline-none rounded-full"
          />
        </motion.div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <AnimatePresence>
          {filteredUsers.map((user, index) => {
            const isOnline = isUserOnline(user);
            const isActive = selectedRoom?._id === user._id;
            const unreadCount = unreadCounts[user._id] || 0;

            return (
              <motion.div
                key={user._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ x: 4 }}
                onClick={() => {
                  if (user._id !== userId) {
                    setSelectedRoom({
                      _id: user._id,
                      name: user.name,
                      isDM: !user.isGroup,
                      isGroup: user.isGroup,
                      avatar: user.avatar,
                      online: user.online,
                      lastSeen: user.lastSeen
                    });
                    onClearUnread && onClearUnread(user._id);
                  }
                }}
                className={`relative px-4 py-3 cursor-pointer transition-all ${
                  isActive 
                    ? "bg-[#16A34A]/20 border-l-4 border-[#16A34A]" 
                    : "hover:bg-[#1a2332] border-l-4 border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Avatar with Online Indicator */}
                  <div className="relative flex-shrink-0">
                    <motion.div
                      animate={isOnline ? { scale: [1, 1.05, 1] } : {}}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-12 h-12 rounded-full bg-gradient-to-br from-[#16A34A] to-[#15803d] flex items-center justify-center text-white font-semibold text-lg overflow-hidden"
                    >
                      {user._id === "global" ? (
                        <span className="text-2xl">🌍</span>
                      ) : user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        user.name.charAt(0).toUpperCase()
                      )}
                    </motion.div>
                    
                    {/* Online Pulse Indicator */}
                    {isOnline && (
                      <motion.div
                        animate={{ scale: [1, 1.2, 1], opacity: [1, 0.5, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute bottom-0 right-0 w-4 h-4 bg-[#16A34A] rounded-full border-2 border-[#2A394B]"
                      />
                    )}
                  </div>

                  {/* User Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-white font-medium truncate">
                        {user._id === userId ? `${user.name} (You)` : user.name}
                      </h3>
                      {user.lastSeen && !isOnline && user._id !== "global" && user._id !== userId && (
                        <span className="text-xs text-gray-400">
                          {moment(user.lastSeen).format('HH:mm')}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-400 truncate">
                        {user._id === "global" 
                          ? "Global chat room" 
                          : isOnline 
                            ? "Online" 
                            : "Offline"}
                      </p>
                      
                      {/* Unread Badge */}
                      {unreadCount > 0 && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="min-w-[20px] h-5 px-1.5 bg-[#16A34A] rounded-full flex items-center justify-center"
                        >
                          <span className="text-xs font-bold text-white">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Active Indicator */}
                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute left-0 top-0 bottom-0 w-1 bg-[#16A34A]"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #16A34A;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #15803d;
        }
      `}</style>
    </div>
  );
}
