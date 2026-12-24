// src/middleware/auth.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/jwt";

export interface AuthRequest extends Request {
  user?: { id: string };
}

const COOKIE_NAME = "jwt";

export const protectRoute = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }

    if (!token && req.cookies && req.cookies[COOKIE_NAME]) {
      token = req.cookies[COOKIE_NAME];
    }

    if (!token) {
      res.status(401).json({ error: "Sign in first." });
      return;
    }

    const decoded = jwt.verify(token, jwtSecret()) as { id: string };
    req.user = { id: decoded.id };
    next();
  } catch (err) {
    res.status(401).json({ error: "Your session has expired. Sign in again." });
  }
};
