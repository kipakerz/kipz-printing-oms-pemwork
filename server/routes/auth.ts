import { Router } from "express";
import { z } from "zod";
import {
  authenticateUser,
  clearSessionCookie,
  getRequestUser,
  setSessionCookie,
  signSessionToken,
} from "../lib/auth";

const router = Router();

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Input login tidak valid" });
    return;
  }

  const result = await authenticateUser(parsed.data.email, parsed.data.password);
  if (!result.user) {
    res.status(401).json({ error: result.error || "Email atau password salah" });
    return;
  }

  const token = signSessionToken(result.user);
  setSessionCookie(res, token);

  res.json({
    success: true,
    user: result.user,
    redirectTo: result.user.role === "PRODUKSI" ? "/produksi" : "/",
  });
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ success: true });
});

router.get("/me", (req, res) => {
  const user = getRequestUser(req);
  if (!user) {
    res.status(401).json({ error: "Belum login" });
    return;
  }
  res.json({ user });
});

export default router;
