import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import express from 'express';
import type { Express } from 'express';
import { prisma } from './__mocks__/prisma.js';

vi.mock('../../Lib/prisma.js', () => ({
  prisma,
}));

import { NotificationController } from '../presentation/NotificationController.js';

const app: Express = express();
app.use(express.json());
app.use((req: Request, _res: Response, next: NextFunction) => {
  (req as any).userId = 1;
  next();
});

const controller = new NotificationController();
app.get('/notifications', (req, res) => controller.index(req, res));
app.patch('/notifications/read-all', (req, res) => controller.markAllRead(req, res));
app.patch('/notifications/:id/read', (req, res) => controller.markRead(req, res));

describe('NotificationController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /notifications', () => {
    it('lista as notificações do usuário', async () => {
      const items = [
        { id: 1, userId: 1, reportId: 7, titulo: 'A', status: 'Resolvido', mensagem: 'x', lida: false, createdAt: new Date() },
        { id: 2, userId: 1, reportId: 8, titulo: 'B', status: 'Pendente', mensagem: 'y', lida: true, createdAt: new Date() },
      ];
      vi.mocked(prisma.notification.findMany).mockResolvedValue(items as never);

      const response = await request(app).get('/notifications').expect(200);

      expect(response.body).toHaveLength(2);
      expect(prisma.notification.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 1 } }),
      );
    });

    it('retorna 500 em caso de erro', async () => {
      vi.mocked(prisma.notification.findMany).mockRejectedValue(new Error('db'));
      await request(app).get('/notifications').expect(500);
    });
  });

  describe('PATCH /notifications/:id/read', () => {
    it('marca uma notificação como lida', async () => {
      vi.mocked(prisma.notification.updateMany).mockResolvedValue({ count: 1 } as never);
      const response = await request(app).patch('/notifications/3/read').expect(200);
      expect(response.body).toEqual({ ok: true });
      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { id: 3, userId: 1 },
        data: { lida: true },
      });
    });

    it('retorna 404 quando a notificação não é do usuário', async () => {
      vi.mocked(prisma.notification.updateMany).mockResolvedValue({ count: 0 } as never);
      await request(app).patch('/notifications/999/read').expect(404);
    });
  });

  describe('PATCH /notifications/read-all', () => {
    it('marca todas como lidas', async () => {
      vi.mocked(prisma.notification.updateMany).mockResolvedValue({ count: 5 } as never);
      const response = await request(app).patch('/notifications/read-all').expect(200);
      expect(response.body).toEqual({ ok: true });
      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 1, lida: false },
        data: { lida: true },
      });
    });
  });
});
