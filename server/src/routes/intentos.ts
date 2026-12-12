import { Router, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { pool } from '../db/pool';
import { z } from 'zod';

const router = Router();

const createSchema = z.object({
  edicion: z.string(),
  notaFinal: z.number(),
  aprobado: z.boolean(),
  tiempoUsadoSeg: z.number().int().nonnegative(),
  respuestas: z.array(
    z.object({
      preguntaId: z.string(),
      elegida: z.string(),
      correcta: z.string(),
      acierta: z.boolean(),
    })
  ),
});

function getUserIdFromReq(req: Request): string | null {
  const token = req.cookies?.access_token;
  if (!token) return null;
  
  const payload = verifyAccessToken(token);
  return payload ? payload.userId : null;
}

router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = getUserIdFromReq(req);
    if (!userId) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    const result = await pool.query(
      `SELECT id, fecha, edicion, nota_final, aprobado, tiempo_usado_seg
       FROM intentos
       WHERE user_id = $1
       ORDER BY fecha DESC`,
      [userId]
    );
    const intentos = result.rows.map((row) => ({
      id: row.id,
      fecha: row.fecha.toISOString(),
      edicion: row.edicion,
      notaFinal: row.nota_final,
      aprobado: row.aprobado,
      tiempoUsadoSeg: row.tiempo_usado_seg,
    }));
    res.json({ intentos });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? 'Error al obtener intentos' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  const client = await pool.connect();
  try {
    const { edicion, notaFinal, aprobado, tiempoUsadoSeg, respuestas } = createSchema.parse(req.body);
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO intentos (user_id, edicion, nota_final, aprobado, tiempo_usado_seg)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [userId, edicion, notaFinal, aprobado, tiempoUsadoSeg]
    );
    const intentoId = result.rows[0].id;
    for (const r of respuestas) {
      await client.query(
        `INSERT INTO respuestas_intento (intento_id, pregunta_id, elegida, correcta, acierta)
         VALUES ($1, $2, $3, $4, $5)`,
        [intentoId, r.preguntaId, r.elegida, r.correcta, r.acierta]
      );
    }
    await client.query('COMMIT');
    res.status(201).json({ ok: true, intentoId });
  } catch (err: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message ?? 'Error al guardar intento' });
  } finally {
    client.release();
  }
});

export default router;
