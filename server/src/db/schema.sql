CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS progreso (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  pregunta_id TEXT NOT NULL,
  box INT DEFAULT 1,
  last TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, pregunta_id)
);

CREATE TABLE IF NOT EXISTS intentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  edicion TEXT,
  nota_final FLOAT,
  aprobado BOOLEAN,
  tiempo_usado_seg INT
);

CREATE TABLE IF NOT EXISTS respuestas_intento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intento_id UUID REFERENCES intentos(id) ON DELETE CASCADE,
  pregunta_id TEXT,
  elegida TEXT,
  correcta TEXT,
  acierta BOOLEAN
);

CREATE TABLE IF NOT EXISTS sesiones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
