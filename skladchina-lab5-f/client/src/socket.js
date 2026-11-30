import { io } from "socket.io-client";
import { getToken } from "./api";

// Соединение Socket.IO. Токен JWT передаётся в handshake,
// сервер проверяет его в io.use(...) до события connection.
export function createSocket() {
  return io(import.meta.env.VITE_API_URL, { auth: { token: getToken() } });
}
