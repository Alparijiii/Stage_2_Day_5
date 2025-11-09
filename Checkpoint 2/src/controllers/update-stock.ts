import { Request, Response, NextFunction } from "express";
import { prisma } from "../connection/client";

export const updateStock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ success: false, message: "Data pembaruan stok harus berupa array dan tidak boleh kosong." });
    }

    const transactions: any[] = [];

    for (const item of updates) {
      const { supplierId, productId, newStock } = item;

      if (!supplierId || !productId || newStock == null) {
        return res.status(400).json({ success: false, message: "Tiap item harus punya supplierId, productId, dan newStock." });
      }

      if (typeof newStock !== "number" || newStock < 0) {
        return res.status(400).json({ success: false, message: `Stok baru untuk productId ${productId} tidak valid (tidak boleh negatif).` });
      }

      const [supplier, product] = await Promise.all([
        prisma.supplier.findUnique({ where: { id: Number(supplierId) } }),
        prisma.product.findUnique({ where: { id: Number(productId) } }),
      ]);

      if (!supplier) return res.status(404).json({ success: false, message: `Supplier dengan ID ${supplierId} tidak ditemukan.` });
      if (!product) return res.status(404).json({ success: false, message: `Produk dengan ID ${productId} tidak ditemukan.` });

      if (product.supplierId !== Number(supplierId)) {
        return res.status(400).json({ success: false, message: `Produk ID ${productId} tidak dimiliki oleh supplier ID ${supplierId}.` });
      }

      transactions.push(
        prisma.product.update({
          where: { id: Number(productId) },
          data: { stock: newStock },
        })
      );
    }

    const updatedProducts = await prisma.$transaction(transactions);

    console.log("updateSupplierStock - updatedProducts:", JSON.stringify(updatedProducts, null, 2));

    return res.status(200).json({
      success: true,
      message: `Update stok berhasil untuk ${updatedProducts.length} produk.`,
      data: updatedProducts.map(p => ({ id: p.id, name: p.name, stock: p.stock })),
    });
  } catch (err: unknown) {
  if (err instanceof Error) {
    console.error("updateSupplierStock error:", err.message);
  } else {
    console.error("updateSupplierStock unknown error:", JSON.stringify(err));
  }
  next(err);
  }
};