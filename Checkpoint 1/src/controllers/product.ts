import { Request, Response, NextFunction } from "express";
import { prisma } from "../connection/client";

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