// src/routes/userRoutes.ts
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protectRoute } from "../midleware/auth";
import {
  register,
  login,
  logout,
  updateProfile,
  checkAuth,
  getInvitationStats,
  sendVerificationCode,
  getVerificationStatus,
  verifyEmail
} from "../controllers/UserController";

const router = Router();

// Slows down password guessing and stops sign-up and email spam.
const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Previše pokušaja, pokušajte ponovo za 15 minuta.' },
});

// Authentication routes
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", protectRoute, logout);
router.put("/update-profile", protectRoute, updateProfile);
router.get("/check", protectRoute, checkAuth);

// Invitation routes
router.get("/invitation-stats", protectRoute, getInvitationStats);

//verifikacija  routes
router.post("/send-verification", authLimiter, protectRoute, sendVerificationCode);
router.post("/verify-email", authLimiter, protectRoute, verifyEmail);
router.get("/verification-status", protectRoute, getVerificationStatus);
export default router;