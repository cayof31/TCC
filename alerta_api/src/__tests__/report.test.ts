import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import express from 'express';
import type { Express } from 'express';
import { prisma } from './__mocks__/prisma.js';

// Mock do módulo prisma
vi.mock('../../Lib/prisma.js', () => ({
  prisma,
}));

import { ReportController } from '../presentation/ReportController.js';

const app: Express = express();
app.use(express.json());

// Simula usuário autenticado admin (id=1) — substitui authMiddleware nos testes
app.use((req: Request, _res: Response, next: NextFunction) => {
  (req as any).userId = 1;
  (req as any).userTipo = 'Administrador';
  next();
});

const reportController = new ReportController();

app.get('/reports', (req, res) => reportController.index(req, res));
app.post('/reports', (req, res) => reportController.store(req, res));
app.put('/reports/:id', (req, res) => reportController.update(req, res));
app.delete('/reports/:id', (req, res) => reportController.delete(req, res));
app.patch('/reports/:id/status', (req, res) =>
  reportController.updateStatus(req, res),
);

describe('ReportController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /reports - Listar reports', () => {
    it('deve retornar lista vazia quando não há reports', async () => {
      vi.mocked(prisma.report.findMany).mockResolvedValue([]);

      const response = await request(app)
        .get('/reports')
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('deve retornar todos os reports com likeCount', async () => {
      const reports = [
        {
          id: 1,
          titulo: 'Report 1',
          descricao: 'Descrição 1',
          categoria: 'infraestrutura',
          latitude: -15.6,
          longitude: -56.0,
          status: 'Pendente',
          userId: 1,
          fotoUrl: null,
          _count: { likes: 3 },
        },
        {
          id: 2,
          titulo: 'Report 2',
          descricao: 'Descrição 2',
          categoria: 'seguranca',
          latitude: -15.7,
          longitude: -56.1,
          status: 'Pendente',
          userId: 1,
          fotoUrl: null,
          _count: { likes: 0 },
        },
      ];

      vi.mocked(prisma.report.findMany).mockResolvedValue(reports as never);

      const response = await request(app)
        .get('/reports')
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0].titulo).toBe('Report 1');
      expect(response.body[0].likeCount).toBe(3);
      expect(response.body[1].likeCount).toBe(0);
      // _count não deve vazar na resposta
      expect(response.body[0]._count).toBeUndefined();
    });
  });

  describe('RN04 - Reforço (like) em alerta', () => {
    it('deve adicionar reforço quando ainda não existe', async () => {
      const app2 = express();
      app2.use(express.json());
      app2.use((req, _res, next) => {
        (req as any).userId = 7;
        next();
      });
      app2.post('/reports/:id/like', (req, res) =>
        reportController.toggleLike(req, res),
      );

      vi.mocked(prisma.report.findUnique).mockResolvedValue({ id: 1 } as never);
      vi.mocked(prisma.reportLike.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.reportLike.create).mockResolvedValue({} as never);
      vi.mocked(prisma.reportLike.count).mockResolvedValue(1);

      const response = await request(app2)
        .post('/reports/1/like')
        .expect(200);

      expect(response.body).toEqual({ liked: true, likeCount: 1 });
      expect(prisma.reportLike.create).toHaveBeenCalledOnce();
      expect(prisma.reportLike.delete).not.toHaveBeenCalled();
    });

    it('deve remover reforço quando já existe (toggle)', async () => {
      const app2 = express();
      app2.use(express.json());
      app2.use((req, _res, next) => {
        (req as any).userId = 7;
        next();
      });
      app2.post('/reports/:id/like', (req, res) =>
        reportController.toggleLike(req, res),
      );

      vi.mocked(prisma.report.findUnique).mockResolvedValue({ id: 1 } as never);
      vi.mocked(prisma.reportLike.findUnique).mockResolvedValue({ id: 99 } as never);
      vi.mocked(prisma.reportLike.delete).mockResolvedValue({} as never);
      vi.mocked(prisma.reportLike.count).mockResolvedValue(0);

      const response = await request(app2)
        .post('/reports/1/like')
        .expect(200);

      expect(response.body).toEqual({ liked: false, likeCount: 0 });
      expect(prisma.reportLike.delete).toHaveBeenCalledOnce();
      expect(prisma.reportLike.create).not.toHaveBeenCalled();
    });

    it('deve retornar 404 ao reforçar alerta inexistente', async () => {
      const app2 = express();
      app2.use(express.json());
      app2.use((req, _res, next) => {
        (req as any).userId = 7;
        next();
      });
      app2.post('/reports/:id/like', (req, res) =>
        reportController.toggleLike(req, res),
      );

      vi.mocked(prisma.report.findUnique).mockResolvedValue(null);

      await request(app2).post('/reports/999/like').expect(404);
    });
  });

  describe('POST /reports - Criar report', () => {
    it('deve criar um novo report com sucesso', async () => {
      const newReport = {
        userId: 1,
        titulo: 'Buraco na rua',
        descricao: 'Grande buraco na Avenida Principal',
        categoria: 'infraestrutura',
        latitude: -15.601413,
        longitude: -56.097891,
        fotoUrl: 'https://exemplo.com/foto.jpg',
      };

      const createdReport = {
        id: 1,
        ...newReport,
        status: 'Pendente',
      };

      // 1ª chamada: verificação de geofencing (RN03); 2ª: INSERT do alerta
      vi.mocked(prisma.$queryRaw)
        .mockResolvedValueOnce([{ within: true }])
        .mockResolvedValueOnce([createdReport]);

      const response = await request(app)
        .post('/reports')
        .send(newReport)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.titulo).toBe(newReport.titulo);
    });

    it('deve criar report sem foto (campo opcional)', async () => {
      const newReport = {
        userId: 1,
        titulo: 'Problema de iluminação',
        descricao: 'Poste apagado',
        categoria: 'iluminacao',
        latitude: -15.601413,
        longitude: -56.097891,
      };

      const createdReport = {
        id: 2,
        ...newReport,
        fotoUrl: null,
        status: 'Pendente',
      };

      vi.mocked(prisma.$queryRaw)
        .mockResolvedValueOnce([{ within: true }])
        .mockResolvedValueOnce([createdReport]);

      const response = await request(app)
        .post('/reports')
        .send(newReport)
        .expect(201);

      expect(response.body.fotoUrl).toBeNull();
    });

    it('deve retornar erro quando dados inválidos', async () => {
      vi.mocked(prisma.$queryRaw).mockRejectedValue(new Error('Erro no banco'));

      const response = await request(app)
        .post('/reports')
        .send({ titulo: 'Incompleto' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('PUT /reports/:id - Atualizar report', () => {
    it('deve atualizar report com sucesso', async () => {
      const updatedReport = {
        id: 1,
        userId: 1,
        titulo: 'Titulo Atualizado',
        descricao: 'Descrição atualizada',
        categoria: 'urgente',
        latitude: -15.6,
        longitude: -56.0,
        fotoUrl: null,
        status: 'Em andamento',
      };

      vi.mocked(prisma.$queryRaw).mockResolvedValue([updatedReport]);

      const response = await request(app)
        .put('/reports/1')
        .send({
          userId: 1,
          titulo: 'Titulo Atualizado',
          descricao: 'Descrição atualizada',
          categoria: 'urgente',
          latitude: -15.6,
          longitude: -56.0,
        })
        .expect(200);

      expect(response.body.titulo).toBe('Titulo Atualizado');
    });

    it('deve retornar erro ao atualizar report inexistente', async () => {
      vi.mocked(prisma.$queryRaw).mockRejectedValue(new Error('Report não encontrado'));

      const response = await request(app)
        .put('/reports/99999')
        .send({
          userId: 1,
          titulo: 'Teste',
          categoria: 'outros',
          latitude: -15.6,
          longitude: -56.0,
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('DELETE /reports/:id - Deletar report', () => {
    it('deve deletar report com sucesso', async () => {
      // Admin pode excluir qualquer alerta (RN01)
      vi.mocked(prisma.report.findUnique).mockResolvedValue({
        id: 1,
        titulo: 'Para Deletar',
        userId: 5,
      } as never);
      vi.mocked(prisma.$queryRaw).mockResolvedValue([]);

      const response = await request(app)
        .delete('/reports/1')
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(prisma.$queryRaw).toHaveBeenCalled();
    });

    it('deve retornar 404 ao deletar report inexistente', async () => {
      vi.mocked(prisma.report.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .delete('/reports/99999')
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('PATCH /reports/:id/status - Alterar status (RF09/RF10)', () => {
    it('altera o status e notifica dono + reforçadores', async () => {
      vi.mocked(prisma.report.update).mockResolvedValue({
        id: 1,
        titulo: 'Buraco',
        status: 'Resolvido',
        userId: 5,
      } as never);
      vi.mocked(prisma.reportLike.findMany).mockResolvedValue([
        { userId: 9 },
      ] as never);
      vi.mocked(prisma.notification.createMany).mockResolvedValue({
        count: 2,
      } as never);

      const response = await request(app)
        .patch('/reports/1/status')
        .send({ status: 'Resolvido' })
        .expect(200);

      expect(response.body.status).toBe('Resolvido');
      // Notifica o dono (5) e o reforçador (9), excluindo o admin (1)
      expect(prisma.notification.createMany).toHaveBeenCalledTimes(1);
      const arg = vi.mocked(prisma.notification.createMany).mock.calls[0]![0] as any;
      const ids = arg.data.map((n: any) => n.userId).sort();
      expect(ids).toEqual([5, 9]);
    });

    it('rejeita status inválido', async () => {
      const response = await request(app)
        .patch('/reports/1/status')
        .send({ status: 'Inexistente' })
        .expect(400);
      expect(response.body).toHaveProperty('error');
    });
  });
});