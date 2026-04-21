import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { RegisterBody, LoginBody } from "@workspace/api-zod";
import { hashPassword, verifyPassword, signToken, requireAuth } from "../lib/auth";
import { serializeUser } from "../lib/serialize";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const body = RegisterBody.parse(req.body);
    const existing = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, body.email))
      .limit(1);
    if (existing.length > 0) {
      res.status(409).json({ message: "Email already registered" });
      return;
    }
    const passwordHash = await hashPassword(body.password);
    const [created] = await db
      .insert(usersTable)
      .values({
        name: body.name,
        email: body.email,
        passwordHash,
        role: "user",
      })
      .returning();
    const token = signToken({ id: created.id, role: created.role });
    res.json({ token, user: serializeUser(created) });
  }),
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = LoginBody.parse(req.body);
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, body.email))
      .limit(1);
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    const ok = await verifyPassword(body.password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    const token = signToken({ id: user.id, role: user.role });
    res.json({ token, user: serializeUser(user) });
  }),
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.id))
      .limit(1);
    if (!user) {
      res.status(404).json({ message: "Not found" });
      return;
    }
    res.json(serializeUser(user));
  }),
);

export default router;
