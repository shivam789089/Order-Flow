import { Router, type IRouter } from "express";
import {
  db,
  ordersTable,
  usersTable,
  productsTable,
  notificationsTable,
  type OrderItemJson,
} from "@workspace/db";
import { and, desc, eq, ilike, or, count, sum, sql } from "drizzle-orm";
import {
  AdminListOrdersQueryParams,
  AdminListUsersQueryParams,
  UpdateOrderStatusBody,
  UpdateOrderStatusParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";
import { serializeOrder, serializeUser } from "../lib/serialize";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

router.get(
  "/orders",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const params = AdminListOrdersQueryParams.parse(req.query);
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;

    const conds = [];
    if (params.status) conds.push(eq(ordersTable.status, params.status));
    if (params.q) {
      conds.push(
        or(
          ilike(usersTable.name, `%${params.q}%`),
          ilike(usersTable.email, `%${params.q}%`),
        )!,
      );
    }
    const where = conds.length > 0 ? and(...conds) : undefined;

    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          o: ordersTable,
          name: usersTable.name,
          email: usersTable.email,
        })
        .from(ordersTable)
        .leftJoin(usersTable, eq(usersTable.id, ordersTable.userId))
        .where(where)
        .orderBy(desc(ordersTable.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db
        .select({ total: count() })
        .from(ordersTable)
        .leftJoin(usersTable, eq(usersTable.id, ordersTable.userId))
        .where(where),
    ]);

    res.json({
      items: rows.map((r) =>
        serializeOrder(
          r.o,
          r.name && r.email ? { name: r.name, email: r.email } : null,
        ),
      ),
      total: Number(total),
      page,
      pageSize,
    });
  }),
);

router.put(
  "/orders/:id/status",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { id } = UpdateOrderStatusParams.parse(req.params);
    const body = UpdateOrderStatusBody.parse(req.body);
    const [updated] = await db
      .update(ordersTable)
      .set({ status: body.status, updatedAt: new Date() })
      .where(eq(ordersTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ message: "Not found" });
      return;
    }
    await db.insert(notificationsTable).values({
      userId: updated.userId,
      orderId: updated.id,
      message: `Order #${updated.id} is now ${body.status}.`,
    });
    const [u] = await db
      .select({ name: usersTable.name, email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.id, updated.userId))
      .limit(1);
    res.json(serializeOrder(updated, u));
  }),
);

router.get(
  "/users",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const params = AdminListUsersQueryParams.parse(req.query);
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(usersTable)
        .orderBy(desc(usersTable.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(usersTable),
    ]);
    res.json({
      items: items.map(serializeUser),
      total: Number(total),
      page,
      pageSize,
    });
  }),
);

router.get(
  "/dashboard",
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const [
      [{ totalOrders }],
      [{ totalRevenue }],
      [{ totalUsers }],
      [{ totalProducts }],
      statusRows,
      revenueRows,
      recentRows,
      allOrders,
    ] = await Promise.all([
      db.select({ totalOrders: count() }).from(ordersTable),
      db
        .select({ totalRevenue: sum(ordersTable.totalAmount) })
        .from(ordersTable)
        .where(sql`${ordersTable.status} <> 'cancelled'`),
      db.select({ totalUsers: count() }).from(usersTable),
      db.select({ totalProducts: count() }).from(productsTable),
      db
        .select({
          status: ordersTable.status,
          count: count(),
        })
        .from(ordersTable)
        .groupBy(ordersTable.status),
      db
        .select({
          date: sql<string>`to_char(${ordersTable.createdAt}, 'YYYY-MM-DD')`,
          revenue: sum(ordersTable.totalAmount),
          orders: count(),
        })
        .from(ordersTable)
        .where(sql`${ordersTable.createdAt} > now() - interval '30 days'`)
        .groupBy(sql`to_char(${ordersTable.createdAt}, 'YYYY-MM-DD')`)
        .orderBy(sql`to_char(${ordersTable.createdAt}, 'YYYY-MM-DD')`),
      db
        .select({
          o: ordersTable,
          name: usersTable.name,
          email: usersTable.email,
        })
        .from(ordersTable)
        .leftJoin(usersTable, eq(usersTable.id, ordersTable.userId))
        .orderBy(desc(ordersTable.createdAt))
        .limit(8),
      db.select({ items: ordersTable.items }).from(ordersTable),
    ]);

    // Compute top products from items JSON
    const topMap = new Map<number, { name: string; sold: number; revenue: number }>();
    for (const row of allOrders) {
      const items = (row.items ?? []) as OrderItemJson[];
      for (const it of items) {
        const cur = topMap.get(it.productId) ?? {
          name: it.name,
          sold: 0,
          revenue: 0,
        };
        cur.sold += it.quantity;
        cur.revenue += it.price * it.quantity;
        topMap.set(it.productId, cur);
      }
    }
    const topProducts = Array.from(topMap.entries())
      .map(([productId, v]) => ({ productId, ...v }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5);

    res.json({
      totalOrders: Number(totalOrders),
      totalRevenue: Number(totalRevenue ?? 0),
      totalUsers: Number(totalUsers),
      totalProducts: Number(totalProducts),
      statusBreakdown: statusRows.map((r) => ({
        status: r.status,
        count: Number(r.count),
      })),
      revenueByDay: revenueRows.map((r) => ({
        date: r.date,
        revenue: Number(r.revenue ?? 0),
        orders: Number(r.orders),
      })),
      topProducts,
      recentOrders: recentRows.map((r) =>
        serializeOrder(
          r.o,
          r.name && r.email ? { name: r.name, email: r.email } : null,
        ),
      ),
    });
  }),
);

export default router;
