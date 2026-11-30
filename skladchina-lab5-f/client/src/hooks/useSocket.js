import { useEffect, useState } from "react";
import { createSocket } from "../socket";

export function useSocket(authorized, notify) {
  const [socket, setSocket] = useState(null);
  const [online, setOnline] = useState(0);

  useEffect(() => {
    if (!authorized) return;
    const s = createSocket();

    s.on("online", setOnline);
    s.on("system", (text) => notify(text, "info"));
    s.on("notification", (n) => notify(n.text, "info"));
    s.on("connect_error", (err) =>
      notify(`Чат недоступен: ${err.message}`, "error"),
    );
    setSocket(s);

    return () => {
      s.disconnect();
      setSocket(null);
      setOnline(0);
    };
  }, [authorized, notify]);

  return { socket, online };
}
