import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const JWT_SECRET =
  process.env["JWT_SECRET"] ?? process.env["SESSION_SECRET"] ?? "dev-insecure-secret";
const JWT_EXPIRES_IN = "30d";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(user: { id: number; role: string }): string {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

function decode(token: string): { sub: number; role: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      sub: number | string;
      role: string;
    };
    const id = typeof payload.sub === "string" ? Number(payload.sub) : payload.sub;
    if (!Number.isFinite(id)) return null;
    return { sub: id, role: payload.role };
  } catch {
    return null;
  }
}

async function loadUserFromHeader(req: Request): Promise<AuthUser | null> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  if (!token) return null;
  const payload = decode(token);
  if (!payload) return null;
  const rows = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
    })
    .from(usersTable)
    .where(eq(usersTable.id, payload.sub))
    .limit(1);
  const u = rows[0];
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role as "user" | "admin" };
}

export async function attachUser(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const user = await loadUserFromHeader(req);
  if (user) req.user = user;
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }
  if (req.user.role !== "admin") {
    res.status(403).json({ message: "Admin only" });
    return;
  }
  next();
}
