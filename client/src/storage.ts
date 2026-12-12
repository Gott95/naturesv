export interface DailyStat {
  date: string;
  aciertos: number;
  total: number;
}

export interface ProgressData {
  cardMap: Record<string, { box: number; last: string }>;
  intentos: any[];
  daily: DailyStat[];
}
