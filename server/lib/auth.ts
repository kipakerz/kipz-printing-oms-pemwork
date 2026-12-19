import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "./prisma";

export const SESSION_COOKIE_NAME = "kipz_session";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

const FALLBACK_USERS: Array<AuthUser & { plainPassword: string }> = [
  {
    id: "usr_admin_default",
    name: "Administrator Kipz",
    email: "admin@kipzprinting.com",
    role: "ADMIN",
    plainPassword: "admin123",
  },
  {
    id: "usr_produksi_default",
    name: "Kepala Produksi Kipz",
    email: "produksi@kipzprinting.com",
    role: "PRODUKSI",
    plainPassword: "produksi123",
  },
];

function getJwtSecret(): string {
  return (
    process.env.JWT_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "kipzprinting-dev-secret-change-in-production-32chars"
  );
}

export function signSessionToken(user: AuthUser): string {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: "30d" },
  );
}

export function verifySessionToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthUser;
    if (!decoded || !decoded.id || !decoded.role) return null;
    return {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    path: "/",
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function authenticateUser(
  emailRaw: string,
  password: string,
): Promise<{ user?: AuthUser; error?: string }> {
  const email = emailRaw.toLowerCase().trim();

  if (isDatabaseConfigured()) {
    try {
      const dbUser = await prisma.user.findUnique({ where: { email } });
      if (dbUser) {
        const isMatch =
          (await bcrypt.compare(password, dbUser.password).catch(() => false)) ||
          dbUser.password === password;
        if (!isMatch) {
          return { error: "Password yang Anda masukkan salah." };
        }
        return {
          user: {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: dbUser.role,
          },
        };
      }
    } catch (err: unknown) {
      console.warn("[Auth] Database check failed, using fallback accounts:", (err as Error).message);
    }
  }

  const fallback = FALLBACK_USERS.find((u) => u.email === email);
  if (!fallback) {
    return { error: "Akun dengan email tersebut tidak ditemukan." };
  }
  if (password !== fallback.plainPassword) {
    return { error: "Password yang Anda masukkan salah." };
  }

  return {
    user: {
      id: fallback.id,
      name: fallback.name,
      email: fallback.email,
      role: fallback.role,
    },
  };
}

export function getRequestUser(req: Request): AuthUser | null {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token || typeof token !== "string") return null;
  return verifySessionToken(token);
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = getRequestUser(req);
  if (!user) {
    res.status(401).json({ error: "Sesi belum login atau sudah berakhir. Silakan login kembali." });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const user = req.user || getRequestUser(req);
    if (!user) {
      res.status(401).json({ error: "Sesi belum login." });
      return;
    }
    req.user = user;
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: "Anda tidak memiliki izin untuk mengakses fitur ini." });
      return;
    }
    next();
  };
}
