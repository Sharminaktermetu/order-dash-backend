import { Router } from "express";
import { listPages, getPage, createPage } from "../controllers/pages.controller.js";
import { createOrder } from "../controllers/orders.controller.js";

const router = Router();

router.get("/", listPages);
router.post("/", createPage);

// POST /api/pages/:slug/orders
// Landing page can post an order without sending `page` in the body —
// the slug from the URL is used as the landing page id.
router.post("/:slug/orders", (req, res, next) => {
  req.body = { ...(req.body || {}), page: req.params.slug };
  return createOrder(req, res, next);
});

router.get("/:slug", getPage);

export default router;
