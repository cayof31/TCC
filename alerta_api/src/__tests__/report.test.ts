import { describe, it, expect, beforeEach, vi } from 'vitest';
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

const reportController = new ReportController();

app.get('/reports', (req, res) => reportController.index(req, res));
app.post('/reports', (req, res) => reportController.store(req, res));
app.put('/reports/:id', (req, res) => reportController.update(req, res));
app.delete('/reports/:id', (req, res) => reportController.delete(req, res));

describe('ReportController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /reports - Listar reports', () => {
    it('deve retornar lista vazia quando não há reports', async () => {
      vi.mocked(prisma.$queryRaw).mockResolvedValue([]);

      const response = await request(app)
        .get('/reports')
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('deve retornar todos os reports', async () => {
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
        },
      ];

      vi.mocked(prisma.$queryRaw).mockResolvedValue(reports);

      const response = await request(app)
        .get('/reports')
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0].titulo).toBe('Report 1');
      expect(response.body[1].titulo).toBe('Report 2');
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

      vi.mocked(prisma.$queryRaw).mockResolvedValue([createdReport]);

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

      vi.mocked(prisma.$queryRaw).mockResolvedValue([createdReport]);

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
      vi.mocked(prisma.$queryRaw).mockResolvedValue([]);

      await request(app)
        .delete('/reports/1')
        .send({ titulo: 'Para Deletar' })
        .expect(204);

      expect(prisma.$queryRaw).toHaveBeenCalled();
    });

    it('deve retornar erro ao deletar report inexistente', async () => {
      vi.mocked(prisma.$queryRaw).mockRejectedValue(new Error('Report não encontrado'));

      const response = await request(app)
        .delete('/reports/99999')
        .send({ titulo: 'Inexistente' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });
});