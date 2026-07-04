// utils/websocket.js
import { Server } from "socket.io";
let io;

export const initWebSocket = (server) => {
  if (io) return io;
  io = new Server(server, {
    cors: { origin: process.env.FRONTEND_URL, methods: ["GET", "POST"] },
  });

  io.on("connection", (socket) => {
    socket.on("register", ({ userId, role }) => {
      if (!userId) return;
      socket.join(String(userId));
      if (role === "admin") socket.join("admins");
    });

    // Screen frames
    socket.on("screen-data", ({ room, data }) => io.to(String(room)).emit("screen-data", { room, data }));

    // Chat rooms
    socket.on("chat:join", ({ roomId }) => roomId && socket.join(String(roomId)));

    // WebRTC signaling
    socket.on("meet:signal", ({ roomCode, payload }) => io.to(String(roomCode)).emit("meet:signal", payload));
    socket.on("meet:join", ({ roomCode }) => roomCode && socket.join(String(roomCode)));
  });

  return io;
};