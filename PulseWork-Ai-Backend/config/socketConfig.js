import { Server } from "socket.io";
import { isAllowedOrigin } from "./corsConfig.js";
import socketAuth from "../middleware/socketAuth.js";

/** Initialize authenticated Socket.IO server sharing the Express CORS policy. */
export default function initializeSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        if (!origin || isAllowedOrigin(origin)) return cb(null, true);
        return cb(new Error("Not allowed by CORS"));
      },
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user.id}`);
    if (socket.user.role === "admin") {
      socket.join("role:admin");
    }
  });

  return io;
}
