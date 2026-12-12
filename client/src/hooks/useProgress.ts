import { useState, useEffect, useCallback } from 'react';
import { request } from '../api';
import type { Pregunta } from '../types';

export interface CardState {
  box: number;
  last: string;
}

export interface IntentoResumen {
  id: string;
  fecha: string;
  edicion: string;
  notaFinal: number;
  aprobado: boolean;
  tiempoUsadoSeg: number;
  nota_fase1?: number;
  nota_fase2?: number;
  himno_valor?: number;
  aciertos_fase2?: number;
  respuestas_fase2?: { id: string; elegida: string; correcta: string; acierta: boolean }[];
  fase1_generales?: { id: string; correcta: boolean }[];
}

export interface DailyStat {
  date: string;
  aciertos: number;
  total: number;
}

export interface UseProgressResult {
  cardMap: Record<string, CardState>;
  intentos: IntentoResumen[];
  daily: DailyStat[];
  loading: boolean;
  error: string | null;
  guardarProgreso: (preguntaId: string, box: number) => Promise<void>;
  guardarIntento: (payload: {
    edicion: string;
    notaFinal: number;
    aprobado: boolean;
    tiempoUsadoSeg: number;
    respuestas: { preguntaId: string; elegida: string; correcta: string; acierta: boolean }[];
  }) => Promise<void>;
  sincronizar: () => Promise<void>;
}

export function useProgress(): UseProgressResult {
  const [cardMap, setCardMap] = useState<Record<string, CardState>>({});
  const [intentos, setIntentos] = useState<IntentoResumen[]>([]);
  const [daily, setDaily] = useState<DailyStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sincronizar = useCallback(async () => {
    try {
      const [prog, ints] = await Promise.all([
        request('/progreso'),
        request('/intentos'),
      ]);
      setCardMap(prog.cardMap || {});
      setIntentos(ints.intentos || []);
      setDaily([]);
    } catch (err: any) {
      setCardMap({});
      setIntentos([]);
      setDaily([]);
      setError(err.message ?? 'No se pudo sincronizar el progreso');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    sincronizar();
  }, [sincronizar]);

  const guardarProgreso = useCallback(async (preguntaId: string, box: number) => {
    await request('/progreso', {
      method: 'PUT',
      body: JSON.stringify({ preguntaId, box }),
    });
    setCardMap((prev) => ({ ...prev, [preguntaId]: { box, last: new Date().toISOString() } }));
  }, []);

  const guardarIntento = useCallback(async (payload: {
    edicion: string;
    notaFinal: number;
    aprobado: boolean;
    tiempoUsadoSeg: number;
    respuestas: { preguntaId: string; elegida: string; correcta: string; acierta: boolean }[];
  }) => {
    const data = await request('/intentos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setIntentos((prev) => [
      { id: data.intentoId, fecha: new Date().toISOString(), edicion: payload.edicion, notaFinal: payload.notaFinal, aprobado: payload.aprobado, tiempoUsadoSeg: payload.tiempoUsadoSeg },
      ...prev,
    ]);
  }, []);

  return { cardMap, intentos, daily, loading, error, guardarProgreso, guardarIntento, sincronizar };
}

export type { Pregunta };
