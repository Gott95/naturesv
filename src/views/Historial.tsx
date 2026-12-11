import { useMemo, useState } from 'react';
import { History, Award, Clock, CheckCircle2, XCircle, Mic, PencilLine } from 'lucide-react';
import type { Intento } from '@/types';
import type { ProgressData } from '@/storage';
import { preguntas, reglas } from '@/data/banco';

interface Props {
  data: ProgressData;
}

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

export default function Historial({ data }: Props) {
  const [sel, setSel] = useState<string | null>(null);

  const intentos = useMemo(() => [...data.intentos].reverse(), [data.intentos]);
  const actual = intentos.find((i) => i.id === sel) ?? intentos[0];

  const resumen = useMemo(() => {
    if (intentos.length === 0) return null;
    const notas = intentos.map((i) => i.nota_final);
    const promedio = notas.reduce((a, b) => a + b, 0) / notas.length;
    const mejor = Math.max(...notas);
    const aprobados = intentos.filter((i) => i.aprobado).length;
    return { promedio, mejor, aprobados, total: intentos.length };
  }, [intentos]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Historial de Intentos</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Detalle de cada simulacro realizado y las respuestas falladas.
        </p>
      </div>

      {intentos.length === 0 ? (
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
            {intentos.map((it) => (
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
                      Nota {it.nota_final.toFixed(1)} / 10 ·{' '}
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
                    <Clock className="w-3.5 h-3.5" /> {Math.floor(it.tiempo_usado_seg / 60)} min
                  </p>
                  <p>
                    Fase 2: {it.aciertos_fase2}/{it.respuestas_fase2.length}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {actual && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                    <Mic className="w-4 h-4 text-emerald-600" /> Fase 1
                  </h3>
                  <p className="text-sm text-slate-600">
                    {actual.fase1_generales.filter((g) => g.correcta).length} de{' '}
                    {actual.fase1_generales.length} correctas · Himno:{' '}
                    {actual.himno_valor > 0 ? 'cantado' : 'no cantado'}
                  </p>
                  <p className="text-xl font-bold text-emerald-700 mt-1">
                    {actual.nota_fase1.toFixed(2)} / {reglas.fase_1_entrevista_verbal.puntaje_maximo} pts
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                    <PencilLine className="w-4 h-4 text-emerald-600" /> Fase 2
                  </h3>
                  <p className="text-sm text-slate-600">
                    {actual.aciertos_fase2} de {actual.respuestas_fase2.length} correctas
                  </p>
                  <p className="text-xl font-bold text-emerald-700 mt-1">
                    {actual.nota_fase2.toFixed(2)} / {reglas.fase_2_cuestionario_escrito.puntaje_maximo} pts
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-4">Respuestas falladas en este intento</h3>
                {(() => {
                  const falladas = actual.respuestas_fase2.filter((r) => !r.acierta);
                  const genFalladas = actual.fase1_generales.filter((g) => !g.correcta);
                  if (falladas.length === 0 && genFalladas.length === 0)
                    return (
                      <p className="text-sm text-emerald-700 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" /> ¡Sin errores en este intento!
                      </p>
                    );
                  return (
                    <ul className="space-y-3">
                      {genFalladas.map((g, i) => {
                        const p = preguntas.find((q) => q.id === g.id);
                        return (
                          <li key={`v-${i}`} className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 text-sm">
                            <p className="font-medium text-slate-800 flex items-start gap-2">
                              <XCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                              {p?.pregunta ?? g.id}
                            </p>
                            <p className="text-emerald-700 mt-1 font-medium ml-6">
                              Correcta: {p?.respuesta}
                            </p>
                          </li>
                        );
                      })}
                      {falladas.map((r) => {
                        const p = preguntas.find((q) => q.id === r.id);
                        return (
                          <li key={r.id} className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 text-sm">
                            <p className="font-medium text-slate-800 flex items-start gap-2">
                              <XCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                              {p?.pregunta}
                            </p>
                            <p className="text-slate-500 mt-1 ml-6">
                              Tu respuesta: <span className="font-medium">{r.elegida}</span>
                            </p>
                            <p className="text-emerald-700 mt-0.5 ml-6 font-medium">
                              Correcta: {r.correcta}
                            </p>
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
