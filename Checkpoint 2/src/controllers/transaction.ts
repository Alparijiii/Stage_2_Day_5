import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import {prisma} from '../connection/client';

export const transferPoints = async (req: Request, res: Response, next: any) => {
  try {
    const { amount, senderId, receiverId } = req.body;
    if (!amount || !senderId || !receiverId) {
      return res.status(400).json({
        success: false,
        message: "Mohon masukkan data dengan lengkap",
      });
    }
    const senderIdNum = Number(senderId);
    const receiverIdNum = Number(receiverId);
    const transferAmount = Number(amount);
    if (isNaN(senderIdNum) || isNaN(receiverIdNum) || isNaN(transferAmount)) {
      return res.status(400).json({
        success: false,
        message: "Data tidak valid, masukkan data berupa angka",
      });
    }
    if (transferAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Jumlah transfer harus lebih dari 0.",
      });
    }
    const [sender, receiver] = await Promise.all([
      prisma.user.findUnique({ where: { id: senderIdNum } }),
      prisma.user.findUnique({ where: { id: receiverIdNum } }),
    ]);
    if (!sender) {
      return res.status(404).json({
        success: false,
        message: `Pengirim dengan ID ${senderIdNum} tidak ditemukan.`,
      });
    }
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: `Penerima dengan ID ${receiverIdNum} tidak ditemukan.`,
      });
    }
    if (senderIdNum === receiverIdNum) {
      return res.status(400).json({
        success: false,
        message: "Transfer ke diri sendiri tidak diperbolehkan.",
      });
    }
    if ((sender.points || 0) < transferAmount) {
      return res.status(400).json({
        success: false,
        message: "Poin pengirim tidak mencukupi.",
        data: {
          saldo_pengirim: sender.points || 0,
          jumlah_transfer: transferAmount,
        },
      });
    }
    const transactionResult = await prisma.$transaction(async (tx) => {
      const updatedSender = await tx.user.update({
        where: { id: senderIdNum },
        data: { points: { decrement: transferAmount } },
      });
      const updatedReceiver = await tx.user.update({
        where: { id: receiverIdNum },
        data: { points: { increment: transferAmount } },
      });
      return { updatedSender, updatedReceiver };
    });
    return res.status(200).json({
      success: true,
      message: 
      `Transfer poin dari ${transactionResult.updatedSender.name} 
      ke ${transactionResult.updatedReceiver.name} 
      dengan poin ${transferAmount} berhasil!`,
    });
  } catch (error) {
    console.error("Error transferPoints:", error);
    next(error);
  }
};