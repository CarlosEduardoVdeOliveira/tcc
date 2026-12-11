import request from 'supertest';
import { jest } from '@jest/globals';

const findUnique = jest.fn().mockResolvedValue(null);
const database = {
  ensureConnection: jest.fn().mockResolvedValue(undefined),
  getClientWithConnection: jest.fn().mockResolvedValue({ producer: { findUnique } }),
};

jest.unstable_mockModule('../config/database.js', () => ({ default: database }));
const app = (await import('../app.js')).default;

describe('API de autenticação e disponibilidade', () => {
  beforeEach(() => findUnique.mockClear());

  it('responde health check sem depender do banco', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('OK');
  });

  it('informa quando o email não é fornecido', async () => {
    const response = await request(app).post('/api/v1/login').send({ password: 'senha123' });
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.message).toContain('Email e senha são obrigatórios');
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('informa quando a senha não é fornecida', async () => {
    const response = await request(app).post('/api/v1/login').send({ email: 'teste@exemplo.com' });
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.message).toContain('Email e senha são obrigatórios');
  });

  it('rejeita credenciais inválidas', async () => {
    const response = await request(app)
      .post('/api/v1/login')
      .send({ email: 'usuario@inexistente.com', password: 'senha123' });
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.error.message).toContain('Email ou senha inválidos');
  });

  it('rejeita requisições autenticadas sem token ou com token inválido', async () => {
    const missing = await request(app).get('/api/v1/beehive');
    const invalid = await request(app).get('/api/v1/beehive').set('Authorization', 'Bearer token_invalido');
    expect(missing.status).toBe(401);
    expect(missing.body.error.message).toContain('Token não fornecido');
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.message).toContain('Token inválido');
  });
});
