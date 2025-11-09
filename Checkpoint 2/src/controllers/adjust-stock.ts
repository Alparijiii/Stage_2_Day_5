import { Request, Response, NextFunction } from "express";
import { prisma } from "../connection/client";

export const adjustStocks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updates = req.body;
    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ success: false, 
        message: "Data penyesuaian stok harus berupa array dan tidak boleh kosong." });
    }
    const transactions: any[] = [];
    for (const item of updates) {
      const { supplierId, productId, updateStocks } = item;

      if (supplierId == null || productId == null || updateStocks == null) {
        return res.status(400).json({ success: false, 
            message: "Setiap item harus memiliki supplierId, productId, dan updateStocks." });
      }

      if (typeof updateStocks !== "number") {
        return res.status(400).json({ success: false, 
            message: `updateStocks harus berupa angka untuk productId ${productId}.` });
      }

      const [supplier, product] = await Promise.all([
        prisma.supplier.findUnique({ where: { id: Number(supplierId) } }),
        prisma.product.findUnique({ where: { id: Number(productId) } }),
      ]);

      if (!supplier) return res.status(404).json({ success: false, 
        message: `Supplier dengan ID ${supplierId} tidak ditemukan.` });
      if (!product) return res.status(404).json({ success: false, 
        message: `Produk dengan ID ${productId} tidak ditemukan.` });

      if (product.supplierId !== Number(supplierId)) {
        return res.status(400).json({ success: false, 
            message: `Produk ID ${productId} tidak dimiliki oleh supplier ID ${supplierId}.` });
      }

      const newStock = product.stock + updateStocks;
      if (newStock < 0) {
        return res.status(400).json({ success: false, 
            message: `Stok untuk produk ID ${productId} tidak boleh negatif.` });
      }

      transactions.push(
        prisma.product.update({
          where: { id: Number(productId) },
          data: { stock: newStock },
        })
      );
    }

    const updatedProducts = await prisma.$transaction(transactions);

    return res.status(200).json({
      success: true,
      message: `Penyesuaian stok berhasil untuk ${updatedProducts.length} produk.`,
      data: updatedProducts.map(p => ({ id: p.id, name: p.name, stok_akhir: p.stock })),
    });
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error("adjustStocks error:", err.message);
    } else {
      console.error("adjustStocks unknown error:", JSON.stringify(err));
    }
    next(err);
  }
};
