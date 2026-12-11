# Project memory

## Product intent & audience

- Interactive study/prep web app for the El Salvador naturalization exam, built from `banco_maestro_naturalizacion.json` (question bank: 100 current questions "Septiembre 2025" + 50 exclusive older-edition questions = 150 total; 6 categories, two editions).
- Spanish-language UI. Audience: citizenship applicants preparing for the official exam.
- Four views: Dashboard, Flashcard Study (spaced repetition), Official Mock Exam, Attempt History.

## Brand personality & voice

- Clean, calm, encouraging study companion; formal but friendly Spanish copy.
- Patriotic-adjacent tone (civic exam) without heavy government styling.

## Visual design & UX direction

- Palette: light green and white tones; clean, spacious layouts.
- Lucide React icons; `@/` path alias for modules.
- Dashboard metrics cards: daily streak, cumulative accuracy %, bank mastery %, attempt count, most-failed questions panel.
- Flashcards: 5-level spaced repetition (Nuevo → Dominada), "La sé" / "Repasar" actions, filters by category, edition, and due-today; shuffle button.
- Mock exam: two-phase flow with timer, full answer review at completion.
- History: per-attempt list with score, time used, phase results, and failed-answer detail.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript + Tailwind CSS; no extra UI/icon packages beyond lucide-react.
- All persistence in localStorage, with a storage layer structured for later Supabase migration.
- Mock exam rules mirror the JSON metadata:
  - Fase 1 (verbal): 4 questions × 0.25 pts + Himno Nacional 3.00 pts; min 3.5 pts to pass.
  - Fase 2 (written): 20 multiple-choice × 0.30 pts; 60-minute timer.
  - Final score over 10; pass mark 7.0.
- Mock exam edition selection: defaults to the current "Septiembre 2025" bank (100 questions incl. Himno Nacional). A toggle "Incluir preguntas de la Edición Anterior" expands the bank to 150; label indicates which bank is active. Toggling before answering restarts immediately; mid-attempt toggles apply on the next attempt to avoid interruption.
- Spaced repetition tracked per-card in localStorage.

## Open questions & assumptions

- Question bank assumed to include category, edition, and hymn lyrics data; exact schema per `banco_maestro_naturalizacion.json`.
- Supabase integration is planned but not implemented; auth/user identity TBD (no auth currently — data is device-local).
- Scoring/grading edge cases (e.g., partial phase failure behavior) follow metadata defaults; may need user confirmation.