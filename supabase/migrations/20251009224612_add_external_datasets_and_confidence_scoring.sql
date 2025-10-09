/*
  # Add External Datasets and Confidence Scoring

  1. New Tables
    - `external_datasets` - Third-party data sources
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `dataset_type` (text) - census, crime_stats, weather, social_media, satellite, traffic, phone_records
      - `source_name` (text)
      - `source_url` (text)
      - `api_endpoint` (text)
      - `data_snapshot` (jsonb) - cached data
      - `last_synced` (timestamp)
      - `confidence_score` (integer) - 0-100
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `observer_confidence` - Track observer accuracy (MIST-inspired)
      - `id` (uuid, primary key)
      - `observer_name` (text)
      - `observer_type` (text) - psychic, analyst, witness, informant, expert
      - `total_cases` (integer)
      - `successful_cases` (integer)
      - `confidence_score` (decimal) - calculated success rate
      - `average_distance_error_miles` (decimal)
      - `specialization` (text) - terrain, missing_children, homicide, etc
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `synthetic_scenarios` - Generated edge-case simulations
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `scenario_type` (text) - worst_case, best_case, random_walk, grid_search, probability_field
      - `parameters` (jsonb)
      - `predicted_locations` (jsonb) - array of lat/long with probabilities
      - `confidence` (integer)
      - `generated_at` (timestamp)
      - `metadata` (jsonb)
    
    - `geospatial_probabilities` - Probability grid for search optimization
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `grid_size_miles` (decimal)
      - `center_lat` (decimal)
      - `center_lng` (decimal)
      - `probability_grid` (jsonb) - 2D array of probability values
      - `ranked_cells` (jsonb) - ordered list of high-probability cells
      - `computation_method` (text) - bayesian, weighted_distance, mist_inspired
      - `generated_at` (timestamp)
      - `metadata` (jsonb)

  2. Security
    - Enable RLS on all tables
    - Policies for authenticated users to manage their case data

  3. Indexes
    - Performance indexes on foreign keys and search fields
*/

CREATE TABLE IF NOT EXISTS external_datasets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  dataset_type text NOT NULL,
  source_name text NOT NULL,
  source_url text,
  api_endpoint text,
  data_snapshot jsonb DEFAULT '{}',
  last_synced timestamptz,
  confidence_score integer DEFAULT 50 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS observer_confidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  observer_name text UNIQUE NOT NULL,
  observer_type text NOT NULL,
  total_cases integer DEFAULT 0,
  successful_cases integer DEFAULT 0,
  confidence_score decimal(5,2) DEFAULT 0.00 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  average_distance_error_miles decimal(8,2) DEFAULT 0.00,
  specialization text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS synthetic_scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  scenario_type text NOT NULL,
  parameters jsonb DEFAULT '{}',
  predicted_locations jsonb DEFAULT '[]',
  confidence integer DEFAULT 50 CHECK (confidence >= 0 AND confidence <= 100),
  generated_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS geospatial_probabilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  grid_size_miles decimal(5,2) NOT NULL,
  center_lat decimal(10,7) NOT NULL,
  center_lng decimal(10,7) NOT NULL,
  probability_grid jsonb DEFAULT '[]',
  ranked_cells jsonb DEFAULT '[]',
  computation_method text DEFAULT 'weighted_distance',
  generated_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'
);

-- Enable RLS
ALTER TABLE external_datasets ENABLE ROW LEVEL SECURITY;
ALTER TABLE observer_confidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE synthetic_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE geospatial_probabilities ENABLE ROW LEVEL SECURITY;

-- External datasets policies
CREATE POLICY "Users can view external datasets in their cases"
  ON external_datasets FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = external_datasets.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert external datasets in their cases"
  ON external_datasets FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = external_datasets.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update external datasets in their cases"
  ON external_datasets FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = external_datasets.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = external_datasets.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete external datasets in their cases"
  ON external_datasets FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = external_datasets.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Observer confidence policies (public read for all authenticated users)
CREATE POLICY "All authenticated users can view observer confidence"
  ON observer_confidence FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only system can modify observer confidence"
  ON observer_confidence FOR INSERT
  TO authenticated
  WITH CHECK (false);

CREATE POLICY "Only system can update observer confidence"
  ON observer_confidence FOR UPDATE
  TO authenticated
  USING (false);

-- Synthetic scenarios policies
CREATE POLICY "Users can view synthetic scenarios in their cases"
  ON synthetic_scenarios FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = synthetic_scenarios.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert synthetic scenarios in their cases"
  ON synthetic_scenarios FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = synthetic_scenarios.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete synthetic scenarios in their cases"
  ON synthetic_scenarios FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = synthetic_scenarios.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Geospatial probabilities policies
CREATE POLICY "Users can view geospatial probabilities in their cases"
  ON geospatial_probabilities FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = geospatial_probabilities.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert geospatial probabilities in their cases"
  ON geospatial_probabilities FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = geospatial_probabilities.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete geospatial probabilities in their cases"
  ON geospatial_probabilities FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = geospatial_probabilities.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_external_datasets_case_id ON external_datasets(case_id);
CREATE INDEX IF NOT EXISTS idx_external_datasets_type ON external_datasets(dataset_type);
CREATE INDEX IF NOT EXISTS idx_observer_confidence_name ON observer_confidence(observer_name);
CREATE INDEX IF NOT EXISTS idx_observer_confidence_type ON observer_confidence(observer_type);
CREATE INDEX IF NOT EXISTS idx_synthetic_scenarios_case_id ON synthetic_scenarios(case_id);
CREATE INDEX IF NOT EXISTS idx_geospatial_probabilities_case_id ON geospatial_probabilities(case_id);
