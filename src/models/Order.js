import mongoose from "mongoose";

export const ORDER_STATUSES = ["new", "processing", "delivered", "cancelled"];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, trim: true },
    page: { type: String, required: true, trim: true, lowercase: true, index: true },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ORDER_STATUSES, default: "new", index: true },
    note: { type: String, default: "", trim: true },
    // Optional product info from landing pages (e.g. { name, price, quantity, ... })
    product: { type: mongoose.Schema.Types.Mixed, default: null },
    // Any page-specific extra fields sent by a landing page form
    extra: { type: mongoose.Schema.Types.Mixed, default: {} },
    date: {
      type: String,
      required: true,
      match: [DATE_RE, "date must be in YYYY-MM-DD format"],
      default: () => {
        const d = new Date();
        const p = (x) => String(x).padStart(2, "0");
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      },
    },
  },
  { timestamps: true }
);

orderSchema.index({ date: -1, orderId: -1 });

export default mongoose.model("Order", orderSchema);
