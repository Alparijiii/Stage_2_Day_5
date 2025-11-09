import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../connection/client";

const JWT_SECRET = process.env.JWT_SECRET as string;
if (!JWT_SECRET) throw new Error("JWT_SECRET is required");

export interface AuthRequest extends Request {
  user?: { id: number; role: string; name?: string; email?: string };
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Authorization token missing." });
    }

    const token = auth.split(" ")[1];
    let payload: any;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch (e) {
      return res.status(401).json({ success: false, message: "Invalid or expired token." });
    }

    if (payload.role === "supplier") {
      const supplier = await prisma.supplier.findUnique({
        where: { email: payload.email },
      });
      if (!supplier) return res.status(401).json({ success: false, message: "User not found." });
      req.user = { id: supplier.id, role: "supplier", name: supplier.name, email: supplier.email };
    } else {
      req.user = { id: payload.id, role: payload.role || "user", name: payload.name, email: payload.email };
    }

    next();
  } catch (err) {
    next(err);
  }
};
