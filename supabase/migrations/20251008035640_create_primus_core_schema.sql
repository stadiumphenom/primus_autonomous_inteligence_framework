/*
  # PRIMUS Core Database Schema

  ## Overview
  Creates the foundational database structure for PRIMUS intelligence framework:
  - Case management and tracking
  - Resource cataloging (APIs, datasets, URLs)
  - Notes and insights logging
  - Simulation results storage
  - Anonymized entity tracking

  ## Tables Created

  ### cases
  - `id` (uuid, primary key)
  - `title` (text) - Case title or research topic
  - `description` (text) - Detailed case description
  - `status` (text) - 'active', 'archived', 'completed'
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `user_id` (uuid) - Links to auth.users
  - `metadata` (jsonb) - Flexible storage for tags, priority, etc.

  ### resources
  - `id` (uuid, primary key)
  - `case_id` (uuid, foreign key to cases)
  - `type` (text) - 'api', 'url', 'dataset', 'rss', 'document'
  - `source` (text) - URL or identifier
  - `title` (text) - Resource name
  - `content` (jsonb) - Extracted or fetched data
  - `metadata` (jsonb) - Headers, fetch date, status codes
  - `created_at` (timestamptz)

  ### notes
  - `id` (uuid, primary key)
  - `case_id` (uuid, foreign key to cases)
  - `content` (text) - Note content or insight
  - `type` (text) - 'insight', 'lead', 'observation', 'simulation_result'
  - `tags` (text[]) - Searchable tags
  - `created_at` (timestamptz)
  - `metadata` (jsonb) - Additional context

  ### simulations
  - `id` (uuid, primary key)
  - `case_id` (uuid, foreign key to cases)
  - `run_count` (integer) - Number of simulation iterations
  - `outcomes` (jsonb) - Array of top 5 predicted scenarios with confidence scores
  - `parameters` (jsonb) - Input parameters used
  - `created_at` (timestamptz)
  - `duration_ms` (integer) - Execution time

  ### persons
  - `id` (uuid, primary key)
  - `case_id` (uuid, foreign key to cases)
  - `role` (text) - Anonymized role or entity type
  - `attributes` (jsonb) - Non-identifying characteristics
  - `created_at` (timestamptz)

  ## Security
  - RLS enabled on all tables
  - Users can only access their own cases and related data
  - Authenticated access required

  ## Notes
  - All tables use UUID primary keys
  - JSONB fields provide flexibility for evolving data needs
  - Timestamps track creation/updates automatically
*/

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Cases table
CREATE TABLE IF NOT EXISTS cases (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  description text DEFAULT '',
  status text DEFAULT 'active' CHECK (status IN ('active', 'archived', 'completed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Resources table
CREATE TABLE IF NOT EXISTS resources (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('api', 'url', 'dataset', 'rss', 'document')),
  source text NOT NULL,
  title text NOT NULL,
  content jsonb DEFAULT '{}'::jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Notes table
CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  type text DEFAULT 'observation' CHECK (type IN ('insight', 'lead', 'observation', 'simulation_result')),
  tags text[] DEFAULT ARRAY[]::text[],
  created_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Simulations table
CREATE TABLE IF NOT EXISTS simulations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  run_count integer DEFAULT 10000,
  outcomes jsonb NOT NULL,
  parameters jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  duration_ms integer DEFAULT 0
);

-- Persons table (anonymized)
CREATE TABLE IF NOT EXISTS persons (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL,
  attributes jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE persons ENABLE ROW LEVEL SECURITY;

-- RLS Policies for cases
CREATE POLICY "Users can view own cases"
  ON cases FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cases"
  ON cases FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cases"
  ON cases FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own cases"
  ON cases FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for resources
CREATE POLICY "Users can view resources for own cases"
  ON resources FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = resources.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert resources for own cases"
  ON resources FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = resources.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update resources for own cases"
  ON resources FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = resources.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = resources.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete resources for own cases"
  ON resources FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = resources.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- RLS Policies for notes
CREATE POLICY "Users can view notes for own cases"
  ON notes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = notes.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert notes for own cases"
  ON notes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = notes.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update notes for own cases"
  ON notes FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = notes.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = notes.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete notes for own cases"
  ON notes FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = notes.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- RLS Policies for simulations
CREATE POLICY "Users can view simulations for own cases"
  ON simulations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = simulations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert simulations for own cases"
  ON simulations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = simulations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update simulations for own cases"
  ON simulations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = simulations.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = simulations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete simulations for own cases"
  ON simulations FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = simulations.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- RLS Policies for persons
CREATE POLICY "Users can view persons for own cases"
  ON persons FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = persons.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert persons for own cases"
  ON persons FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = persons.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update persons for own cases"
  ON persons FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = persons.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = persons.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete persons for own cases"
  ON persons FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = persons.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cases_user_id ON cases(user_id);
CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_resources_case_id ON resources(case_id);
CREATE INDEX IF NOT EXISTS idx_notes_case_id ON notes(case_id);
CREATE INDEX IF NOT EXISTS idx_simulations_case_id ON simulations(case_id);
CREATE INDEX IF NOT EXISTS idx_persons_case_id ON persons(case_id);

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for cases table
DROP TRIGGER IF EXISTS update_cases_updated_at ON cases;
CREATE TRIGGER update_cases_updated_at
  BEFORE UPDATE ON cases
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
