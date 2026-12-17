import Order, { ORDER_STATUSES } from "../models/Order.js";
import LandingPage from "../models/LandingPage.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { httpError } from "../utils/httpError.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Keys that map to dedicated fields on the Order model.
// Anything else sent in the body is stored in `extra` (page-specific data).
const CORE_KEYS = new Set([
  "page",
  "slug",
  "pageId",
  "name",
  "phone",
  "address",
  "amount",
  "status",
  "note",
  "date",
  "customer",
  "product",
  "quantity",
  "id",
  "orderId",
]);

function todayISO() {
  const d = new Date();
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseAmount(v) {
  const n = Number(v);
  if (!isFinite(n) || n <= 0) throw httpError(400, "amount must be a number greater than 0");
  return n;
}

function parsePhone(v) {
  const phone = String(v ?? "").trim();
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    throw httpError(400, "phone must contain 10–15 digits");
  }
  return phone;
}

function parseDate(v) {
  const s = String(v ?? "").trim();
  if (!DATE_RE.test(s)) throw httpError(400, "date must be in YYYY-MM-DD format");
  return s;
}

/**
 * Recursively sanitize arbitrary page-specific data so it is safe to store.
 * Strings are truncated, arrays/objects are limited, mongo-unsafe keys are dropped.
 */
function sanitizeExtraValue(v, depth = 0) {
  if (v === null) return null;
  const t = typeof v;
  if (t === "string") return v.slice(0, 500);
  if (t === "number") return isFinite(v) ? v : undefined;
  if (t === "boolean") return v;
  if (depth >= 3) return undefined;
  if (Array.isArray(v)) {
    return v
      .slice(0, 20)
      .map((x) => sanitizeExtraValue(x, depth + 1))
      .filter((x) => x !== undefined);
  }
  if (t === "object") {
    const out = {};
    for (const [k, val] of Object.entries(v).slice(0, 20)) {
      if (!k || k.startsWith("$") || k.includes(".")) continue;
      const clean = sanitizeExtraValue(val, depth + 1);
      if (clean !== undefined) out[k.slice(0, 40)] = clean;
    }
    return out;
  }
  return undefined;
}

function extractExtra(b) {
  const extra = {};
  for (const [k, v] of Object.entries(b)) {
    if (CORE_KEYS.has(k)) continue;
    if (!k || k.startsWith("$") || k.includes(".")) continue;
    const val = sanitizeExtraValue(v);
    if (val !== undefined) extra[k.slice(0, 40)] = val;
  }
  if (JSON.stringify(extra).length > 5000) {
    throw httpError(400, "extra fields are too large (max 5KB)");
  }
  return extra;
}

