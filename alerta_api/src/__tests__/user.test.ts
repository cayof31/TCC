import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';

process.env.JWT_SECRET = 'test-secret';
import type { Express, Request, Response, NextFunction } from 'express';
import { prisma } from './__mocks__/prisma';
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

vi.mock('../../Lib/prisma.js', () => ({
  prisma,
}));

import { UserController } from '../presentation/AuthController.js';

const app: Express = express();
app.use(express.json());

// Simula usuário autenticado (id=1, tipo=Comum) — substitui authMiddleware nos testes
app.use((req: Request, _res: Response, next: NextFunction) => {
  (req as any).userId = 1;
  (req as any).userTipo = 'Comum';
  next();
});

const userController = new UserController();

app.get('/users', (req, res) => userController.index(req, res));
app.post('/users/login', (req, res) => userController.login(req, res));
app.post('/users', (req, res) => userController.register(req, res));
app.put('/users/:id', (req, res) => userController.update(req, res));
app.delete('/users/:id', (req, res) => userController.delete(req, res));
app.post('/users/refresh', (req, res) => userController.refresh(req, res));
app.post('/users/logout', (req, res) => userController.logout(req, res));

describe('UserController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /users - Criar usuário', () => {
    it('deve criar um novo usuário com sucesso', async () => {
      const newUser = {
        nome: 'João Silva',
        email: 'joao@sou.ufmt.br',
        senha: 'senha123',
      };

      const createdUser = {
        id: 1,
        nome: newUser.nome,
        email: newUser.email,
        senha: await bcrypt.hash(newUser.senha, 8),
        tipo: 'Comum',
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.user.create).mockResolvedValue(createdUser);

      const response = await request(app)
        .post('/users')
        .send(newUser)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.nome).toBe(newUser.nome);
      expect(response.body.email).toBe(newUser.email);
    });

    it('deve rejeitar email fora do domínio @sou.ufmt.br', async () => {
      const response = await request(app)
        .post('/users')
        .send({ nome: 'Teste', email: 'teste@gmail.com', senha: 'senha123' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('deve rejeitar email já cadastrado', async () => {
      const existingUser = {
        id: 1, nome: 'Já existe', email: 'joao@sou.ufmt.br',
        senha: 'hash', tipo: 'Comum', rga: null,
        createdAt: new Date(), updatedAt: new Date(),
      };

      vi.mocked(prisma.user.findUnique).mockResolvedValue(existingUser);

      const response = await request(app)
        .post('/users')
        .send({ nome: 'Outro', email: 'joao@sou.ufmt.br', senha: 'senha123' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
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
        { id: 1, nome: 'User 1', email: 'user1@sou.ufmt.br', senha: '123', tipo: 'Comum', rga: null, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, nome: 'User 2', email: 'user2@sou.ufmt.br', senha: '123', tipo: 'Comum', rga: null, createdAt: new Date(), updatedAt: new Date() },
      ];

      vi.mocked(prisma.user.findMany).mockResolvedValue(users);

      const response = await request(app)
        .get('/users')
        .expect(200);

      expect(response.body).toHaveLength(2);
    });
  });

  describe('POST /users/login - Logar Usuário', () => {
    const plainPassword = 'senha123';

    it('deve logar usuário com sucesso', async () => {
      const user = {
        id: 1,
        nome: 'João Silva',
        email: 'joao@sou.ufmt.br',
        senha: await bcrypt.hash(plainPassword, 8),
        tipo: 'Comum',
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(prisma.user.findUnique).mockResolvedValue(user);

      const response = await request(app)
        .post('/users/login')
        .send({ email: user.email, senha: plainPassword })
        .expect(200);

      expect(response.body).toHaveProperty('token');
      expect(response.body.user).toHaveProperty('tipo');
    });

    it('deve retornar 404 quando o email não está cadastrado', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/users/login')
        .send({ email: 'naocadastrado@sou.ufmt.br', senha: plainPassword })
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });

    it('deve retornar 401 quando a senha está errada', async () => {
      const user = {
        id: 1,
        nome: 'João Silva',
        email: 'joao@sou.ufmt.br',
        senha: await bcrypt.hash(plainPassword, 8),
        tipo: 'Comum',
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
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
      const existingUser = {
        id: 1,
        nome: 'João Silva',
        email: 'joao@sou.ufmt.br',
        senha: 'hash',
        tipo: 'Comum',
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedUser = {
        id: 1, nome: 'Atualizado', email: 'joao@sou.ufmt.br', tipo: 'Comum',
      };

      vi.mocked(prisma.user.findUnique).mockResolvedValue(existingUser);
      vi.mocked(prisma.user.update).mockResolvedValue(updatedUser as any);

      const response = await request(app)
        .put('/users/1')
        .send({ nome: 'Atualizado' })
        .expect(200);

      expect(response.body.nome).toBe('Atualizado');
    });

    it('deve retornar 403 ao tentar editar outro usuário', async () => {
      const response = await request(app)
        .put('/users/99')
        .send({ nome: 'Invasão' })
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('DELETE /users/:id - Deletar usuário', () => {
    it('deve deletar usuário com sucesso', async () => {
      // Admin (id=1) deletando outro usuário (id=2) sem alertas
      const existingUser = {
        id: 2,
        nome: 'Para Deletar',
        email: 'deletar@sou.ufmt.br',
        senha: '123',
        tipo: 'Comum',
        rga: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(prisma.user.findUnique).mockResolvedValue(existingUser);
      vi.mocked(prisma.report.count).mockResolvedValue(0);
      vi.mocked(prisma.user.delete).mockResolvedValue(existingUser);

      await request(app)
        .delete('/users/2')
        .expect(204);

      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: 2 },
      });
    });

    it('deve retornar 404 ao deletar usuário inexistente', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .delete('/users/99')
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /users/logout - Logout (RF12)', () => {
    it('responde 204 e registra o evento', async () => {
      await request(app).post('/users/logout').expect(204);
    });
  });

  describe('POST /users/refresh - Renovar token (RNF10)', () => {
    it('retorna 400 sem refresh token', async () => {
      const response = await request(app).post('/users/refresh').send({}).expect(400);
      expect(response.body).toHaveProperty('error');
    });

    it('renova o token de acesso com refresh válido', async () => {
      const refreshToken = jwt.sign(
        { id: 1, type: 'refresh' },
        'test-secret',
        { expiresIn: '30d' },
      );
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: 1,
        tipo: 'Comum',
      } as never);

      const response = await request(app)
        .post('/users/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(response.body).toHaveProperty('token');
    });

    it('rejeita um token que não é de refresh', async () => {
      const accessToken = jwt.sign(
        { id: 1, tipo: 'Comum', type: 'access' },
        'test-secret',
        { expiresIn: '1d' },
      );
      const response = await request(app)
        .post('/users/refresh')
        .send({ refreshToken: accessToken })
        .expect(401);
      expect(response.body).toHaveProperty('error');
    });
  });
});
