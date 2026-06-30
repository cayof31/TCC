import type { Response, Request } from "express";
import { prisma } from "../../Lib/prisma";
import { logger } from "../utils/logger";

export class NotificationController {
  // RF10: lista as notificações do usuário autenticado
  async index(req: Request, res: Response) {
    try {
      const notifications = await prisma.notification.findMany({
        where: { userId: req.userId },
        orderBy: { createdAt: "desc" },
        take: 50,
      });
      return res.json(notifications);
    } catch (error) {
      logger.error("Erro ao buscar notificações", error, { userId: req.userId });
      return res.status(500).json({ error: "Erro ao buscar notificações." });
    }
  }

  // Marca uma notificação como lida (apenas do próprio usuário)
  async markRead(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const result = await prisma.notification.updateMany({
        where: { id: Number(id), userId: req.userId },
        data: { lida: true },
      });
      if (result.count === 0) {
        return res.status(404).json({ error: "Notificação não encontrada." });
      }
      return res.json({ ok: true });
    } catch (error) {
      logger.error("Erro ao marcar notificação como lida", error, {
        notificationId: Number(id),
      });
      return res.status(400).json({ error: "Erro ao atualizar notificação." });
    }
  }

  // Marca todas as notificações do usuário como lidas
  async markAllRead(req: Request, res: Response) {
    try {
      await prisma.notification.updateMany({
        where: { userId: req.userId, lida: false },
        data: { lida: true },
      });
      return res.json({ ok: true });
    } catch (error) {
      logger.error("Erro ao marcar todas as notificações", error, {
        userId: req.userId,
      });
      return res.status(400).json({ error: "Erro ao atualizar notificações." });
    }
  }
}
