const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    purchase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Purchase",
      required: true,
    },
    author: { type: String, required: true, trim: true },
    text: {
      type: String,
      required: [true, "Введите текст сообщения"],
      trim: true,
      maxlength: [1000, "Сообщение не длиннее 1000 символов"],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

messageSchema.index({ purchase: 1, createdAt: -1 });

messageSchema.set("toJSON", {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    ret.purchase = ret.purchase.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Message", messageSchema);
