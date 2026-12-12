import { useEffect, useState, useRef } from 'react';
import {
  Volume2,
  PencilLine,
  CheckCircle2,
  XCircle,
  Award,
  RotateCcw,
  Mic,
  Pause,
  Play,
} from 'lucide-react';
import type { Pregunta } from '@/types';
import {
  buildOpcionMultiple,
  filterByEdicion,
  preguntas,
  reglas,
  shuffle,
  type OpcionMultiple,
} from '@/data/banco';
import { useProgress } from '@/hooks/useProgress';

type Estado = 'fase1' | 'fase2' | 'resultado';

function setup(incluirAnteriores: boolean): {
  edicion: string;
  generales: Pregunta[];
  himno: Pregunta;
  fase2: OpcionMultiple[];
} {
  const pool = filterByEdicion(preguntas, incluirAnteriores ? 'todas' : 'septiembre2025');
  const noHimno = pool.filter((p) => !p.es_himno);
  const himno = pool.find((p) => p.es_himno) ?? preguntas.find((p) => p.es_himno)!;
  return {
    edicion: incluirAnteriores ? 'Septiembre 2025 + Anterior' : 'Septiembre 2025',
    generales: shuffle(noHimno).slice(0, reglas.fase_1_entrevista_verbal.preguntas_generales),
    himno,
    fase2: shuffle(noHimno.filter((p) => p.id !== himno.id))
      .slice(0, reglas.fase_2_cuestionario_escrito.total_preguntas)
      .map((p) => buildOpcionMultiple(p, pool)),
  };
}

