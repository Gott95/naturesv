import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, RotateCcw, Check, Repeat } from 'lucide-react';
import type { CardMap, FiltroEdicion } from '@/types';
import { ETIQUETAS_EDICION } from '@/types';
import { categorias, filterByCategoria, filterByEdicion, preguntas, shuffle } from '@/data/banco';
import type { ProgressData } from '@/storage';

interface Props {
  data: ProgressData;
  setData: React.Dispatch<React.SetStateAction<ProgressData>>;
}

const BOX_INTERVALS = [0, 1, 3, 7, 16]; // days until next review per box

function dueToday(box: number, last: string): boolean {
  if (box === 0) return true;
  const days = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
  return days >= (BOX_INTERVALS[Math.min(box, BOX_INTERVALS.length - 1)] ?? 0);
}

export default function Flashcards({ data, setData }: Props) {
  const [edicion, setEdicion] = useState<FiltroEdicion>('todas');
  const [categoria, setCategoria] = useState('');
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);

  const filtradas = useMemo(() => {
    let list = filterByEdicion(preguntas, edicion);
    list = filterByCategoria(list, categoria);
    if (soloPendientes) {
      list = list.filter((p) => {
        const st = data.cardMap[p.id];
        return !st || (st.box < 4 && dueToday(st.box, st.last));
      });
    }
    return list;
  }, [edicion, categoria, soloPendientes, data.cardMap]);

  const deck: string[] = useMemo(() => {
    if (order && order.every((id) => filtradas.some((p) => p.id === id))) {
      return order.filter((id) => filtradas.some((p) => p.id === id));
    }
    return filtradas.map((p) => p.id);
  }, [filtradas, order]);

  const actual = deck.length > 0 ? preguntas.find((p) => p.id === deck[Math.min(index, deck.length - 1)]) : undefined;
  const cardState = actual ? data.cardMap[actual.id] : undefined;

  const marcar = (sabida: boolean) => {
    if (!actual) return;
    setData((prev) => {
      const cur = prev.cardMap[actual.id] ?? { box: 0, last: new Date().toISOString() };
      const box = sabida ? Math.min(cur.box + 1, 4) : 0;
      return {
        ...prev,
        cardMap: { ...prev.cardMap, [actual.id]: { box, last: new Date().toISOString() } },
      };
    });
    setRevealed(false);
    setIndex((i) => Math.min(i + 1, deck.length - 1));
  };

  const reiniciar = () => {
    setOrder(shuffle(deck));
    setIndex(0);
    setRevealed(false);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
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
            onChange={(e) => {
              setEdicion(e.target.value as FiltroEdicion);
              setIndex(0);
              setOrder(null);
            }}
            className="w-full rounded-lg border-emerald-200 border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            {(Object.keys(ETIQUETAS_EDICION) as FiltroEdicion[]).map((k) => (
              <option key={k} value={k}>
                {ETIQUETAS_EDICION[k]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-40">
          <label className="text-xs font-semibold text-slate-500 block mb-1">Categoría</label>
          <select
            value={categoria}
            onChange={(e) => {
              setCategoria(e.target.value);
              setIndex(0);
              setOrder(null);
            }}
            className="w-full rounded-lg border-emerald-200 border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600 pb-2">
          <input
            type="checkbox"
            checked={soloPendientes}
            onChange={(e) => {
              setSoloPendientes(e.target.checked);
              setIndex(0);
              setOrder(null);
            }}
            className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-400"
          />
          Solo pendientes hoy
        </label>
        <button
          onClick={reiniciar}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 pb-2"
        >
          <RotateCcw className="w-4 h-4" /> Mezclar
        </button>
      </div>

      {deck.length === 0 || !actual ? (
        <div className="bg-white rounded-2xl border border-emerald-100 p-12 text-center shadow-sm">
          <Check className="w-12 h-12 mx-auto text-emerald-300 mb-3" />
          <p className="text-slate-600 font-medium">No hay tarjetas para esta selección.</p>
          <p className="text-sm text-slate-400 mt-1">Prueba con otros filtros.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>
              Tarjeta {Math.min(index + 1, deck.length)} de {deck.length}
            </span>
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
              style={{ width: `${((Math.min(index + 1, deck.length)) / deck.length) * 100}%` }}
            />
          </div>

          <div
            key={actual.id}
            className="bg-white rounded-3xl border border-emerald-100 shadow-md p-8 min-h-72 flex flex-col animate-fade-in"
          >
            <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">
              {actual.categoria}
            </span>
            <p className="text-lg md:text-xl font-semibold text-slate-800 mt-3 flex-1">
              {actual.pregunta}
            </p>
            {revealed ? (
              <div className="mt-6 bg-emerald-50 border border-emerald-100 rounded-xl p-4 animate-fade-in">
                <p className="text-slate-700">{actual.respuesta}</p>
                {actual.elementos_respuesta.length > 1 && (
                  <ul className="mt-2 list-disc list-inside text-sm text-slate-600 space-y-0.5">
                    {actual.elementos_respuesta.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <button
                onClick={() => setRevealed(true)}
                className="mt-6 inline-flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors self-start"
              >
                <Eye className="w-4 h-4" /> Mostrar respuesta
              </button>
            )}
          </div>

          {revealed && (
            <div className="flex gap-3 justify-center animate-fade-in">
              <button
                onClick={() => marcar(false)}
                className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 font-semibold px-6 py-2.5 rounded-xl hover:bg-amber-200 transition-colors border border-amber-200"
              >
                <Repeat className="w-4 h-4" /> Repasar
              </button>
              <button
                onClick={() => marcar(true)}
                className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors"
              >
                <Check className="w-4 h-4" /> La sé
              </button>
            </div>
          )}

          <div className="flex justify-between">
            <button
              onClick={() => {
                setIndex((i) => Math.max(i - 1, 0));
                setRevealed(false);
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
              }}
              disabled={index >= deck.length - 1}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 disabled:opacity-40 text-sm font-medium"
            >
              Siguiente <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
