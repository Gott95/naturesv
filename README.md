# naturesv
Preparación para la Naturalización Prueba de Conocimiento Histórico y Cultural de El Salvador. Estudia con tarjetas, practica con simulacros oficiales y sigue tu progreso.

App SPA (Vite + React 18 + TypeScript) con backend Express + PostgreSQL para preparación al examen de naturalización de El Salvador. Monorepo con npm workspaces. No hay tests ni CI configurados.

## Estructura de workspaces

- `client/` — frontend Vite + React 18 + TS (puerto 5173)
- `server/` — backend Express + TypeScript + pg + JWT (puerto 4000)
- `docker-compose.yml` — PostgreSQL 16 en contenedor (puerto 6000)
- `.env` — variables de entorno (no commitear)

## Comandos (ejecutar desde la raíz)

- `npm run dev` — solo frontend (Vite)
- `npm run server` — solo backend (tsx watch)
- `npm run dev:full` — frontend + backend con `concurrently`
- `npm run build` — build de producción del frontend a `client/dist/`
- `npm run preview` — preview local del build del frontend
- `npm run typecheck` — TypeScript del cliente (`tsconfig.app.json`)
- `npm run lint` — ESLint del cliente (puede fallar en Node < 18 por `structuredClone`)
- `npm run docker:up` — levanta PostgreSQL con Docker
- `npm run docker:down` — detiene PostgreSQL

## Comandos del servidor (desde `server/`)

- `npm run dev` — `tsx watch src/index.ts`
- `npx tsc --noEmit -p tsconfig.json` — typecheck del servidor

## Comandos de base de datos

- `docker compose up -d` — levanta PostgreSQL (con healthcheck)
- `docker compose down` — detiene
- El schema SQL (`server/src/db/schema.sql`) se aplica automáticamente al arrancar el servidor

## Endpoints API

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Registro de usuario (cookies httpOnly) |
| POST | `/api/auth/login` | Login (access_token + refresh_token en cookies httpOnly) |
| POST | `/api/auth/logout` | Cerrar sesión |
| GET | `/api/auth/me` | Usuario autenticado |
| POST | `/api/auth/refresh` | Renovar access token |
| GET | `/api/progreso` | CardMap del usuario |
| PUT | `/api/progreso` | Guardar estado de tarjeta (box, last) |
| GET | `/api/intentos` | Historial de intentos |
| POST | `/api/intentos` | Guardar intento del simulacro |
| GET | `/api/health` | Healthcheck |

Cookies: `access_token` (httpOnly, 15 min) y `refresh_token` (httpOnly, 7 días), `sameSite=lax`.

## Puntos de entrada

- `client/index.html` → `client/src/main.tsx` → `client/src/App.tsx`
- Rutas en `client/src/App.tsx`: `/login`, `/registro`, `/` (inicio), `/estudio`, `/simulacro`, `/historial` (requieren auth)
- Vistas: `client/src/views/` (`Dashboard.tsx`, `Flashcards.tsx`, `Simulacro.tsx`, `Historial.tsx`, `Login.tsx`, `Register.tsx`)
- Hooks: `client/src/hooks/useAuth.ts`, `client/src/hooks/useProgress.ts`
- API client: `client/src/api.ts` (fetch con `credentials: 'include'`, interceptor 401 → `/api/auth/refresh`)
- Banco de preguntas: `client/src/data/banco_maestro_naturalizacion.json` + `client/src/data/banco.ts`
- Backend entrypoint: `server/src/index.ts`
- Rutas backend: `server/src/routes/` (`auth.ts`, `progreso.ts`, `intentos.ts`)
- BD: `server/src/db/pool.ts` (pg Pool), `server/src/db/schema.sql` (DDL con TIMESTAMPTZ)

## Convenciones y gotchas

- Import alias: `@/` resuelve a `src/` dentro de `client/` (`tsconfig.app.json`, `vite.config.ts`).
- `isolatedModules: true` — usar `export type` para re-exportar tipos.
- `noUnusedLocals`/`noUnusedParameters` en `false`; `noFallthroughCasesInSwitch` en `true`.
- Auth: JWT en cookies httpOnly. El frontend envía `credentials: 'include'` en todas las llamadas a `/api/*`.
- Ante 401, `api.ts` intenta renovar con `/api/auth/refresh` antes de redirigir a `/login`.
- ESLint es flat config (`eslint.config.js` en raíz). Requiere Node ≥ 18 (`structuredClone`).
- `@supabase/supabase-js` instalado pero sin uso claro.
- `.env` en raíz con `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN`, `COOKIE_SECURE`.
- `client/.env` con `VITE_API_BASE=http://localhost:4000/api`.
- Tiempo en BD: `TIMESTAMPTZ` (UTC-6 para El Salvador).
- Artefactos ignorados: `node_modules`, `dist`, `.env`, `*.local`. No commitear `dist`.