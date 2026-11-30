const formatDate = (iso) => iso.split("-").reverse().join(".");

export default function PurchaseItem({
  item,
  onToggle,
  onEdit,
  onDelete,
  onChat,
}) {
  const done = item.status === "completed";

  return (
    <li className={`item ${item.status}${item.pending ? " pending" : ""}`}>
      <div className="item-main">
        <strong className="item-title">{item.title}</strong>
        <span className="meta">
          {item.organizer} ·{" "}
          <span className={`status ${item.status}`}>
            {done ? "завершена" : "идёт сбор"}
          </span>
          {" · до "}
          {formatDate(item.deadline)}
          {item.pending && <span className="saving"> · сохраняется…</span>}
        </span>
      </div>

      <div className="amount">
        {item.targetAmount.toLocaleString("ru-RU")} ₽<small>цель</small>
      </div>

      {}
      <div className="actions">
        <button className="link" disabled={item.pending} onClick={onChat}>
          Чат
        </button>
        <button className="link" disabled={item.pending} onClick={onToggle}>
          {done ? "Возобновить" : "Завершить"}
        </button>
        <button className="link" disabled={item.pending} onClick={onEdit}>
          Изменить
        </button>
        <button
          className="link danger"
          disabled={item.pending}
          onClick={onDelete}
        >
          Удалить
        </button>
      </div>
    </li>
  );
}
