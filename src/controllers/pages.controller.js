import LandingPage from "../models/LandingPage.js";
import Order from "../models/Order.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { httpError } from "../utils/httpError.js";

function serializePage(p, stats) {
  return {
    id: p.slug,
    slug: p.slug,
    name: p.name,
    short: p.short,
    prefix: p.prefix,
    url: p.url,
    icon: p.icon,
    color: p.color,
    tint: p.tint,
    stats: stats || { totalOrders: 0, revenue: 0, newCount: 0, delivered: 0 },
  };
}

async function statsByPage() {
  const rows = await Order.aggregate([
    {
      $group: {
        _id: "$page",
        totalOrders: { $sum: 1 },
        revenue: { $sum: { $cond: [{ $ne: ["$status", "cancelled"] }, "$amount", 0] } },
        newCount: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
        delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
      },
    },
  ]);
  return new Map(rows.map((r) => [r._id, r]));
}

/**
 * GET /api/pages
 * Returns all connected landing pages with order stats.
 */
export const listPages = asyncHandler(async (req, res) => {
  const pages = await LandingPage.find().sort({ createdAt: 1, slug: 1 }).lean();
  const stats = await statsByPage();
  res.json({ pages: pages.map((p) => serializePage(p, stats.get(p.slug))) });
});

/**
 * GET /api/pages/:slug
 */
export const getPage = asyncHandler(async (req, res) => {
  const page = await LandingPage.findOne({ slug: req.params.slug.toLowerCase() }).lean();
  if (!page) throw httpError(404, `Landing page not found: ${req.params.slug}`);
  const stats = await statsByPage();
  res.json({ page: serializePage(page, stats.get(page.slug)) });
});

/**
 * POST /api/pages
 * Body: { slug, name, short, prefix, url?, icon?, color?, tint? }
 * Lets you connect a new landing page to the dashboard.
 */
export const createPage = asyncHandler(async (req, res) => {
  const b = req.body || {};

  const slug = String(b.slug ?? "").trim().toLowerCase();
  if (!slug) throw httpError(400, "slug is required (e.g. \"ro-purifier\")");
  if (!/^[a-z0-9-]+$/.test(slug)) throw httpError(400, "slug may only contain lowercase letters, numbers and hyphens");

  const name = String(b.name ?? "").trim();
  if (!name) throw httpError(400, "name is required");

  const short = String(b.short ?? "").trim() || name;
  const prefix = String(b.prefix ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2,4}$/.test(prefix)) throw httpError(400, "prefix must be 2–4 uppercase letters (e.g. \"RO\")");

  const exists = await LandingPage.findOne({ slug }).lean();
  if (exists) throw httpError(409, `Landing page already exists: ${slug}`);

  const page = await LandingPage.create({
    slug,
    name,
    short,
    prefix,
    url: String(b.url ?? "").trim(),
    icon: String(b.icon ?? "droplet").trim() || "droplet",
    color: String(b.color ?? "#0284c7").trim() || "#0284c7",
    tint: String(b.tint ?? "#e0f2fe").trim() || "#e0f2fe",
  });

  res.status(201).json({ page: serializePage(page.toObject()) });
});
