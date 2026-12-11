import { useEffect, useState } from 'react';
import type { CardMap, Intento } from '@/types';

export interface DailyStat {
  date: string;
  aciertos: number;
  total: number;
}

export interface ProgressData {
  cardMap: CardMap;
  intentos: Intento[];
  daily: DailyStat[];
}

const KEY = 'nat-sv-progress-v1';

const EMPTY: ProgressData = { cardMap: {}, intentos: [], daily: [] };

export function loadProgress(): ProgressData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    return {
      cardMap: parsed.cardMap ?? {},
      intentos: parsed.intentos ?? [],
      daily: parsed.daily ?? [],
    };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(data: ProgressData) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function useProgress() {
  const [data, setData] = useState<ProgressData>(loadProgress);

  useEffect(() => {
    saveProgress(data);
  }, [data]);

  return [data, setData] as const;
}
