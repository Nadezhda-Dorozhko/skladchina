import { useEffect, useRef, useState } from "react";

const time = (iso) =>
  new Date(iso).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });

export default function Chat({ socket, purchaseId, me, onClose }) {
  const [purchase, setPurchase] = useState(null);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [typing, setTyping] = useState({});
  const [text, setText] = useState("");
  const [target, setTarget] = useState(null);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    if (!socket) return;
    const push = (item) => setItems((prev) => [...prev, item]);

    socket.emit("room:join", purchaseId, (res) => {
      if (!res.ok) return setError(res.error);
      setPurchase(res.purchase);
      setUsers(res.users);
      setItems(res.history.map((m) => ({ ...m, kind: "message" })));
    });

    const onMessage = (m) => {
      push({ ...m, kind: "message" });
      setTyping((t) => ({ ...t, [m.author]: false }));
    };
    const onSystem = ({ text }) =>
      push({ id: crypto.randomUUID(), kind: "system", text });
    const onTyping = ({ email, isTyping }) =>
      setTyping((t) => ({ ...t, [email]: isTyping }));
    const onPrivate = (m) =>
      push({ ...m, id: crypto.randomUUID(), kind: "private" });

    socket.on("chat:message", onMessage);
    socket.on("room:system", onSystem);
    socket.on("room:users", setUsers);
    socket.on("chat:typing", onTyping);
    socket.on("private:message", onPrivate);
    socket.on("purchase:updated", setPurchase);

    return () => {
      socket.emit("room:leave", purchaseId);
      socket.off("chat:message", onMessage);
      socket.off("room:system", onSystem);
      socket.off("room:users", setUsers);
      socket.off("chat:typing", onTyping);
      socket.off("private:message", onPrivate);
      socket.off("purchase:updated", setPurchase);
    };
  }, [socket, purchaseId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [items]);

  const handleChange = (e) => {
    setText(e.target.value);
    socket.emit("chat:typing", { purchaseId, isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(
      () => socket.emit("chat:typing", { purchaseId, isTyping: false }),
      1500,
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    const done = (res) => setError(res.ok ? "" : res.error);
    if (target) {
      socket.emit("private:message", { to: target.socketId, text: body }, done);
    } else {
      socket.emit("chat:message", { purchaseId, text: body }, done);
    }
    socket.emit("chat:typing", { purchaseId, isTyping: false });
    clearTimeout(typingTimer.current);
    setText("");
  };

  const typingNow = Object.keys(typing).filter(
    (e) => typing[e] && e !== me.email,
  );
  const percent = purchase
    ? Math.min(
        100,
        Math.round((purchase.currentAmount / purchase.targetAmount) * 100),
      )
    : 0;

  return (
    <div className="chat card">
      <div className="chat-head">
        <h2>Чат: {purchase?.title ?? "…"}</h2>
        <button className="link" onClick={onClose}>
          Свернуть
        </button>
      </div>

      {purchase && (
        <div className="chat-progress">
          <span className="meta">
            Собрано {purchase.currentAmount.toLocaleString("ru-RU")} из{" "}
            {purchase.targetAmount.toLocaleString("ru-RU")} ₽ · участников:{" "}
            {purchase.participants.length}
          </span>
          <div className="bar">
            <div style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}

      <div className="chat-users">
        В комнате:
        {users.map((u) => (
          <button
            key={u.socketId}
            type="button"
            className={`chip${target?.socketId === u.socketId ? " active" : ""}`}
            disabled={u.socketId === socket.id}
            title="Нажмите, чтобы написать лично"
            onClick={() =>
              setTarget(target?.socketId === u.socketId ? null : u)
            }
          >
            {u.email}
            {u.socketId === socket.id && " (вы)"}
          </button>
        ))}
      </div>

      <div className="chat-messages">
        {items.map((m) =>
          m.kind === "system" ? (
            <div key={m.id} className="chat-system">
              {m.text}
            </div>
          ) : m.kind === "private" ? (
            <div key={m.id} className="chat-private">
              🔒 {m.from === me.email ? "Вы → получателю" : `${m.from} → вам`}:{" "}
              {m.text}
            </div>
          ) : (
            <div
              key={m.id}
              className={`chat-msg${m.author === me.email ? " mine" : ""}`}
            >
              <span className="chat-author">{m.author}</span>
              <span className="chat-time">{time(m.createdAt)}</span>
              <div>{m.text}</div>
            </div>
          ),
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-typing">
        {typingNow.length > 0 && `${typingNow.join(", ")} печатает…`}
      </div>
      {error && <p className="form-error">{error}</p>}

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={handleChange}
          placeholder={
            target
              ? `Личное сообщение для ${target.email}`
              : "Сообщение в чат складчины"
          }
        />
        <button type="submit" className="primary">
          Отправить
        </button>
      </form>
    </div>
  );
}