function serializeOrder(o) {
  const out = {
    id: o.orderId,
    page: o.page,
    name: o.name,
    address: o.address,
    phone: o.phone,
    amount: o.amount,
    status: o.status,
    note: o.note || "",
    date: o.date,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
  if (o.product && typeof o.product === "object" && Object.keys(o.product).length) {
    out.product = o.product;
  }
  if (o.extra && typeof o.extra === "object" && Object.keys(o.extra).length) {
    out.extra = o.extra;
  }
  return out;
}

const PAGE_PALETTE = [
  { icon: "droplet", color: "#0284c7", tint: "#e0f2fe" },
  { icon: "filter", color: "#0d9488", tint: "#ccfbf1" },
  { icon: "pipe", color: "#7c3aed", tint: "#ede9fe" },
  { icon: "heater", color: "#d97706", tint: "#fef3c7" },
  { icon: "bag", color: "#db2777", tint: "#fce7f3" },
];

function prefixFromSlug(slug) {
  const words = slug.split(/[^a-z0-9]+/).filter(Boolean);
  let prefix = words.map((w) => w[0]).join("").toUpperCase();
  if (prefix.length < 2) prefix = slug.replace(/[^a-z0-9]/g, "").slice(0, 3).toUpperCase();
  if (prefix.length < 2) prefix = "OD";
  return prefix.slice(0, 4);
}

function titleFromSlug(slug) {
  const t = slug
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
  return t || slug;
}

/**
 * Find the landing page for an order.
 * If the page does not exist yet (e.g. a brand-new landing page sends its first
 * order before being registered), it is auto-created unless AUTO_CREATE_PAGES=false.
 */
async function resolvePageForOrder(pageSlug) {
  const existing = await LandingPage.findOne({ slug: pageSlug }).lean();
  if (existing) return existing;

  if (String(process.env.AUTO_CREATE_PAGES).toLowerCase() === "false") {
    throw httpError(
      400,
      `Unknown landing page: ${pageSlug}. Run "npm run seed" or create it first via POST /api/pages`
    );
  }

  // Unique prefix (e.g. "water-heater-2" → "WH" taken → "WH1")
  const basePrefix = prefixFromSlug(pageSlug);
  let prefix = basePrefix;
  let n = 1;
  while (await LandingPage.findOne({ prefix }).lean()) {
    prefix = (basePrefix.slice(0, 3) + n++).slice(0, 4);
  }

  let hash = 0;
  for (const ch of pageSlug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const style = PAGE_PALETTE[hash % PAGE_PALETTE.length];
  const title = titleFromSlug(pageSlug);

  try {
    const doc = await LandingPage.create({
      slug: pageSlug,
      name: `${title} Landing`,
      short: title,
      prefix,
      url: `aquaflow.com/${pageSlug}`,
      icon: style.icon,
      color: style.color,
      tint: style.tint,
    });
    console.log(`[pages] auto-registered landing page "${pageSlug}" (prefix ${prefix})`);
    return doc.toObject();
  } catch (e) {
    if (e.code === 11000) {
      const again = await LandingPage.findOne({ slug: pageSlug }).lean();
      if (again) return again;
    }
    throw e;
  }
}

async function nextOrderId(pageSlug) {
  const page = await resolvePageForOrder(pageSlug);

  const docs = await Order.find({ page: pageSlug }, { orderId: 1 }).lean();
  let max = 1000;
  for (const d of docs) {
    const n = parseInt(String(d.orderId).split("-")[1], 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `${page.prefix}-${max + 1}`;
}

/**
 * GET /api/orders?page=&status=&search=&limit=
 */
export const listOrders = asyncHandler(async (req, res) => {
  const { page, status, search, limit } = req.query;
  const filter = {};

  if (page && page !== "all") filter.page = String(page).toLowerCase();
  if (status && status !== "all") {
    if (!ORDER_STATUSES.includes(status)) {
      throw httpError(400, `Invalid status. Use one of: ${ORDER_STATUSES.join(", ")}`);
    }
    filter.status = status;
  }
  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), "i");
    filter.$or = [{ name: rx }, { phone: rx }, { address: rx }, { orderId: rx }];
  }

  let query = Order.find(filter).sort({ date: -1, orderId: -1 });
  if (limit) {
    const n = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);
    query = query.limit(n);
  }

  const orders = await query.lean();
  res.json({ count: orders.length, orders: orders.map(serializeOrder) });
});

/**
 * GET /api/orders/stats
 */
export const getStats = asyncHandler(async (req, res) => {
  const [totals] = await Order.aggregate([
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        revenue: { $sum: { $cond: [{ $ne: ["$status", "cancelled"] }, "$amount", 0] } },
        pending: { $sum: { $cond: [{ $in: ["$status", ["new", "processing"]] }, 1, 0] } },
        delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
      },
    },
  ]);

  const byPage = await Order.aggregate([
    {
      $group: {
        _id: "$page",
        totalOrders: { $sum: 1 },
        revenue: { $sum: { $cond: [{ $ne: ["$status", "cancelled"] }, "$amount", 0] } },
        newCount: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
        delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    totalOrders: totals?.totalOrders || 0,
    revenue: totals?.revenue || 0,
    pending: totals?.pending || 0,
    delivered: totals?.delivered || 0,
    byPage: byPage.map((p) => ({
      page: p._id,
      totalOrders: p.totalOrders,
      revenue: p.revenue,
      newCount: p.newCount,
      delivered: p.delivered,
    })),
  });
});

/**
 * GET /api/orders/:id  (id = orderId like "WH-3007")
 */
export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.id }).lean();
  if (!order) throw httpError(404, `Order not found: ${req.params.id}`);
  res.json({ order: serializeOrder(order) });
});

/**
 * POST /api/orders  (also POST /api/pages/:slug/orders)
 *
 * Accepts flexible payloads from different landing pages:
 *
 *  1) Flat (dashboard / simple forms):
 *     { page, name, phone, address, amount, note?, status?, date? }
 *
 *  2) Nested (customer + product + quantity):
 *     { page, customer: { name, phone, address },
 *       product: { name, price }, quantity: 2, note? }
 *     → amount is calculated as product.price * quantity
 *
 *  3) Extra page-specific fields (any other keys) are stored in `extra`:
 *     { page, name, phone, address, amount, size: "30L", color: "white" }
 *     → extra: { size: "30L", color: "white" }
 *
 * orderId is generated automatically (e.g. WH-3008).
 */
