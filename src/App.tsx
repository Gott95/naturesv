import { useState } from 'react';
import { LayoutDashboard, BookOpen, ClipboardList, History, Flag } from 'lucide-react';
import Dashboard from '@/views/Dashboard';
import Flashcards from '@/views/Flashcards';
import Simulacro from '@/views/Simulacro';
import Historial from '@/views/Historial';
import { useProgress } from '@/storage';

type Tab = 'inicio' | 'estudio' | 'simulacro' | 'historial';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'inicio', label: 'Inicio', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'estudio', label: 'Estudio', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'simulacro', label: 'Simulacro', icon: <ClipboardList className="w-4 h-4" /> },
  { id: 'historial', label: 'Historial', icon: <History className="w-4 h-4" /> },
];

export default function App() {
  const [data, setData] = useProgress();
  const [tab, setTab] = useState<Tab>('inicio');

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/70 via-white to-emerald-50/40">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-emerald-100">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-600 text-white shrink-0">
              <Flag className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-bold text-slate-800 leading-tight truncate">
                Naturalización El Salvador
              </p>
              <p className="text-xs text-slate-400 leading-tight">Preparación para el examen</p>
            </div>
          </div>
          <nav className="flex items-center gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {tab === 'inicio' && (
          <Dashboard
            data={data}
            onStartFlashcards={() => setTab('estudio')}
            onStartSimulacro={() => setTab('simulacro')}
          />
        )}
        {tab === 'estudio' && <Flashcards data={data} setData={setData} />}
        {tab === 'simulacro' && <Simulacro data={data} setData={setData} />}
        {tab === 'historial' && <Historial data={data} />}
      </main>

      <footer className="max-w-5xl mx-auto px-4 pb-8 text-center text-xs text-slate-400">
        Basado en la Guía de Conocimiento para la Naturalización · Edición Septiembre 2025 y Edición Anterior
      </footer>
    </div>
  );
}
