import { Router, type IRouter } from "express";
import {
  db,
  cartItemsTable,
  productsTable,
  ordersTable,
  notificationsTable,
  usersTable,
  type OrderItemJson,
} from "@workspace/db";
import { and, desc, eq, inArray, count } from "drizzle-orm";
import {
  PlaceOrderBody,
  GetOrderParams,
  CancelOrderParams,
  ListMyOrdersQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeOrder } from "../lib/serialize";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const params = ListMyOrdersQueryParams.parse(req.query);
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 10;
    const userId = req.user!.id;
    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.userId, userId))
        .orderBy(desc(ordersTable.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db
        .select({ total: count() })
        .from(ordersTable)
        .where(eq(ordersTable.userId, userId)),
    ]);
    res.json({
      items: items.map((o) => serializeOrder(o)),
      total: Number(total),
      page,
      pageSize,
    });
  }),
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = PlaceOrderBody.parse(req.body);
    const userId = req.user!.id;

    const cart = await db
      .select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.userId, userId));
    if (cart.length === 0) {
      res.status(400).json({ message: "Cart is empty" });
      return;
    }
    const products = await db
      .select()
      .from(productsTable)
      .where(
        inArray(
          productsTable.id,
          cart.map((c) => c.productId),
        ),
      );
    const pmap = new Map(products.map((p) => [p.id, p]));
    const items: OrderItemJson[] = [];
    for (const c of cart) {
      const p = pmap.get(c.productId);
      if (!p) continue;
      items.push({
        productId: p.id,
        name: p.name,
        imageUrl: p.imageUrl,
        price: Number(p.price),
        quantity: c.quantity,
      });
    }
    if (items.length === 0) {
      res.status(400).json({ message: "Cart items unavailable" });
      return;
    }
    const totalAmount = items.reduce((s, i) => s + i.price * i.quantity, 0);

    const [order] = await db
      .insert(ordersTable)
      .values({
        userId,
        items,
        totalAmount: totalAmount.toFixed(2),
        status: "pending",
        paymentMethod: body.paymentMethod,
        address: body.address,
      })
      .returning();

    await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));
    await db.insert(notificationsTable).values({
      userId,
      orderId: order.id,
      message: `Order #${order.id} placed successfully.`,
    });

    res.json(serializeOrder(order));
  }),
);

router.get(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id } = GetOrderParams.parse(req.params);
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, id))
      .limit(1);
    if (!order) {
      res.status(404).json({ message: "Not found" });
      return;
    }
    if (order.userId !== req.user!.id && req.user!.role !== "admin") {
      res.status(403).json({ message: "Forbidden" });
      return;
    }
    const [u] = await db
      .select({ name: usersTable.name, email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.id, order.userId))
      .limit(1);
    res.json(serializeOrder(order, u));
  }),
);

router.post(
  "/:id/cancel",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id } = CancelOrderParams.parse(req.params);
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(and(eq(ordersTable.id, id), eq(ordersTable.userId, req.user!.id)))
      .limit(1);
    if (!order) {
      res.status(404).json({ message: "Not found" });
      return;
    }
    if (!(order.status === "pending" || order.status === "confirmed")) {
      res.status(400).json({ message: "Cannot cancel at this stage" });
      return;
    }
    const [updated] = await db
      .update(ordersTable)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(ordersTable.id, id))
      .returning();
    await db.insert(notificationsTable).values({
      userId: req.user!.id,
      orderId: id,
      message: `Order #${id} was cancelled.`,
    });
    res.json(serializeOrder(updated));
  }),
);

export default router;
