import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import type { Express } from 'express';
import { prisma } from './__mocks__/prisma';
import bcrypt from "bcryptjs";

// Mock do módulo prisma
vi.mock('../../Lib/prisma.js', () => ({
  prisma,
}));

import { UserController } from '../presentation/AuthController.js';

// Setup do app para testes
const app: Express = express();
app.use(express.json());

const userController = new UserController();

app.get('/users', (req, res) => userController.index(req, res));
app.post('/users/login', (req, res) => userController.login(req, res));
app.post('/users', (req, res) => userController.Register(req, res));
app.put('/users/:id', (req, res) => userController.Update(req, res));
app.delete('/users/:id', (req, res) => userController.delete(req, res));

describe('UserController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /users - Criar usuário', () => {
    it('deve criar um novo usuário com sucesso', async () => {
      const newUser = {
        nome: 'João Silva',
        email: 'joao@sou.ufmt.br',
        senha: await bcrypt.hash('senha123', 8),
      };

      const createdUser = {
        id: 1,
        ...newUser,
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Configura o mock para retornar o usuário criado
      vi.mocked(prisma.user.create).mockResolvedValue(createdUser);

      const response = await request(app)
        .post('/users')
        .send(newUser)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.nome).toBe(newUser.nome);
      expect(response.body.email).toBe(newUser.email);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: newUser,
      });
    });
  });

  describe('GET /users - Listar usuários', () => {
    it('deve retornar lista vazia quando não há usuários', async () => {
      vi.mocked(prisma.user.findMany).mockResolvedValue([]);

      const response = await request(app)
        .get('/users')
        .expect(200);

      expect(response.body).toEqual([]);
      expect(prisma.user.findMany).toHaveBeenCalled();
    });

    it('deve retornar todos os usuários cadastrados', async () => {
      const users = [
        { id: 1, nome: 'User 1', email: 'user1@sou.ufmt.br', senha: '123', rga: null, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, nome: 'User 2', email: 'user2@sou.ufmt.br', senha: '123', rga: null, createdAt: new Date(), updatedAt: new Date() },
      ];

      vi.mocked(prisma.user.findMany).mockResolvedValue(users);

      const response = await request(app)
        .get('/users')
        .expect(200);

      expect(response.body).toHaveLength(2);
    });
  });

  describe('POST /user/login - Logar Usuário', () => {

    it('deve logar usuário com sucesso', async () => {
      const user = {
        id: 1,
        email: 'joao@sou.ufmt.br',
        senha: await bcrypt.hash('senha123', 8),
      };

      vi.mocked(prisma.user.findUnique).mockResolvedValue(user);

      const response = await request(app)
        .post('/users/login')
        .send({ email: user.email, senha: user.senha })
        .expect(200);

      expect(response.body).toHaveProperty('token');
    });

    it('deve retornar erro quando o email está inválido', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/users/login')
        .send({ email: 'invalido@sou.ufmt.br', senha: 'senha123' })
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });

    it('deve retornar erro quando a senha está errada', async () => {
      const user = {
        id: 1,
        email: 'joao@sou.ufmt.br',
        senha: 'senha123',
      };

      vi.mocked(prisma.user.findUnique).mockResolvedValue(user);

      const response = await request(app)
        .post('/users/login')
        .send({ email: user.email, senha: 'senhaErrada' })
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('PUT /users/:id - Atualizar usuário', () => {
    it('deve atualizar usuário com sucesso', async () => {
      const updatedUser = {
        id: 1,
        nome: 'Atualizado',
        email: 'atualizado@sou.ufmt.br',
        senha: '456',
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(prisma.user.update).mockResolvedValue(updatedUser);

      const response = await request(app)
        .put('/users/1')
        .send({ nome: 'Atualizado', email: 'atualizado@sou.ufmt.br', senha: '456' })
        .expect(200);

      expect(response.body.nome).toBe('Atualizado');
      expect(response.body.email).toBe('atualizado@sou.ufmt.br');
    });
  });

  describe('DELETE /users/:id - Deletar usuário', () => {
    it('deve deletar usuário com sucesso', async () => {
      vi.mocked(prisma.user.delete).mockResolvedValue({
        id: 1,
        nome: 'Para Deletar',
        email: 'deletar@sou.ufmt.br',
        senha: '123',
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await request(app)
        .delete('/users/1')
        .expect(204);

      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });
});