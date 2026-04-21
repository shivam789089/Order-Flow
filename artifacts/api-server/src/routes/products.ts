import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { and, asc, desc, eq, ilike, gte, lte, sql, count } from "drizzle-orm";
import {
  ListProductsQueryParams,
  GetProductParams,
  CreateProductBody,
  UpdateProductBody,
  UpdateProductParams,
  DeleteProductParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";
import { serializeProduct } from "../lib/serialize";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const params = ListProductsQueryParams.parse(req.query);
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 12;
    const conds = [] as ReturnType<typeof eq>[];
    if (params.q) conds.push(ilike(productsTable.name, `%${params.q}%`));
    if (params.category) conds.push(eq(productsTable.category, params.category));
    if (params.minPrice !== undefined)
      conds.push(gte(productsTable.price, String(params.minPrice)));
    if (params.maxPrice !== undefined)
      conds.push(lte(productsTable.price, String(params.maxPrice)));
    const where = conds.length > 0 ? and(...conds) : undefined;
    const orderBy =
      params.sort === "price_asc"
        ? asc(productsTable.price)
        : params.sort === "price_desc"
          ? desc(productsTable.price)
          : params.sort === "name"
            ? asc(productsTable.name)
            : desc(productsTable.createdAt);

    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(productsTable)
        .where(where)
        .orderBy(orderBy)
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db
        .select({ total: count() })
        .from(productsTable)
        .where(where),
    ]);

    res.json({
      items: items.map(serializeProduct),
      total: Number(total),
      page,
      pageSize,
    });
  }),
);

router.get(
  "/categories",
  asyncHandler(async (_req, res) => {
    const rows = await db
      .select({
        category: productsTable.category,
        count: count(),
      })
      .from(productsTable)
      .groupBy(productsTable.category)
      .orderBy(asc(productsTable.category));
    res.json(rows.map((r) => ({ category: r.category, count: Number(r.count) })));
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = GetProductParams.parse(req.params);
    const [p] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, id))
      .limit(1);
    if (!p) {
      res.status(404).json({ message: "Not found" });
      return;
    }
    res.json(serializeProduct(p));
  }),
);

router.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = CreateProductBody.parse(req.body);
    const [created] = await db
      .insert(productsTable)
      .values({
        name: body.name,
        description: body.description,
        price: String(body.price),
        category: body.category,
        imageUrl: body.imageUrl,
        stock: body.stock,
      })
      .returning();
    res.json(serializeProduct(created));
  }),
);

router.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { id } = UpdateProductParams.parse(req.params);
    const body = UpdateProductBody.parse(req.body);
    const [updated] = await db
      .update(productsTable)
      .set({
        name: body.name,
        description: body.description,
        price: String(body.price),
        category: body.category,
        imageUrl: body.imageUrl,
        stock: body.stock,
      })
      .where(eq(productsTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ message: "Not found" });
      return;
    }
    res.json(serializeProduct(updated));
  }),
);

router.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { id } = DeleteProductParams.parse(req.params);
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.json({ success: true });
  }),
);

// suppress unused import warning
void sql;

export default router;
