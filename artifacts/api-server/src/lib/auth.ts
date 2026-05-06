import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { db, users, type User } from "@workspace/db";
import { eq } from "drizzle-orm";

const rawSecret = process.env.SESSION_SECRET;
if (!rawSecret) {
  throw new Error(
    "SESSION_SECRET environment variable is required but was not provided.",
  );
}
const JWT_SECRET: string = rawSecret;
const TOKEN_TTL = "30d";

export interface AuthedUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "provider" | "patient" | "marketplace_provider" | "care_navigator";
  practiceId: string | null;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthedUser;
  }
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const verifyPassword = (pw: string, hash: string) =>
  bcrypt.compare(pw, hash);

export const signToken = (user: User) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      practiceId: user.practiceId,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL },
  );

export const verifyToken = (token: string): AuthedUser | null => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      sub: string;
      email: string;
      role: AuthedUser["role"];
      practiceId: string | null;
      name: string;
    };
    return {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      practiceId: decoded.practiceId,
      name: decoded.name,
    };
  } catch {
    return null;
  }
};

export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Unauthenticated" });
  const user = verifyToken(token);
  if (!user) return res.status(401).json({ error: "Invalid token" });
  req.user = user;
  next();
};

export const requireRole =
  (...roles: AuthedUser["role"][]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
    if (!roles.includes(req.user.role))
      return res.status(403).json({ error: "Forbidden" });
    next();
  };

export const getUserById = async (id: string) => {
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return u;
};
