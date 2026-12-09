import { io } from "socket.io-client";
import { API_URL } from "@/data/api";

const socketUrl = API_URL.replace(/\/api\/?$/, "");

export const socket = io(socketUrl, {
  autoConnect: false,
  withCredentials: true,
});

export function connectSocket() {
  if (!socket.connected) socket.connect();
  return socket;
}

export function disconnectSocket() {
  if (socket.connected) socket.disconnect();
}