export default function Simulacro() {
  const { guardarIntento, loading } = useProgress();
  const [estado, setEstado] = useState<Estado>('fase1');
  const [incluirAnteriores, setIncluirAnteriores] = useState(false);
  const [setup_, setSetup] = useState(() => setup(false));

  const [verbalIdx, setVerbalIdx] = useState(0);
  const [fase1Result, setFase1Result] = useState<boolean[]>([]);
  const [himnoAbierto, setHimnoAbierto] = useState(false);

  const [f2Idx, setF2Idx] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const [finalizado, setFinalizado] = useState<any>(null);

  const totalSegundos = reglas.duracion_minutos * 60;
  const [restante, setRestante] = useState(totalSegundos);

  const [sinReloj, setSinReloj] = useState(false);
  const [pausado, setPausado] = useState(false);
  const cierreEjecutadoRef = useRef(false);

  const relojActivo = !sinReloj && !pausado && restante > 0;

  useEffect(() => {
    if (estado !== 'fase1' && estado !== 'fase2') return;
    if (!relojActivo) return;
    if (restante <= 0) {
      if (estado === 'fase2') {
        const f1v = reglas.fase_1_entrevista_verbal;
        const notaF1 =
          fase1Result.filter(Boolean).length * f1v.valor_pregunta_general +
          (himnoAbierto ? f1v.valor_himno_nacional : 0);
        const aciertos = setup_.fase2.filter((q) => respuestas[q.pregunta.id] === q.correcta).length;
        mostrarResultado(aciertos, notaF1, himnoAbierto, respuestas);
      } else {
        terminarFase1(himnoAbierto);
      }
      return;
    }
    const t = setTimeout(() => setRestante((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [restante, estado, sinReloj, pausado, himnoAbierto, respuestas]);

  if (loading) return null;

  const reiniciar = (incl: boolean = incluirAnteriores) => {
    setSetup(setup(incl));
    setVerbalIdx(0);
    setFase1Result([]);
    setHimnoAbierto(false);
    setF2Idx(0);
    setRespuestas({});
    setRestante(totalSegundos);
    setFinalizado(null);
    setEstado('fase1');
    setSinReloj(false);
    setPausado(false);
    cierreEjecutadoRef.current = false;
  };

  const sinProgreso =
    estado === 'resultado' ||
    (verbalIdx === 0 && f2Idx === 0 && fase1Result.length === 0 && Object.keys(respuestas).length === 0);

  const cambiarBanco = (incl: boolean) => {
    setIncluirAnteriores(incl);
    if (sinProgreso) reiniciar(incl);
  };

  const mostrarResultado = async (
    aciertosF2: number,
    notaF1: number,
    himnoAbiertoParam: boolean,
    todas: Record<string, string>
  ) => {
    if (cierreEjecutadoRef.current) return;
    cierreEjecutadoRef.current = true;
    const valorPreg = reglas.fase_2_cuestionario_escrito.valor_por_pregunta;
    const notaF2 = aciertosF2 * valorPreg;
    const notaFinal = Math.min(notaF1 + notaF2, 10);
    const f2 = setup_.fase2;
    const intento = {
      id: `${Date.now()}`,
      fecha: new Date().toISOString(),
      edicion: setup_.edicion,
      fase1_generales: setup_.generales.map((p, i) => ({ id: p.id, correcta: fase1Result[i] ?? false })),
      himno_valor: himnoAbiertoParam ? reglas.fase_1_entrevista_verbal.valor_himno_nacional : 0,
      nota_fase1: notaF1,
      respuestas_fase2: f2.map((q) => ({
        id: q.pregunta.id,
        elegida: todas[q.pregunta.id] ?? '—',
        correcta: q.correcta,
        acierta: todas[q.pregunta.id] === q.correcta,
      })),
      aciertos_fase2: aciertosF2,
      nota_fase2: notaF2,
      nota_final: notaFinal,
      aprobado: notaFinal >= reglas.nota_minima_aprobacion,
      tiempo_usado_seg: totalSegundos - restante,
    };

    await guardarIntento({
      edicion: setup_.edicion,
      notaFinal,
      aprobado: intento.aprobado,
      tiempoUsadoSeg: intento.tiempo_usado_seg,
      respuestas: intento.respuestas_fase2.map((r: any) => ({
        preguntaId: r.id,
        elegida: r.elegida,
        correcta: r.correcta,
        acierta: r.acierta,
      })),
    });

    setFinalizado(intento);
    setEstado('resultado');
  };

  const terminarFase1 = (cantoHimno: boolean) => {
    const f1 = reglas.fase_1_entrevista_verbal;
    const aciertos = fase1Result.filter(Boolean).length;
    const notaF1 = aciertos * f1.valor_pregunta_general + (cantoHimno ? f1.valor_himno_nacional : 0);
    if (notaF1 < f1.puntaje_minimo_aprobacion) {
      mostrarResultado(0, notaF1, cantoHimno, respuestas);
    } else {
      setEstado('fase2');
    }
  };

  const responderYAvanzar = (opcion: string) => {
    const q = setup_.fase2[f2Idx];
    const todas = { ...respuestas, [q.pregunta.id]: opcion };
    setRespuestas(todas);
    if (f2Idx < setup_.fase2.length - 1) {
      setF2Idx((i) => i + 1);
    } else {
      const aciertos = setup_.fase2.filter((q2) => todas[q2.pregunta.id] === q2.correcta).length;
      const f1 = reglas.fase_1_entrevista_verbal;
      const notaF1 =
        fase1Result.filter(Boolean).length * f1.valor_pregunta_general +
        (himnoAbierto ? f1.valor_himno_nacional : 0);
      mostrarResultado(aciertos, notaF1, himnoAbierto, todas);
    }
  };

  const valorPreg = reglas.fase_2_cuestionario_escrito.valor_por_pregunta;

  const f1 = reglas.fase_1_entrevista_verbal;
  const f2r = reglas.fase_2_cuestionario_escrito;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Simulacro Oficial</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Banco de preguntas: <span className="font-semibold text-emerald-700">{setup_.edicion}</span>
          </p>
        </div>
        {estado !== 'resultado' && (
          <div className="bg-white border border-emerald-200 rounded-xl px-4 py-2 shadow-sm flex items-center gap-3 flex-wrap">
            {!sinReloj && (
              <>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Tiempo restante</p>
                  <p className="text-xl font-bold text-emerald-700 tabular-nums">
                    {String(Math.floor(restante / 60)).padStart(2, '0')}:
                    {String(restante % 60).padStart(2, '0')}
                  </p>
                </div>
                <button
                  onClick={() => setPausado((p) => !p)}
                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-600 transition-colors"
                  title={pausado ? 'Reanudar' : 'Pausar'}
                >
                  {pausado ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              </>
            )}
            <button
              onClick={() => setSinReloj((s) => !s)}
              className="text-xs font-medium px-2 py-1 rounded border border-emerald-200 text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              {sinReloj ? 'Con cronómetro' : 'Modo tranquilo'}
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm font-semibold text-slate-700">Incluir preguntas de la Edición Anterior</p>
          <p className="text-xs text-slate-400 mt-0.5">
            Por defecto solo se usan las 100 preguntas vigentes de Septiembre 2025.
            {incluirAnteriores && ' Se suman las 50 preguntas exclusivas de la edición anterior.'}
          </p>
        </div>
        <button
          role="switch"
          aria-checked={incluirAnteriores}
          onClick={() => cambiarBanco(!incluirAnteriores)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
            incluirAnteriores ? 'bg-emerald-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              incluirAnteriores ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {estado === 'fase1' && (
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-md p-8">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-1">
            <Mic className="w-5 h-5" /> Fase 1: Entrevista verbal
          </div>
          <p className="text-sm text-slate-500 mb-6">
            {f1.preguntas_generales} preguntas de {f1.valor_pregunta_general} pts c/u + Himno Nacional
            de {f1.valor_himno_nacional} pts. Mínimo para pasar a la Fase 2: {f1.puntaje_minimo_aprobacion} pts.
          </p>

          {verbalIdx < setup_.generales.length ? (
            <div key={setup_.generales[verbalIdx].id} className="animate-fade-in">
              <p className="text-xs text-slate-400 font-medium mb-2">
                Pregunta {verbalIdx + 1} de {setup_.generales.length}
              </p>
              <p className="text-lg font-semibold text-slate-800 mb-4">
                {setup_.generales[verbalIdx].pregunta}
              </p>
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-sm text-slate-600 mb-6">
                <span className="font-semibold text-emerald-700">Respuesta esperada: </span>
                {setup_.generales[verbalIdx].respuesta}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setFase1Result((prev) => [...prev, false]);
                    setVerbalIdx((i) => i + 1);
                  }}
                  className="inline-flex items-center gap-2 bg-rose-100 text-rose-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-rose-200 transition-colors"
                >
                  <XCircle className="w-4 h-4" /> No la respondí bien
                </button>
                <button
                  onClick={() => {
                    setFase1Result((prev) => [...prev, true]);
                    setVerbalIdx((i) => i + 1);
                  }}
                  className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" /> La respondí bien
                </button>
              </div>
            </div>
          ) : (
            <div className="animate-fade-in">
              <p className="text-xs text-slate-400 font-medium mb-2">
                Última pregunta de la Fase 1 · Vale {f1.valor_himno_nacional} pts
              </p>
              <p className="text-lg font-semibold text-slate-800 mb-4">
                {setup_.himno.pregunta}
              </p>
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 mb-4">
                <p className="text-xs font-semibold text-amber-700 uppercase mb-2">
                  Canto / respuesta esperada
                </p>
                <p className="text-sm text-slate-600 whitespace-pre-line">{setup_.himno.respuesta}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setHimnoAbierto(false);
                    terminarFase1(false);
                  }}
                  className="inline-flex items-center gap-2 bg-rose-100 text-rose-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-rose-200 transition-colors"
                >
                  <XCircle className="w-4 h-4" /> No pude cantarlo
                </button>
                <button
                  onClick={() => {
                    setHimnoAbierto(true);
                    terminarFase1(true);
                  }}
                  className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors"
                >
                  <Volume2 className="w-4 h-4" /> Lo canté correctamente
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {estado === 'fase2' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm flex items-center gap-2 text-sm text-slate-600">
            <PencilLine className="w-4 h-4 text-emerald-600" />
            Fase 2: {f2r.total_preguntas} preguntas de opción múltiple · {valorPreg} pts c/u ·
            máximo {f2r.puntaje_maximo} pts
          </div>
          <div className="h-1.5 bg-emerald-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${((f2Idx + 1) / setup_.fase2.length) * 100}%` }}
            />
          </div>
          {(() => {
            const q = setup_.fase2[f2Idx];
            return (
              <div key={q.pregunta.id} className="bg-white rounded-3xl border border-emerald-100 shadow-md p-8 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">
                    {q.pregunta.categoria}
                  </span>
                  <span className="text-xs text-slate-400">
                    Pregunta {f2Idx + 1} de {setup_.fase2.length}
                  </span>
                </div>
                <p className="text-lg font-semibold text-slate-800 mb-6">{q.pregunta.pregunta}</p>
                <div className="space-y-2.5">
                  {q.opciones.map((op) => (
                    <button
                      key={op}
                      onClick={() => responderYAvanzar(op)}
                      className="w-full text-left rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 transition-colors"
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {estado === 'resultado' && finalizado && (
        <div className="space-y-6">
          <div
            className={`rounded-3xl p-8 text-white shadow-lg ${
              finalizado.aprobado
                ? 'bg-gradient-to-br from-emerald-500 to-green-600'
                : 'bg-gradient-to-br from-rose-500 to-red-600'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <Award className="w-8 h-8" />
              <h2 className="text-2xl font-bold">
                {finalizado.aprobado ? '¡Aprobado!' : 'No aprobado'}
              </h2>
            </div>
            <p className="text-4xl font-bold">
              {finalizado.nota_final.toFixed(1)} <span className="text-lg font-normal opacity-80">/ 10</span>
            </p>
            <p className="text-sm opacity-90 mt-1">
              Nota mínima para aprobar: {reglas.nota_minima_aprobacion} · Tiempo usado:{' '}
              {Math.floor(finalizado.tiempo_usado_seg / 60)} min
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
              <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-3">
                <Mic className="w-4 h-4 text-emerald-600" /> Fase 1: Entrevista verbal
              </h3>
              <p className="text-sm text-slate-600">
                {finalizado.fase1_generales.filter((g: any) => g.correcta).length} de{' '}
                {finalizado.fase1_generales.length} correctas · Himno:{' '}
                {finalizado.himno_valor > 0 ? 'cantado' : 'no cantado'}
              </p>
              <p className="text-xl font-bold text-emerald-700 mt-2">
                {finalizado.nota_fase1.toFixed(2)} pts
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
              <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-3">
                <PencilLine className="w-4 h-4 text-emerald-600" /> Fase 2: Cuestionario escrito
              </h3>
              <p className="text-sm text-slate-600">
                {finalizado.aciertos_fase2} de {finalizado.respuestas_fase2.length} correctas
              </p>
              <p className="text-xl font-bold text-emerald-700 mt-2">
                {finalizado.nota_fase2.toFixed(2)} pts
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Revisión de la Fase 2</h3>
            <ul className="space-y-3">
              {finalizado.respuestas_fase2.map((r: any, i: number) => {
                const p = preguntas.find((q) => q.id === r.id);
                return (
                  <li
                    key={r.id}
                    className={`rounded-xl border p-4 ${
                      r.acierta ? 'border-emerald-200 bg-emerald-50/50' : 'border-rose-200 bg-rose-50/50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {r.acierta ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                      )}
                      <div className="text-sm">
                        <p className="font-medium text-slate-800">
                          {i + 1}. {p?.pregunta}
                        </p>
                        {!r.acierta && (
                          <p className="text-slate-500 mt-1">
                            Tu respuesta: <span className="font-medium">{r.elegida}</span>
                          </p>
                        )}
                        {!r.acierta && (
                          <p className="text-emerald-700 mt-0.5 font-medium">
                            Correcta: {r.correcta}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex justify-center">
            <button
              onClick={() => reiniciar()}
              className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-emerald-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> Nuevo simulacro
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
