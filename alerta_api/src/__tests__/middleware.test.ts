import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';

process.env.JWT_SECRET = 'test-secret';
import jwt from 'jsonwebtoken';
import { authMiddleware, adminMiddleware } from '../middlewares/auth.js';

const app = express();
app.get('/protegido', authMiddleware, (req, res) => {
  res.json({ userId: (req as any).userId, tipo: (req as any).userTipo });
});
app.get('/admin', authMiddleware, adminMiddleware, (_req, res) => {
  res.json({ ok: true });
});

function bearer(payload: object) {
  return `Bearer ${jwt.sign(payload, 'test-secret', { expiresIn: '1d' })}`;
}

describe('authMiddleware', () => {
  it('rejeita sem token', async () => {
    await request(app).get('/protegido').expect(401);
  });

  it('aceita token de acesso válido e popula req', async () => {
    const response = await request(app)
      .get('/protegido')
      .set('Authorization', bearer({ id: 7, tipo: 'Comum', type: 'access' }))
      .expect(200);
    expect(response.body).toEqual({ userId: 7, tipo: 'Comum' });
  });

  it('rejeita refresh token em rota protegida', async () => {
    await request(app)
      .get('/protegido')
      .set('Authorization', bearer({ id: 7, type: 'refresh' }))
      .expect(401);
  });

  it('rejeita token inválido', async () => {
    await request(app)
      .get('/protegido')
      .set('Authorization', 'Bearer token-invalido')
      .expect(401);
  });
});

describe('adminMiddleware', () => {
  it('bloqueia usuário comum', async () => {
    await request(app)
      .get('/admin')
      .set('Authorization', bearer({ id: 1, tipo: 'Comum', type: 'access' }))
      .expect(403);
  });

  it('libera administrador', async () => {
    const response = await request(app)
      .get('/admin')
      .set('Authorization', bearer({ id: 1, tipo: 'Administrador', type: 'access' }))
      .expect(200);
    expect(response.body).toEqual({ ok: true });
  });
});
