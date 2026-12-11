import { useMemo } from 'react';
import {
  Flame,
  Target,
  CheckCircle2,
  XCircle,
  BookOpen,
  ClipboardList,
  TrendingUp,
} from 'lucide-react';
import type { ProgressData } from '@/storage';
import { preguntas } from '@/data/banco';
import type { Pregunta } from '@/types';

interface Props {
  data: ProgressData;
  onStartFlashcards: () => void;
  onStartSimulacro: () => void;
}

function StatCard({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${tone} mb-3`}>
        {icon}
      </div>
      <p className="text-sm text-slate-500 font-medium">{label}</p>
      <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard({ data, onStartFlashcards, onStartSimulacro }: Props) {
  const { cardMap, intentos } = data;

  const stats = useMemo(() => {
    let respondidas = 0;
    let aciertos = 0;
    for (const it of intentos) {
      for (const r of it.respuestas_fase2) {
        respondidas++;
        if (r.acierta) aciertos++;
      }
      for (const g of it.fase1_generales) {
        respondidas++;
        if (g.correcta) aciertos++;
      }
    }
    const pct = respondidas > 0 ? Math.round((aciertos / respondidas) * 100) : 0;
    return { respondidas, aciertos, pct };
  }, [intentos]);

  const streak = useMemo(() => {
    const days = new Set(data.daily.filter((d) => d.total > 0).map((d) => d.date));
    let s = 0;
    const d = new Date();
    for (;;) {
      const key = d.toISOString().slice(0, 10);
      if (days.has(key)) {
        s++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return s;
  }, [data.daily]);

  const falladas = useMemo(() => {
    const counts = new Map<string, number>();
    const totals = new Map<string, number>();
    for (const it of intentos) {
      for (const r of it.respuestas_fase2) {
        totals.set(r.id, (totals.get(r.id) ?? 0) + 1);
        if (!r.acierta) counts.set(r.id, (counts.get(r.id) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([id, fallos]) => ({ p: preguntas.find((q) => q.id === id) as Pregunta, fallos, total: totals.get(id) ?? 0 }))
      .filter((x) => x.p && x.fallos > 0)
      .sort((a, b) => b.fallos / b.total - a.fallos / a.total || b.fallos - a.fallos)
      .slice(0, 5);
  }, [intentos]);

  const dominio = useMemo(() => {
    const total = preguntas.length;
    const aprendidas = Object.values(cardMap).filter((c) => c.box >= 4).length;
    const enEstudio = Object.keys(cardMap).length;
    return { total, aprendidas, enEstudio, pct: Math.round((aprendidas / total) * 100) };
  }, [cardMap]);

  const ultimo = intentos[intentos.length - 1];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-3xl p-8 text-white shadow-lg">
        <h1 className="text-2xl md:text-3xl font-bold">Preparación para la Naturalización</h1>
        <p className="text-emerald-50 mt-2 max-w-2xl">
          Prueba de Conocimiento Histórico y Cultural de El Salvador. Estudia con tarjetas,
          practica con simulacros oficiales y sigue tu progreso.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={onStartFlashcards}
            className="inline-flex items-center gap-2 bg-white text-emerald-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors"
          >
            <BookOpen className="w-4 h-4" /> Estudiar ahora
          </button>
          <button
            onClick={onStartSimulacro}
            className="inline-flex items-center gap-2 bg-emerald-700/40 border border-white/30 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-700/60 transition-colors"
          >
            <ClipboardList className="w-4 h-4" /> Simulacro oficial
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Flame className="w-5 h-5 text-orange-500" />}
          label="Racha diaria"
          value={`${streak} ${streak === 1 ? 'día' : 'días'}`}
          sub="Estudia cada día para mantenerla"
          tone="bg-orange-50"
        />
        <StatCard
          icon={<Target className="w-5 h-5 text-emerald-600" />}
          label="Porcentaje de acierto"
          value={`${stats.pct}%`}
          sub={`${stats.aciertos} de ${stats.respondidas} respuestas`}
          tone="bg-emerald-50"
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5 text-sky-600" />}
          label="Dominio del banco"
          value={`${dominio.pct}%`}
          sub={`${dominio.aprendidas} de ${dominio.total} tarjetas dominadas`}
          tone="bg-sky-50"
        />
        <StatCard
          icon={<ClipboardList className="w-5 h-5 text-green-700" />}
          label="Intentos de simulacro"
          value={String(intentos.length)}
          sub={
            ultimo
              ? `Último: ${ultimo.nota_final.toFixed(1)} / 10 · ${ultimo.aprobado ? 'Aprobado' : 'Reprobado'}`
              : 'Aún sin intentos'
          }
          tone="bg-green-50"
        />
      </div>

      <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-400" /> Preguntas más falladas
          </h2>
          {falladas.length === 0 && (
            <span className="text-sm text-slate-400">Completa un simulacro para verlas</span>
          )}
        </div>
        {falladas.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-200" />
            Todavía no hay errores registrados. ¡Realiza tu primer simulacro!
          </div>
        ) : (
          <ul className="space-y-3">
            {falladas.map(({ p, fallos, total }) => (
              <li
                key={p.id}
                className="flex items-start justify-between gap-4 bg-red-50/60 border border-red-100 rounded-xl p-4"
              >
                <div>
                  <p className="font-medium text-slate-800 text-sm">{p.pregunta}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {p.categoria} · Fallada {fallos} de {total} veces
                  </p>
                  <p className="text-xs text-emerald-700 mt-1 font-medium">✔ {p.respuesta}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
