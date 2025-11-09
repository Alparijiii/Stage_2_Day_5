import { Request, Response, NextFunction } from "express";
import { prisma } from "../connection/client";
import { createProductSchema, updateProductSchema } from "../validation/product-validation";
import { AuthRequest } from "../middleware/auth-middleware";

export const getProduct = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch product" });
  }
};

export const getProducts = async (req: Request, res: Response) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { id: "asc" },
      //include: { orders: true },
    });
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
};

export const createProduct = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { error, value } = createProductSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const user = req.user;
    let supplierId: number | null = null;

    if (user?.role === "supplier") {
      supplierId = user.id;
    } else if (req.body.supplierId) {
      supplierId = Number(req.body.supplierId);
    } else {
      return res.status(400).json({ success: false, message: "supplierId required for non-supplier creator." });
    }

    const product = await prisma.product.create({
      data: {
        name: value.name,
        price: value.price,
        stock: value.stock,
        supplierId,
      },
    });

    return res.status(201).json({ success: true, message: "Product created.", data: product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ success: false, message: "Invalid product id." });

    const { error, value } = updateProductSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.message });

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });

    const user = req.user;
    if (user?.role === "supplier" && product.supplierId !== user.id) {
      return res.status(403).json({ success: false, message: "Forbidden. Not your product." });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: value,
    });

    return res.status(200).json({ success: true, message: "Product updated.", data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ success: false, message: "Invalid product id." });

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });

    const user = req.user;
    if (user?.role === "supplier" && product.supplierId !== user.id) {
      return res.status(403).json({ success: false, message: "Forbidden. Not your product." });
    }

    await prisma.product.delete({ where: { id } });
    return res.status(200).json({ success: true, message: "Product deleted." });
  } catch (err) {
    next(err);
  }
};

export const getSuppliersProducts = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized." });

    if (user.role !== "supplier") {
      const all = await prisma.product.findMany();
      return res.status(200).json({ success: true, data: all });
    }

    const products = await prisma.product.findMany({ where: { supplierId: user.id } });
    return res.status(200).json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

export const filterProducts = async (req: Request, res: Response) => {
  const { sortBy, order, minPrice, maxPrice, limit, offset } = req.query;
  const filters: any = {};
  if (minPrice) filters.price = { gte: parseFloat(minPrice as string) };
  if (maxPrice) {
    filters.price = {
      ...(filters.price || {}),
      lte: parseFloat(maxPrice as string),
    };
  }
  let orderBy: any = { id: "asc" };
  if (sortBy && order) {
    orderBy = { [sortBy as string]: order as "asc" | "desc" };
  }
  const take = limit ? Number(limit) : undefined;
  const skip = offset ? Number(offset) : undefined;
  try {
    const products = await prisma.product.findMany({
      where: filters,
      orderBy,
      take,
      skip,
    });
    const total = await prisma.product.count({ where: filters });
    res.json({ data: products, total });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: "Failed to fetch data" });
  }
};