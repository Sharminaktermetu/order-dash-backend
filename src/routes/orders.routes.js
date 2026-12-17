import { Router } from "express";
import {
  listOrders,
  getStats,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder,
} from "../controllers/orders.controller.js";

const router = Router();

router.get("/", listOrders);
router.post("/", createOrder);
router.get("/stats", getStats); // keep before "/:id"
router.get("/:id", getOrder);
router.patch("/:id", updateOrder);
router.delete("/:id", deleteOrder);

export default router;
