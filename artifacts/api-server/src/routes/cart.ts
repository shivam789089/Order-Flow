import { Router, type IRouter } from "express";
import { db, cartItemsTable, productsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { SetCartBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeProduct } from "../lib/serialize";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

async function loadCart(userId: number) {
  const items = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, userId));
  if (items.length === 0) return { items: [], subtotal: 0 };
  const ids = items.map((i) => i.productId);
  const products = await db
    .select()
    .from(productsTable)
    .where(inArray(productsTable.id, ids));
  const pmap = new Map(products.map((p) => [p.id, p]));
  const enriched = items
    .map((i) => {
      const p = pmap.get(i.productId);
      if (!p) return null;
      return {
        productId: i.productId,
        quantity: i.quantity,
        product: serializeProduct(p),
      };
    })
    .filter((v): v is NonNullable<typeof v> => v != null);
  const subtotal = enriched.reduce((s, i) => s + i.product.price * i.quantity, 0);
  return { items: enriched, subtotal };
}

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await loadCart(req.user!.id));
  }),
);

router.put(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = SetCartBody.parse(req.body);
    const userId = req.user!.id;
    await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));
    const clean = body.items.filter((i) => i.quantity > 0);
    if (clean.length > 0) {
      await db.insert(cartItemsTable).values(
        clean.map((i) => ({
          userId,
          productId: i.productId,
          quantity: i.quantity,
        })),
      );
    }
    res.json(await loadCart(userId));
  }),
);

export default router;
