import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Target,
  CheckCircle2,
  XCircle,
  BookOpen,
  ClipboardList,
  TrendingUp,
} from 'lucide-react';
import { preguntas, categorias, filterByEdicion } from '@/data/banco';
import type { Pregunta, CardMap } from '@/types';
import { useProgress } from '@/hooks/useProgress';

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

export default function Dashboard() {
  const { cardMap, intentos, loading, error, sincronizar } = useProgress();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    let respondidas = 0;
    let aciertos = 0;
    for (const it of intentos) {
      for (const r of it.respuestas_fase2 ?? []) {
        respondidas++;
        if (r.acierta) aciertos++;
      }
      for (const g of it.fase1_generales ?? []) {
        respondidas++;
        if (g.correcta) aciertos++;
      }
    }
    const pct = respondidas > 0 ? Math.round((aciertos / respondidas) * 100) : 0;
    return { respondidas, aciertos, pct };
  }, [intentos]);

  const falladas = useMemo(() => {
    const counts = new Map<string, number>();
    const totals = new Map<string, number>();
    for (const it of intentos) {
      for (const r of it.respuestas_fase2 ?? []) {
        totals.set(r.id, (totals.get(r.id) ?? 0) + 1);
        if (!r.acierta) counts.set(r.id, (counts.get(r.id) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([id, fallos]) => ({
        p: preguntas.find((q) => q.id === id) as Pregunta,
        fallos,
        total: totals.get(id) ?? 0,
      }))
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

  const fechaLocal = (iso: string): string => new Date(iso).toLocaleDateString('sv-SE');
  const hoy = fechaLocal(new Date().toISOString());

  const preguntasVigentes = useMemo(() => filterByEdicion(preguntas, 'septiembre2025'), [preguntas]);

  const dominioVigentes = useMemo(() => {
    const total = preguntasVigentes.length;
    const aprendidas = preguntasVigentes.filter((p) => {
      const st = cardMap[p.id];
      return st ? st.box >= 3 : false;
    }).length;
    return total > 0 ? Math.round((aprendidas / total) * 100) : 0;
  }, [cardMap, preguntasVigentes]);

  const promedioReciente = useMemo(() => {
    const recientes = [...intentos].reverse().slice(0, 3);
    if (recientes.length === 0) return 0;
    const suma = recientes.reduce((a, it) => a + it.notaFinal, 0);
    return Math.round((suma / recientes.length) / 10 * 100);
  }, [intentos]);

  const readiness = useMemo(() => {
    if (intentos.length === 0) return dominioVigentes;
    return Math.round(dominioVigentes * 0.6 + promedioReciente * 0.4);
  }, [dominioVigentes, promedioReciente, intentos.length]);

  const fechasConActividad = useMemo(() => {
    const set = new Set<string>();
    for (const st of Object.values(cardMap)) set.add(fechaLocal(st.last));
    for (const it of intentos) set.add(fechaLocal(it.fecha));
    return set;
  }, [cardMap, intentos]);

  const racha = useMemo(() => {
    let conta = 0;
    let d = new Date();
    while (true) {
      const f = fechaLocal(d.toISOString());
      if (fechasConActividad.has(f)) {
        conta++;
        d = new Date(d);
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return conta;
  }, [fechasConActividad]);

  const tarjetasHoy = useMemo(() => {
    return Object.values(cardMap).filter((st) => fechaLocal(st.last) === hoy).length;
  }, [cardMap, hoy]);

  const dominioPorCategoria = useMemo(() => {
    const cats = [...new Set(preguntasVigentes.map((p) => p.categoria))].sort();
    return cats.map((cat) => {
      const totalCat = preguntasVigentes.filter((p) => p.categoria === cat).length;
      const dominadasCat = preguntasVigentes.filter((p) => p.categoria === cat && cardMap[p.id]?.box >= 3).length;
      return { cat, total: totalCat, dominadas: dominadasCat, pct: totalCat > 0 ? Math.round((dominadasCat / totalCat) * 100) : 0 };
    });
  }, [cardMap, preguntasVigentes]);

  if (loading) {
    return <div className="text-center py-12 text-slate-400">Cargando progreso...</div>;
  }

  const ultimo = intentos[intentos.length - 1];

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
          <span className="text-amber-600 flex-shrink-0">⚠</span>
          <div>
            <p className="text-sm font-medium text-amber-800">Error al sincronizar progreso</p>
            <p className="text-xs text-amber-700">{error}</p>
          </div>
          <button
            onClick={sincronizar}
            className="text-xs font-medium text-emerald-600 hover:underline ml-4 self-start"
          >
            Reintentar
          </button>
        </div>
      )}
      <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-3xl p-8 text-white shadow-lg">
        <h1 className="text-2xl md:text-3xl font-bold">Preparación para la Naturalización</h1>
        <p className="text-emerald-50 mt-2 max-w-2xl">
          Prueba de Conocimiento Histórico y Cultural de El Salvador. Estudia con tarjetas,
          practica con simulacros oficiales y sigue tu progreso.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={() => navigate('/estudio')}
            className="inline-flex items-center gap-2 bg-white text-emerald-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors"
          >
            <BookOpen className="w-4 h-4" /> Estudiar ahora
          </button>
          <button
            onClick={() => navigate('/simulacro')}
            className="inline-flex items-center gap-2 bg-emerald-700/40 border border-white/30 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-700/60 transition-colors"
          >
            <ClipboardList className="w-4 h-4" /> Simulacro oficial
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Nivel de preparación para el examen</p>
            <p className="text-3xl font-bold text-slate-800">{readiness}%</p>
          </div>
          <div className="w-full md:w-80">
            <div className="bg-emerald-100 rounded-full h-3 overflow-hidden mb-1">
              <div
                className={`h-full bg-emerald-600 transition-all duration-700`}
                style={{ width: `${Math.min(readiness, 100)}%` }}
              />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              {readiness < 40 ? 'En calentamiento — Sigue sumando tarjetas cada día' : readiness < 75 ? 'Buen avance — Ya dominas gran parte de la guía' : '¡Listo para el examen! — Tu nivel supera el mínimo oficial'}
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-3">
          Basado en dominio de preguntas vigentes (Septiembre 2025, box ≥ 3) y promedio de los últimos 3 simulacros.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Racha diaria</p>
          <p className="text-3xl font-bold text-slate-800">{racha} {racha === 1 ? 'día' : 'días'}</p>
          <p className="text-xs text-slate-400 mt-1">Días consecutivos con al menos una actividad registrada.</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Meta diaria: tarjetas hoy</p>
          <p className="text-3xl font-bold text-slate-800">{tarjetasHoy} / 10</p>
          <p className="text-xs text-slate-400 mt-1">Objetivo suave: 10 tarjetas al día.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm mb-6">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Dominio por tema</p>
        <div className="space-y-3">
          {dominioPorCategoria.map(({ cat, total, dominadas, pct }) => (
            <div key={cat} className="flex items-center gap-3">
              <button
                onClick={() => navigate(`/estudio?categoria=${encodeURIComponent(cat)}`)}
                className="flex-1 text-left text-sm font-medium text-slate-700 hover:text-emerald-700 transition-colors"
              >
                {cat}
              </button>
              <span className="text-xs text-slate-500 w-12 text-right">{dominadas}/{total}</span>
              <div className="flex-1 bg-emerald-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-emerald-700 w-12 text-right">{pct}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Flame className="w-5 h-5 text-orange-500" />}
          label="Racha diaria"
          value="0 días"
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
              ? `Último: ${ultimo.notaFinal.toFixed(1)} / 10 · ${ultimo.aprobado ? 'Aprobado' : 'Reprobado'}`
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
