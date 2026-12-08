-- BioLab Interactive — PostgreSQL / Supabase Database Schema
-- Designed for STEM For Tomorrow 2026
-- Supports anonymous local usage by default and optional authenticated persistence when Supabase is configured.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Core catalog of virtual laboratory experiments
CREATE TABLE IF NOT EXISTS public.experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Biochemistry', 'Molecular Biology', 'Genetics', 'Biotechnology')),
  description TEXT NOT NULL,
  experiment_type TEXT NOT NULL CHECK (experiment_type IN ('dna-fingerprinting', 'pcr', 'enzyme-kinetics')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Saved experimental runs and computed parameters/results
CREATE TABLE IF NOT EXISTS public.experiment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id UUID NOT NULL REFERENCES public.experiments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  session_title TEXT NOT NULL,
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  results JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_experiment_sessions_user_id ON public.experiment_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_experiment_sessions_experiment_id ON public.experiment_sessions(experiment_id);
CREATE INDEX IF NOT EXISTS idx_experiment_sessions_created_at ON public.experiment_sessions(created_at DESC);

-- 3. Structured scientific learning modules
CREATE TABLE IF NOT EXISTS public.learning_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subject TEXT NOT NULL CHECK (subject IN ('Biochemistry', 'Molecular Biology', 'Genetics')),
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  learning_objectives TEXT[] NOT NULL DEFAULT '{}',
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Foundational', 'Intermediate', 'Advanced')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_modules_subject ON public.learning_modules(subject);

-- 4. Student module completion and assessment tracking
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.learning_modules(id) ON DELETE CASCADE,
  completion_status TEXT NOT NULL DEFAULT 'in_progress' CHECK (completion_status IN ('not_started', 'in_progress', 'completed')),
  quiz_score INTEGER CHECK (quiz_score >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id ON public.learning_progress(user_id);

-- Row Level Security (RLS)
ALTER TABLE public.experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;

-- Public read access to non-sensitive educational catalog tables
CREATE POLICY "Public read experiments"
  ON public.experiments FOR SELECT
  USING (true);

CREATE POLICY "Public read learning_modules"
  ON public.learning_modules FOR SELECT
  USING (true);

-- Strict user isolation on saved experiment sessions & learning progress
CREATE POLICY "Users can view own experiment sessions"
  ON public.experiment_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own experiment sessions"
  ON public.experiment_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own experiment sessions"
  ON public.experiment_sessions FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own learning progress"
  ON public.learning_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can upsert own learning progress"
  ON public.learning_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