export const createOrder = asyncHandler(async (req, res) => {
  const b = req.body || {};

  // ---- landing page ----
  const pageSlug = String(b.page ?? b.slug ?? b.pageId ?? "").trim().toLowerCase();
  if (!pageSlug) throw httpError(400, "page is required (landing page id, e.g. \"water-heater\")");

  // ---- customer: flat fields or nested { customer: { name, phone, address } } ----
  const c = b.customer && typeof b.customer === "object" ? b.customer : {};

  const name = String(b.name ?? c.name ?? "").trim();
  if (!name) throw httpError(400, "name is required");

  const address = String(b.address ?? c.address ?? "").trim();
  if (!address) throw httpError(400, "address is required");

  const phone = parsePhone(b.phone ?? c.phone);

  // ---- quantity (optional) ----
  let quantity = 1;
  if (b.quantity !== undefined && b.quantity !== null && b.quantity !== "") {
    const q = Number(b.quantity);
    if (!Number.isInteger(q) || q < 1 || q > 100) {
      throw httpError(400, "quantity must be an integer between 1 and 100");
    }
    quantity = q;
  }

  // ---- product (optional, nested format; any extra product keys are kept) ----
  let product = null;
  if (b.product && typeof b.product === "object") {
    const pname = String(b.product.name ?? b.product.title ?? "").trim();
    if (!pname) throw httpError(400, "product.name is required when product is sent");

    const clean = sanitizeExtraValue(b.product) || {};
    product = { ...clean, name: pname.slice(0, 120) };

    const pprice = Number(b.product.price);
    if (isFinite(pprice) && pprice > 0) product.price = pprice;
    else delete product.price;

    product.quantity = quantity;
  }

  // ---- amount: explicit, or product.price * quantity ----
  let amount;
  if (b.amount !== undefined && b.amount !== null && b.amount !== "") {
    amount = parseAmount(b.amount);
  } else if (product && product.price) {
    amount = product.price * quantity;
  } else {
    throw httpError(400, "amount is required (or send product.price + quantity)");
  }

  // ---- status / date / note / extra ----
  const status = b.status ? String(b.status) : "new";
  if (!ORDER_STATUSES.includes(status)) {
    throw httpError(400, `status must be one of: ${ORDER_STATUSES.join(", ")}`);
  }

  const date = b.date ? parseDate(b.date) : todayISO();
  const note = String(b.note ?? "").trim().slice(0, 300);
  const extra = extractExtra(b);

  // Retry a few times in case two requests generate the same orderId concurrently
  let created = null;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    const orderId = await nextOrderId(pageSlug);
    try {
      created = await Order.create({
        orderId,
        page: pageSlug,
        name,
        address,
        phone,
        amount,
        status,
        note,
        date,
        product,
        extra,
      });
    } catch (e) {
      if (e.code === 11000) continue; // duplicate orderId → retry
      throw e;
    }
  }
  if (!created) throw httpError(500, "Could not generate a unique order id, please retry");

  res.status(201).json({
    message: `Order received successfully. Order ID: ${created.orderId}`,
    order: serializeOrder(created.toObject()),
  });
});

/**
 * PATCH /api/orders/:id
 * Body: any of { status, date, name, address, phone, amount, note }
 */
export const updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.id });
  if (!order) throw httpError(404, `Order not found: ${req.params.id}`);

  const b = req.body || {};

  if (b.status !== undefined) {
    if (!ORDER_STATUSES.includes(b.status)) {
      throw httpError(400, `status must be one of: ${ORDER_STATUSES.join(", ")}`);
    }
    order.status = b.status;
  }
  if (b.date !== undefined) order.date = parseDate(b.date);
  if (b.name !== undefined) {
    const name = String(b.name).trim();
    if (!name) throw httpError(400, "name cannot be empty");
    order.name = name;
  }
  if (b.address !== undefined) {
    const address = String(b.address).trim();
    if (!address) throw httpError(400, "address cannot be empty");
    order.address = address;
  }
  if (b.phone !== undefined) order.phone = parsePhone(b.phone);
  if (b.amount !== undefined) order.amount = parseAmount(b.amount);
  if (b.note !== undefined) order.note = String(b.note).trim().slice(0, 300);

  await order.save();
  res.json({ message: "Order updated", order: serializeOrder(order.toObject()) });
});

/**
 * DELETE /api/orders/:id
 */
export const deleteOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOneAndDelete({ orderId: req.params.id });
  if (!order) throw httpError(404, `Order not found: ${req.params.id}`);
  res.json({ message: "Order deleted", ok: true, id: req.params.id });
});
