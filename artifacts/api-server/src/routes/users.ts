import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateProfileBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeUser } from "../lib/serialize";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

router.put(
  "/profile",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = UpdateProfileBody.parse(req.body);
    const updates: Partial<typeof usersTable.$inferInsert> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.address !== undefined) updates.address = body.address;
    if (body.phone !== undefined) updates.phone = body.phone;
    const [updated] = await db
      .update(usersTable)
      .set(updates)
      .where(eq(usersTable.id, req.user!.id))
      .returning();
    res.json(serializeUser(updated));
  }),
);

export default router;
