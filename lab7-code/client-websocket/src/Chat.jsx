import { useEffect, useRef, useState } from "react";

const time = (iso) =>
  new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

export default function Chat({ socket, purchaseId, me }) {
  const [purchase, setPurchase] = useState(null);
  const [items, setItems] = useState([]); // сообщения, системные и личные строки
  const [users, setUsers] = useState([]);
  const [typing, setTyping] = useState({}); // { email: true }
  const [text, setText] = useState("");
  const [target, setTarget] = useState(null); // получатель личного сообщения
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);

  const push = (item) => setItems((prev) => [...prev, item]);

  useEffect(() => {
    setItems([]);
    setUsers([]);
    setTyping({});
    setTarget(null);
    setError("");

    // Вход в комнату складчины; история приходит в callback (acknowledgement)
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
    const onUsers = (list) => setUsers(list);
    const onTyping = ({ email, isTyping }) =>
      setTyping((t) => ({ ...t, [email]: isTyping }));
    const onPrivate = (m) =>
      push({ ...m, id: crypto.randomUUID(), kind: "private" });
    const onUpdated = (p) => setPurchase(p);

    socket.on("chat:message", onMessage);
    socket.on("room:system", onSystem);
    socket.on("room:users", onUsers);
    socket.on("chat:typing", onTyping);
    socket.on("private:message", onPrivate);
    socket.on("purchase:updated", onUpdated);

    return () => {
      socket.emit("room:leave", purchaseId);
      socket.off("chat:message", onMessage);
      socket.off("room:system", onSystem);
      socket.off("room:users", onUsers);
      socket.off("chat:typing", onTyping);
      socket.off("private:message", onPrivate);
      socket.off("purchase:updated", onUpdated);
    };
  }, [socket, purchaseId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [items]);

  function handleChange(e) {
    setText(e.target.value);
    socket.emit("chat:typing", { purchaseId, isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(
      () => socket.emit("chat:typing", { purchaseId, isTyping: false }),
      1500,
    );
  }

  function handleSubmit(e) {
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
  }

  const typingNow = Object.keys(typing).filter((e) => typing[e] && e !== me.email);
  const percent = purchase
    ? Math.min(100, Math.round((purchase.currentAmount / purchase.targetAmount) * 100))
    : 0;

  return (
    <div className="chat">
      <div className="chat-main">
        {purchase && (
          <div className="purchase-info">
            <b>{purchase.title}</b>
            <span>
              Собрано {purchase.currentAmount} из {purchase.targetAmount} ·
              участников: {purchase.participants.length}
            </span>
            <div className="progress">
              <div style={{ width: `${percent}%` }} />
            </div>
          </div>
        )}

        <div className="messages">
          {items.map((m) =>
            m.kind === "system" ? (
              <div key={m.id} className="line system">{m.text}</div>
            ) : m.kind === "private" ? (
              <div key={m.id} className="line private">
                🔒 {m.from === me.email ? "Вы → получателю" : `${m.from} → вам`}: {m.text}
              </div>
            ) : (
              <div key={m.id} className={`line msg ${m.author === me.email ? "mine" : ""}`}>
                <span className="author">{m.author}</span>
                <span className="at">{time(m.createdAt)}</span>
                <div>{m.text}</div>
              </div>
            ),
          )}
          <div ref={bottomRef} />
        </div>

        <div className="typing">
          {typingNow.length > 0 && `${typingNow.join(", ")} печатает…`}
        </div>
        {error && <div className="error">{error}</div>}

        <form className="composer" onSubmit={handleSubmit}>
          <input
            value={text}
            onChange={handleChange}
            placeholder={
              target ? `Личное сообщение для ${target.email}` : "Сообщение в чат складчины"
            }
          />
          <button type="submit">Отправить</button>
        </form>
      </div>

      <aside className="chat-users">
        <h4>В комнате ({users.length})</h4>
        {users.map((u) => (
          <div
            key={u.socketId}
            className={`user ${target?.socketId === u.socketId ? "active" : ""}`}
            onClick={() => u.socketId !== socket.id && setTarget(target?.socketId === u.socketId ? null : u)}
          >
            {u.email}
            {u.socketId === socket.id && " (вы)"}
          </div>
        ))}
        <small>Нажмите на пользователя, чтобы написать ему лично</small>
      </aside>
    </div>
  );
}
