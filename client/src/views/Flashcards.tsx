import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Eye, RotateCcw, Check, Repeat, SkipForward, SkipBack } from 'lucide-react';
import type { CardMap, FiltroEdicion, Pregunta } from '@/types';
import { ETIQUETAS_EDICION } from '@/types';
import { categorias, filterByCategoria, filterByEdicion, preguntas, shuffle } from '@/data/banco';
import { useProgress } from '@/hooks/useProgress';
import { useSearchParams } from 'react-router-dom';

const BOX_INTERVALS = [0, 1, 3, 7, 16];
const HIMNO_ID = 'NAT-024';

function dueToday(box: number, last: string): boolean {
  if (box === 0) return true;
  const days = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
  return days >= (BOX_INTERVALS[Math.min(box, BOX_INTERVALS.length - 1)] ?? 0);
}

function sesionKey(tamano: string, edicion: FiltroEdicion, categoria: string, puntosDebiles: boolean): string {
  return `${tamano}|${edicion}|${categoria}|${puntosDebiles}`;
}

type TamanoSesion = '15' | '30' | 'todas';

export default function Flashcards() {
  const { cardMap, loading, guardarProgreso, intentos } = useProgress();
  const [searchParams] = useSearchParams();

  const [edicion, setEdicion] = useState<FiltroEdicion>('septiembre2025');
  const [categoria, setCategoria] = useState(searchParams.get('categoria') ?? '');
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [puntosDebiles, setPuntosDebiles] = useState(false);
  const [tamanoSesion, setTamanoSesion] = useState<TamanoSesion>('15');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [sesionCompletada, setSesionCompletada] = useState(false);
  const [stats, setStats] = useState({ laSe: 0, repasar: 0 });
  const [modoHimnoVersos, setModoHimnoVersos] = useState(false);
  const [versoIndex, setVersoIndex] = useState(0);
  const [versosRevelados, setVersosRevelados] = useState(0);
  const claveSesionRef = useRef<string | null>(null);

  

  const idsPreguntasFalladas = useMemo(() => {
    const falladas = new Set<string>();
    for (const it of intentos) {
      for (const r of it.respuestas_fase2 ?? []) {
        if (!r.acierta) falladas.add(r.id);
      }
      for (const g of it.fase1_generales ?? []) {
        if (!g.correcta) falladas.add(g.id);
      }
    }
    return falladas;
  }, [intentos]);

  const idsFalladas = useMemo(() => searchParams.get('falladas')?.split(',').filter(Boolean) ?? [], []);

  const filtradas = useMemo(() => {
    let list = filterByEdicion(preguntas, edicion);
    if (idsFalladas.length > 0) {
      list = list.filter((p) => idsFalladas.includes(p.id));
    }
    list = filterByCategoria(list, categoria);
    if (soloPendientes) {
      list = list.filter((p) => {
        const st = cardMap[p.id];
        return !st || (st.box < 4 && dueToday(st.box, st.last));
      });
    }
    if (puntosDebiles) {
      list = list.filter((p) => {
        const st = cardMap[p.id];
        return !st || (st.box ?? 4) <= 1 || idsPreguntasFalladas.has(p.id);
      });
    }
    return list;
  }, [edicion, categoria, soloPendientes, puntosDebiles, cardMap, idsPreguntasFalladas, idsFalladas]);

  const idsFiltradas = useMemo(() => filtradas.map((p) => p.id), [filtradas]);

  useEffect(() => {
    const clave = sesionKey(tamanoSesion, edicion, categoria, puntosDebiles);
    if (claveSesionRef.current === clave && order) return;
    claveSesionRef.current = clave;
    setOrder(shuffle(idsFiltradas));
    setIndex(0);
    setSesionCompletada(false);
    setStats({ laSe: 0, repasar: 0 });
    setRevealed(false);
    setModoHimnoVersos(false);
    setVersoIndex(0);
    setVersosRevelados(0);
  }, [idsFiltradas, tamanoSesion, edicion, categoria, puntosDebiles, order]);

  const limite = tamanoSesion === 'todas' ? idsFiltradas.length : tamanoSesion === '30' ? 30 : 15;
  const deck: string[] = useMemo(() => order ? order.slice(0, limite) : [], [order, limite]);

  const actual = deck.length > 0 ? preguntas.find((p) => p.id === deck[Math.min(index, deck.length - 1)]) : undefined;
  const cardState = actual ? cardMap[actual.id] : undefined;
  const esHimno = actual?.id === HIMNO_ID;

  const bloqueoTeclado = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) return;
      if (sesionCompletada || !actual) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!revealed) {
          setRevealed(true);
          if (esHimno && !modoHimnoVersos) setModoHimnoVersos(true);
        } else if (esHimno && modoHimnoVersos) {
          setVersosRevelados((v) => Math.min(v + 1, versosTotales - 1));
        }
      }
      if (revealed && (e.key === '1' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        marcar(false);
      }
      if (revealed && (e.key === '2' || e.key === 'ArrowRight')) {
        e.preventDefault();
        marcar(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [actual, revealed, sesionCompletada, esHimno, modoHimnoVersos, versosRevelados]);

  const versosTotales = useMemo(() => {
    if (!actual?.respuesta) return 0;
    return actual.respuesta.split('\n\n').filter(Boolean).length;
  }, [actual]);

  const marcar = useCallback(async (sabida: boolean) => {
    if (!actual) return;
    const cur = cardMap[actual.id] ?? { box: 0, last: new Date().toISOString() };
    const box = sabida ? Math.min(cur.box + 1, 4) : 0;
    await guardarProgreso(actual.id, box);
    setStats((prev) => (sabida ? { laSe: prev.laSe + 1, repasar: prev.repasar } : { laSe: prev.laSe, repasar: prev.repasar + 1 }));
    setRevealed(false);
    if (esHimno && modoHimnoVersos) {
      setVersoIndex(0);
      setVersosRevelados(0);
      setModoHimnoVersos(false);
    }
    setIndex((i) => {
      const siguiente = i + 1;
      if (siguiente >= deck.length) {
        setSesionCompletada(true);
        return i;
      }
      return siguiente;
    });
  }, [actual, cardMap, guardarProgreso, esHimno, modoHimnoVersos, deck.length]);

  const reiniciarSesion = () => {
    const clave = sesionKey(tamanoSesion, edicion, categoria, puntosDebiles);
    claveSesionRef.current = clave;
    setOrder(shuffle(idsFiltradas));
    setIndex(0);
    setSesionCompletada(false);
    setStats({ laSe: 0, repasar: 0 });
    setRevealed(false);
    setModoHimnoVersos(false);
    setVersoIndex(0);
    setVersosRevelados(0);
  };

  const sesionHecha = sesionCompletada || deck.length === 0;

  const bloquesHimno = useMemo(() => {
    if (!actual?.respuesta) return [];
    return actual.respuesta.split('\n\n').filter(Boolean);
  }, [actual]);

  if (loading) return null;

  if (sesionHecha) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto py-10 text-center">
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-10 inline-block">
          <Check className="w-16 h-16 mx-auto text-emerald-500 mb-4" />
          <h2 className="text-2xl font-bold text-slate-800 mb-2">¡Sesión completada!</h2>
          <p className="text-slate-600 mb-6">
            Has repasado <span className="font-semibold">{deck.length}</span> tarjeta{deck.length !== 1 ? 's' : ''} en esta tanda.
          </p>
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
              <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wide mb-1">La sé</p>
              <p className="text-2xl font-bold text-emerald-700">{stats.laSe}</p>
            </div>
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
              <p className="text-xs text-amber-600 font-semibold uppercase tracking-wide mb-1">Repasar</p>
              <p className="text-2xl font-bold text-amber-700">{stats.repasar}</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={reiniciarSesion}
              className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-emerald-700 transition-colors"
            >
              <SkipForward className="w-4 h-4" /> Continuar con otras tarjetas
            </button>
            <button
              onClick={() => {
                setSesionCompletada(false);
                setIndex(0);
              }}
              className="inline-flex items-center gap-2 bg-white text-slate-600 font-semibold px-6 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <SkipBack className="w-4 h-4" /> Repetir esta tanda
            </button>
          </div>
        </div>
        <p className="text-sm text-slate-400">
          {' '}
          <a href="/inicio" className="text-emerald-600 hover:underline font-medium">
            Volver al Inicio
          </a>
        </p>
      </div>
    );
  }

  const totalPendientes = deck.length;
  const progresoSesion = Math.min(index + 1, totalPendientes);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {idsFalladas.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4 flex items-start gap-3">
          <span className="text-amber-600 flex-shrink-0">⚠</span>
          <div>
            <p className="text-sm font-medium text-amber-800">Modo repaso: preguntas falladas</p>
            <p className="text-xs text-amber-700">
              {idsFalladas.length} pregunta{idsFalladas.length !== 1 ? 's' : ''} seleccionadas para repasar.
            </p>
          </div>
        </div>
      )}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Modo Estudio con Tarjetas</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Repetición espaciada: marca "La sé" para avanzar la tarjeta o "Repasar" para volver a verla pronto.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-40">
          <label className="text-xs font-semibold text-slate-500 block mb-1">Edición</label>
          <select
            value={edicion}
            onChange={(e) => setEdicion(e.target.value as FiltroEdicion)}
            className="w-full rounded-lg border-emerald-200 border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            {(Object.keys(ETIQUETAS_EDICION) as FiltroEdicion[]).map((k) => (
              <option key={k} value={k}>{ETIQUETAS_EDICION[k]}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-40">
          <label className="text-xs font-semibold text-slate-500 block mb-1">Categoría</label>
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="w-full rounded-lg border-emerald-200 border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-40">
          <label className="text-xs font-semibold text-slate-500 block mb-1">Tamaño de sesión</label>
          <select
            value={tamanoSesion}
            onChange={(e) => setTamanoSesion(e.target.value as TamanoSesion)}
            className="w-full rounded-lg border-emerald-200 border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <option value="15">15 tarjetas</option>
            <option value="30">30 tarjetas</option>
            <option value="todas">Todas las filtradas</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600 pb-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={soloPendientes}
            onChange={(e) => setSoloPendientes(e.target.checked)}
            className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-400"
          />
          Solo pendientes hoy
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600 pb-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={puntosDebiles}
            onChange={(e) => setPuntosDebiles(e.target.checked)}
            className="rounded border-rose-300 text-rose-600 focus:ring-rose-400"
          />
          Puntos débiles (box ≤ 1 o falladas)
        </label>
        <button
          onClick={reiniciarSesion}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 pb-2"
        >
          <RotateCcw className="w-4 h-4" /> Nueva tanda aleatoria
        </button>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Tarjeta {progresoSesion} de {totalPendientes}</span>
        <span className="inline-flex items-center gap-1">
          Nivel:{' '}
          <span className="font-semibold text-emerald-700">
            {cardState ? ['Nuevo', 'Difícil', 'En aprendizaje', 'Casi dominada', 'Dominada'][cardState.box] : 'Nuevo'}
          </span>
        </span>
      </div>
      <div className="h-1.5 bg-emerald-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: (progresoSesion / totalPendientes) * 100 + '%' }}
        />
      </div>

        <div
          key={actual?.id}
          className="bg-white rounded-3xl border border-emerald-100 shadow-md p-8 min-h-[300px] flex flex-col animate-fade-in"
        >
        {esHimno && revealed && modoHimnoVersos && (
          <div className="mb-6 bg-amber-50 border border-amber-100 rounded-xl p-4">
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2 block">Modo práctica por versos — Himno Nacional</span>
            {bloquesHimno.map((bloque, bi) => (
              <div key={bi} className="mb-3">
                <p className="text-sm text-slate-700">{bi < versosRevelados ? bloque : '▯ ▯ ▯ ▯ ▯'}</p>
              </div>
            ))}
            {versosRevelados < bloquesHimno.length && (
              <button
                onClick={() => setVersosRevelados((v) => Math.min(v + 1, bloquesHimno.length - 1))}
                className="text-xs font-medium text-emerald-600 hover:underline flex items-center gap-1"
              >
                <Eye className="w-3 h-3" /> Revelar siguiente verso
              </button>
            )}
            {versosRevelados >= bloquesHimno.length && (
              <p className="text-xs font-medium text-emerald-600 mt-2">Verso completo revelado.</p>
            )}
          </div>
        )}
        {!revealed || (esHimno && !modoHimnoVersos) || (esHimno && modoHimnoVersos && versosRevelados < bloquesHimno.length) ? (
          <>
            <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wide block mb-1">
              {actual?.categoria}
            </span>
            <p className="text-lg md:text-xl font-semibold text-slate-800 mb-6 flex-1">{actual?.pregunta}</p>
            {!revealed && (
              <button
                onClick={() => {
                  setRevealed(true);
                  if (esHimno) setModoHimnoVersos(true);
                }}
                className="mt-6 inline-flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors self-start"
              >
                <Eye className="w-4 h-4" /> Mostrar respuesta
              </button>
            )}
          </>
        ) : (
          <div className="mt-6 bg-emerald-50 border border-emerald-100 rounded-xl p-4 animate-fade-in">
            <p className="text-slate-700">{actual?.respuesta}</p>
            {(actual?.elementos_respuesta ?? [])?.length > 1 && (
              <ul className="mt-2 list-disc list-inside text-sm text-slate-600 space-y-0.5">
                {(actual?.elementos_respuesta ?? []).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
            {esHimno && modoHimnoVersos && versosRevelados >= bloquesHimno.length && (
              <p className="text-xs font-medium text-emerald-600 mt-2">Verso completo revelado.</p>
            )}
          </div>
        )}

        {revealed && (
          <div className="flex gap-3 justify-center animate-fade-in mt-6">
            <button
              onClick={() => marcar(false)}
              className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 font-semibold px-6 py-2.5 rounded-xl hover:bg-amber-200 transition-colors border border-amber-200"
            >
              <Repeat className="w-4 h-4" /> Repasar (1)
            </button>
            <button
              onClick={() => marcar(true)}
              className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors"
            >
              <Check className="w-4 h-4" /> La sé (2)
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-between">
        <button
          onClick={() => {
            setIndex((i) => Math.max(i - 1, 0));
            setRevealed(false);
            setModoHimnoVersos(false);
            setVersosRevelados(0);
          }}
          disabled={index === 0}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 disabled:opacity-40 text-sm font-medium"
        >
          <ChevronLeft className="w-4 h-4" /> Anterior
        </button>
        <button
          onClick={() => {
            setIndex((i) => Math.min(i + 1, deck.length - 1));
            setRevealed(false);
            setModoHimnoVersos(false);
            setVersosRevelados(0);
          }}
          disabled={index >= deck.length - 1}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 disabled:opacity-40 text-sm font-medium"
        >
          Siguiente <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <p className="text-[10px] text-slate-400 text-center mt-4">
        Atajos: <span className="font-mono text-slate-300">Espacio/Enter</span> mostrar respuesta ·
        <span className="font-mono text-slate-300">1 / ←</span> repasar ·
        <span className="font-mono text-slate-300">2 / →</span> la sé
      </p>
    </div>
  );
}
