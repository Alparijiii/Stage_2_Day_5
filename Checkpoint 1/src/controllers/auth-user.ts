import { Request, Response, NextFunction } from "express";
import * as bcrypt from 'bcryptjs';
import dotenv from "dotenv";
dotenv.config();

import jwt from "jsonwebtoken";
import { prisma } from "../connection/client";
import { registerSchema, loginSchema } from "../validation/auth-validation";

const JWT_SECRET = process.env.JWT_SECRET || "change_this_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET not defined in environment");
}

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = registerSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const { name, email, password, role } = value;

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ success: false, message: "Email sudah terdaftar." });

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashed, role },
    });

    const payload = { id: user.id, role: (user as any).role, name: user.name, email: user.email };
    const token = jwt.sign({
         id: user.id, role: user.role },
         process.env.JWT_SECRET as string,
         { expiresIn: "1h" }
);

    res.status(201).json({
      success: true,
      message: "Registrasi sukses.",
      data: { user: { id: user.id, name: user.name, email: user.email, role: (user as any).role }, token },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const { email, password } = value;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ success: false, message: "Email atau password salah." });

    // @ts-ignore
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success: false, message: "Email atau password salah." });

    const payload = { id: user.id, role: (user as any).role, name: user.name, email: user.email };

    const token = jwt.sign(
  { id: user.id, role: user.role },
  process.env.JWT_SECRET as string,
  { expiresIn: "1h" }
);
    res.status(200).json({
      success: true,
      message: "Login berhasil.",
      data: { user: { id: user.id, name: user.name, email: user.email, role: (user as any).role }, token },
    });
  } catch (err) {
    next(err);
  }
};