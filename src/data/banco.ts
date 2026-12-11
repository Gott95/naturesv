import type { BancoMaestro, Pregunta } from '@/types';

import raw from '@/data/banco_maestro_naturalizacion.json';

export const banco = raw as unknown as BancoMaestro;
export const preguntas: Pregunta[] = banco.preguntas;
export const reglas = banco.metadata.reglas_examen;

export const categorias = Array.from(new Set(preguntas.map((p) => p.categoria))).sort();

export function filterByEdicion(list: Pregunta[], edicion: string): Pregunta[] {
  if (edicion === 'ambas') return list.filter((p) => p.estado_edicion === 'Ambas ediciones');
  if (edicion === 'septiembre2025')
    return list.filter((p) => p.ediciones.includes('Septiembre 2025'));
  if (edicion === 'anterior') return list.filter((p) => p.ediciones.includes('Anterior'));
  return list;
}

export function filterByCategoria(list: Pregunta[], categoria: string): Pregunta[] {
  if (!categoria) return list;
  return list.filter((p) => p.categoria === categoria);
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface OpcionMultiple {
  pregunta: Pregunta;
  opciones: string[];
  correcta: string;
}

// Builds a multiple-choice question from an open question: the correct answer
// is one element (or the full answer) and distractors come from same-category peers.
export function buildOpcionMultiple(p: Pregunta, pool: Pregunta[]): OpcionMultiple {
  const correcta = p.elementos_respuesta[0] ?? p.respuesta;
  const peers = pool.filter((q) => q.id !== p.id && q.categoria === p.categoria);
  const distractors: string[] = [];
  const seen = new Set([correcta.toLowerCase()]);
  for (const peer of shuffle(peers)) {
    const cand = peer.elementos_respuesta[0] ?? peer.respuesta;
    if (!seen.has(cand.toLowerCase())) {
      seen.add(cand.toLowerCase());
      distractors.push(cand);
    }
    if (distractors.length === 3) break;
  }
  if (distractors.length < 3) {
    for (const peer of shuffle(pool)) {
      if (peer.id === p.id) continue;
      const cand = peer.elementos_respuesta[0] ?? peer.respuesta;
      if (!seen.has(cand.toLowerCase())) {
        seen.add(cand.toLowerCase());
        distractors.push(cand);
      }
      if (distractors.length === 3) break;
    }
  }
  return { pregunta: p, opciones: shuffle([correcta, ...distractors]), correcta };
}
