function notifyPurchaseChange(req, purchase, text) {
  const io = req.app.get("io");
  if (!io) return;

  const data = purchase.toJSON();

  io.to(`purchase:${data.id}`).emit("purchase:updated", data);

  const reached = data.currentAmount >= data.targetAmount;
  io.emit("notification", {
    purchaseId: data.id,
    text: reached ? `${text}. Цель сбора достигнута!` : text,
    currentAmount: data.currentAmount,
    targetAmount: data.targetAmount,
    at: new Date().toISOString(),
  });
}

module.exports = { notifyPurchaseChange };
