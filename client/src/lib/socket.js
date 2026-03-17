import { io } from "socket.io-client";
import { SERVER_URL } from "./api.js";

let socket;

export function getSocket() {
  if (socket) return socket;
  socket = io(SERVER_URL, {
    transports: ["websocket", "polling"]
  });
  return socket;
}

