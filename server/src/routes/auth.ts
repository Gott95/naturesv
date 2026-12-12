import { Router, Request, Response } from 'express';
import { pool } from '../db/pool';
import { hashPassword, comparePassword } from '../utils/hash';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  verifyAccessToken,
  type TokenPayload,
} from '../utils/jwt';
import { z } from 'zod';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function setAuthCookies(res: Response, payload: TokenPayload): string {
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  const domain = process.env.COOKIE_DOMAIN || undefined;
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = isProd ? 'none' : 'lax';

  res.cookie('access_token', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    domain,
    maxAge: 15 * 60 * 1000,
    path: '/',
  });

  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    domain,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

    return accessToken;
}

function clearAuthCookies(res: Response) {
  const domain = process.env.COOKIE_DOMAIN || undefined;
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = isProd ? 'none' : 'lax';
  res.clearCookie('access_token', { path: '/', domain, httpOnly: true, secure: isProd, sameSite });
  res.clearCookie('refresh_token', { path: '/', domain, httpOnly: true, secure: isProd, sameSite });
}

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = registerSchema.parse(req.body);
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'El correo ya está registrado' });
    }
    const passwordHash = hashPassword(password);
    const result = await pool.query(
      'INSERT INTO users (email, password, name) VALUES ($1, $2, $3) RETURNING id, email, name, created_at',
      [email, passwordHash, name ?? null]
    );
    const user = result.rows[0];
    const accessToken = setAuthCookies(res, { userId: user.id, email: user.email });
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await pool.query(
      'INSERT INTO sesiones (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, accessToken, expiresAt]
    );
    res.status(201).json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (err: any) {
    res.status(400).json({ error: err.message ?? 'Error al registrar' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const result = await pool.query('SELECT id, email, password, name FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    const user = result.rows[0];
    const valid = comparePassword(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    const accessToken = setAuthCookies(res, { userId: user.id, email: user.email });
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await pool.query(
      'INSERT INTO sesiones (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, accessToken, expiresAt]
    );
    res.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (err: any) {
    res.status(400).json({ error: err.message ?? 'Error al iniciar sesión' });
  }
});

router.post('/logout', async (req: Request, res: Response) => {
  const token = req.cookies?.access_token;
  if (token) {
    try {
      await pool.query('DELETE FROM sesiones WHERE token = $1', [token]);
    } catch {
      // ignore
    }
  }
  clearAuthCookies(res);
  res.json({ ok: true });
});

router.get('/me', async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.access_token;
    if (!token) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    const payload = verifyAccessToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Token inválido o expirado' });
    }
    const result = await pool.query('SELECT id, email, name, created_at FROM users WHERE id = $1', [payload.userId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ user: result.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? 'Error al obtener usuario' });
  }
});

router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      return res.status(401).json({ error: 'No hay refresh token' });
    }
    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return res.status(401).json({ error: 'Refresh token inválido' });
    }
    setAuthCookies(res, { userId: payload.userId, email: payload.email });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(401).json({ error: err.message ?? 'Error al renovar token' });
  }
});

export default router;
