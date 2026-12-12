import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, Award, Clock, CheckCircle2, XCircle, Mic, PencilLine, SkipForward } from 'lucide-react';
import { preguntas, reglas } from '@/data/banco';
import { useProgress } from '@/hooks/useProgress';

function fmtFecha(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('es-SV', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Historial() {
  const { intentos, loading } = useProgress();
  const [sel, setSel] = useState<string | null>(null);
  const [soloFalladas, setSoloFalladas] = useState(false);
  const navigate = useNavigate();

  const intentosOrdenados = useMemo(() => [...intentos].reverse(), [intentos]);
  const actual = intentosOrdenados.find((i) => i.id === sel) ?? intentosOrdenados[0];

  const resumen = useMemo(() => {
    if (intentosOrdenados.length === 0) return null;
    const notas = intentosOrdenados.map((i) => i.notaFinal);
    const promedio = notas.reduce((a, b) => a + b, 0) / notas.length;
    const mejor = Math.max(...notas);
    const aprobados = intentosOrdenados.filter((i) => i.aprobado).length;
    return { promedio, mejor, aprobados, total: intentosOrdenados.length };
  }, [intentosOrdenados]);

  if (loading) return null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Historial de Intentos</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Detalle de cada simulacro realizado y las respuestas falladas.
        </p>
      </div>

      {intentosOrdenados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-emerald-100 p-12 text-center shadow-sm">
          <History className="w-12 h-12 mx-auto text-emerald-200 mb-3" />
          <p className="text-slate-600 font-medium">Aún no has realizado ningún simulacro.</p>
          <p className="text-sm text-slate-400 mt-1">
            Ve a la pestaña "Simulacro" para comenzar tu primer intento.
          </p>
        </div>
      ) : (
        <>
          {resumen && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
                <p className="text-xs text-slate-400 font-medium">Intentos</p>
                <p className="text-xl font-bold text-slate-800">{resumen.total}</p>
              </div>
              <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
                <p className="text-xs text-slate-400 font-medium">Nota promedio</p>
                <p className="text-xl font-bold text-emerald-700">{resumen.promedio.toFixed(1)}</p>
              </div>
              <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
                <p className="text-xs text-slate-400 font-medium">Mejor nota</p>
                <p className="text-xl font-bold text-emerald-700">{resumen.mejor.toFixed(1)}</p>
              </div>
              <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
                <p className="text-xs text-slate-400 font-medium">Aprobados</p>
                <p className="text-xl font-bold text-slate-800">
                  {resumen.aprobados}/{resumen.total}
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm divide-y divide-emerald-50">
            {intentosOrdenados.map((it) => (
              <button
                key={it.id}
                onClick={() => setSel(it.id)}
                className={`w-full flex items-center justify-between gap-4 p-4 text-left hover:bg-emerald-50/50 transition-colors ${
                  actual?.id === it.id ? 'bg-emerald-50/70' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-xl shrink-0 ${
                      it.aprobado ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 text-sm">
                      Nota {it.notaFinal.toFixed(1)} / 10 ·{' '}
                      <span className={it.aprobado ? 'text-emerald-700' : 'text-rose-600'}>
                        {it.aprobado ? 'Aprobado' : 'Reprobado'}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {fmtFecha(it.fecha)} · {it.edicion}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 text-xs text-slate-500">
                  <p className="flex items-center gap-1 justify-end">
                    <Clock className="w-3.5 h-3.5" /> {Math.floor(it.tiempoUsadoSeg / 60)} min
                  </p>
                  <p>
                    Fase 2: {it.aciertos_fase2 ?? 0}/{it.respuestas_fase2?.length ?? 0}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {actual && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Respuestas falladas</span>
                <button
                  onClick={() => setSoloFalladas(false)}
                  className={`px-3 py-1 rounded text-xs font-medium border ${soloFalladas ? 'text-slate-600 bg-slate-50 border-slate-200' : 'text-emerald-700 bg-emerald-50 border-emerald-200'}`}
                >
                  Mostrar todas
                </button>
                <button
                  onClick={() => setSoloFalladas(true)}
                  className={`px-3 py-1 rounded text-xs font-medium border ${soloFalladas ? 'text-rose-700 bg-rose-50 border-rose-200' : 'text-slate-600 bg-slate-50 border-slate-200'}`}
                >
                  Solo falladas
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                    <Mic className="w-4 h-4 text-emerald-600" /> Fase 1
                  </h3>
                  <p className="text-sm text-slate-600">
                    {actual.fase1_generales?.filter((g: any) => g.correcta).length ?? 0} de{' '}
                    {actual.fase1_generales?.length ?? 0} correctas · Himno:{' '}
                    {(actual.himno_valor ?? 0) > 0 ? 'cantado' : 'no cantado'}
                  </p>
                  <p className="text-xl font-bold text-emerald-700 mt-1">
                    {actual.nota_fase1?.toFixed(2) ?? 0} / {reglas.fase_1_entrevista_verbal.puntaje_maximo} pts
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                    <PencilLine className="w-4 h-4 text-emerald-600" /> Fase 2
                  </h3>
                  <p className="text-sm text-slate-600">
                    {actual.aciertos_fase2 ?? 0} de {actual.respuestas_fase2?.length ?? 0} correctas
                  </p>
                  <p className="text-xl font-bold text-emerald-700 mt-1">
                    {actual.nota_fase2?.toFixed(2) ?? 0} / {reglas.fase_2_cuestionario_escrito.puntaje_maximo} pts
                  </p>
                </div>
              </div>

              {(() => {
                const ids = [
                  ...(actual.fase1_generales ?? []).filter((g: any) => !g.correcta).map((g: any) => g.id),
                  ...(actual.respuestas_fase2 ?? []).filter((r: any) => !r.acierta).map((r: any) => r.id),
                ];
                if (ids.length === 0) return null;
                return (
                  <button
                    onClick={() => navigate(`/estudio?falladas=${ids.join(',')}`)}
                    className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold px-4 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors mb-4"
                  >
                    <SkipForward className="w-4 h-4" /> Practicar estas preguntas falladas
                  </button>
                );
              })()}

              <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-4">Respuestas en este intento</h3>
                {(() => {
                  const todasFase1 = actual.fase1_generales ?? [];
                  const todasFase2 = actual.respuestas_fase2 ?? [];
                  const items = [
                    ...todasFase1.map((g) => ({ tipo: 'fase1' as const, item: g })),
                    ...todasFase2.map((r) => ({ tipo: 'fase2' as const, item: r })),
                  ];
                  const mostrar = soloFalladas
                    ? items.filter((it) => (it.tipo === 'fase1' ? !it.item.correcta : !it.item.acierta))
                    : items;
                  if (mostrar.length === 0)
                    return (
                      <p className="text-sm text-emerald-700 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" /> ¡Sin errores en este intento!
                      </p>
                    );
                  return (
                    <ul className="space-y-3">
                      {mostrar.map((it, i) => {
                        const p = preguntas.find((q) => q.id === it.item.id);
                        const correcta = it.tipo === 'fase1' ? it.item.correcta : it.item.acierta;
                        return (
                          <li
                            key={`${it.tipo}-${it.item.id}-${i}`}
                            className={`rounded-xl border p-4 text-sm ${
                              correcta ? 'border-emerald-200 bg-emerald-50/50' : 'border-rose-200 bg-rose-50/50'
                            }`}
                          >
                            <p className="font-medium text-slate-800 flex items-start gap-2">
                              {correcta ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                              )}
                              {p?.pregunta ?? it.item.id}
                            </p>
                            {!correcta && it.tipo === 'fase2' && (
                              <p className="text-slate-500 mt-1 ml-6">
                                Tu respuesta: <span className="font-medium">{it.item.elegida}</span>
                              </p>
                            )}
                            {!correcta && (
                              <p className="text-emerald-700 mt-0.5 ml-6 font-medium">
                                Correcta: {p?.respuesta || it.item.correcta}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  );
                })()}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
