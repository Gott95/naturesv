import { Router, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { pool } from '../db/pool';
import { z } from 'zod';

const router = Router();

const upsertSchema = z.object({
  preguntaId: z.string(),
  box: z.number().int().min(0),
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.access_token;
    if (!token) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    
    const payload = verifyAccessToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Token inválido o expirado' });
    }
    const result = await pool.query(
      'SELECT pregunta_id, box, last FROM progreso WHERE user_id = $1',
      [payload.userId]
    );
    const cardMap: Record<string, { box: number; last: string }> = {};
    for (const row of result.rows) {
      cardMap[row.pregunta_id] = { box: row.box, last: row.last.toISOString() };
    }
    res.json({ cardMap });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? 'Error al obtener progreso' });
  }
});

router.put('/', async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.access_token;
    if (!token) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    
    const payload = verifyAccessToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Token inválido o expirado' });
    }
    const { preguntaId, box } = upsertSchema.parse(req.body);
    await pool.query(
      `INSERT INTO progreso (user_id, pregunta_id, box, last)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id, pregunta_id)
       DO UPDATE SET box = $3, last = NOW()`,
      [payload.userId, preguntaId, box]
    );
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? 'Error al guardar progreso' });
  }
});

export default router;
