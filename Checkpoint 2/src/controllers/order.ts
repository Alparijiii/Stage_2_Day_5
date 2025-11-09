import { Request, Response } from "express";
import { prisma } from "../connection/client";

export const createOrder = async (req: Request, res: Response, next: any) => {
  const { userId, productId, quantity } = req.body;
  try {
    if (quantity <= 0) {
      throw { status: 400, message: "Jumlah pesanan tidak valid." };
    }
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw { status: 404, message: "Produk tidak ditemukan." };
    if (product.stock < quantity)
      throw { status: 400, message: "Stok produk tidak mencukupi." };
    const [order, updatedProduct] = await prisma.$transaction([
      prisma.order.create({
        data: {
          userId,
          productId,
          quantity,
        },
      }),
      prisma.product.update({
        where: { id: productId },
        data: {
          stock: { decrement: quantity },
        },
      }),
    ]);
    res.status(201).json({
      success: true,
      message: `Pesanan berhasil dibuat oleh user ${userId}, produk ${product.name} berkurang sebanyak ${quantity}.`,
      data: {
        orderId: order.id,
        product: {
          name: updatedProduct.name,
          sisa_stok: updatedProduct.stock,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};