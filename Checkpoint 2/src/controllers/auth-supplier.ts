import { Request, Response, NextFunction } from "express";
import * as bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../connection/client";
import { registerSupplierSchema, loginSupplierSchema } from "../validation/auth-validation";

const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET not defined in environment");
}

export const registerSupplier = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = registerSupplierSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const { name, email, password } = value;
    const exists = await prisma.supplier.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ success: false, message: "Email already registered." });

    const hashed = await bcrypt.hash(password, 10);
    const supplier = await prisma.supplier.create({
      data: { name, email, password: hashed },
    });

    return res.status(201).json({
      success: true,
      message: "Supplier registered.",
      data: { id: supplier.id, name: supplier.name, email: supplier.email },
    });
  } catch (err) {
    next(err);
  }
};

export const loginSupplier = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = loginSupplierSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const { email, password } = value;
    const supplier = await prisma.supplier.findUnique({ where: { email } });
    if (!supplier) return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    
    if (!supplier.password) {
        return res.status(400).json({ success: false, message: "Supplier password not found." });
    }

    const match = await bcrypt.compare(password, supplier.password);
    if (!match) return res.status(401).json({ success: false, message: "Email or password is incorrect." });

    const payload = { id: supplier.id, role: "supplier", name: supplier.name, email: supplier.email };
    const token = jwt.sign({ 
        id: supplier.id, email: supplier.email, role: "supplier" },
        process.env.JWT_SECRET || "",
        { expiresIn: "1h" });


    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: { token, supplier: { id: supplier.id, name: supplier.name, email: supplier.email } },
    });
  } catch (err) {
    next(err);
  }
};
