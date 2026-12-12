import { useState } from 'react';
import { LayoutDashboard, BookOpen, ClipboardList, History, Flag, LogOut } from 'lucide-react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Dashboard from '@/views/Dashboard';
import Flashcards from '@/views/Flashcards';
import Simulacro from '@/views/Simulacro';
import Historial from '@/views/Historial';
import Login from '@/views/Login';
import Register from '@/views/Register';
import { useAuth } from '@/hooks/useAuth';

type Tab = 'inicio' | 'estudio' | 'simulacro' | 'historial';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'inicio', label: 'Inicio', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'estudio', label: 'Estudio', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'simulacro', label: 'Simulacro', icon: <ClipboardList className="w-4 h-4" /> },
  { id: 'historial', label: 'Historial', icon: <History className="w-4 h-4" /> },
];

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppShell() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('inicio');
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (tabId: Tab) => {
    const path = location.pathname;
    if (tabId === 'inicio') return path === '/' || path === '/inicio';
    return path === `/${tabId}`;
  };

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
          <div className="flex items-center gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTab(t.id);
                  navigate(t.id === 'inicio' ? '/' : `/${t.id}`);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(t.id)
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
            <button
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inicio" element={<Dashboard />} />
          <Route path="/estudio" element={<Flashcards />} />
          <Route path="/simulacro" element={<Simulacro />} />
          <Route path="/historial" element={<Historial />} />
        </Routes>
      </main>

      <footer className="max-w-5xl mx-auto px-4 pb-8 text-center text-xs text-slate-400">
        Basado en la Guía de Conocimiento para la Naturalización · Edición Septiembre 2025 y Edición Anterior
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Register />} />
        <Route path="/*" element={<RequireAuth><AppShell /></RequireAuth>} />
      </Routes>
    </BrowserRouter>
  );
}
