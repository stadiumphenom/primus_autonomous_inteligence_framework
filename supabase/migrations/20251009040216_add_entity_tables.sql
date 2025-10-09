/*
  # Add Entity Tables for Structured Data

  1. New Tables
    - `entities` - People, organizations, objects
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `entity_type` (text) - person, organization, vehicle, weapon, evidence
      - `name` (text)
      - `aliases` (text array)
      - `description` (text)
      - `metadata` (jsonb) - flexible data like age, occupation, etc
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `locations` - Places, addresses, coordinates
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `location_type` (text) - address, landmark, area, coordinates
      - `name` (text)
      - `address` (text)
      - `city` (text)
      - `state` (text)
      - `country` (text)
      - `coordinates` (text) - lat/long if available
      - `description` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `timeline_events` - Specific dated events
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `event_type` (text) - incident, sighting, report, discovery, contact
      - `event_date` (date)
      - `event_time` (time)
      - `time_precision` (text) - exact, approximate, unknown
      - `title` (text)
      - `description` (text)
      - `location_id` (uuid, foreign key to locations)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `relationships` - Connections between entities
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `entity_a_id` (uuid, foreign key to entities)
      - `entity_b_id` (uuid, foreign key to entities)
      - `relationship_type` (text) - family, friend, witness, suspect, victim, associate
      - `description` (text)
      - `confidence` (integer) - 0-100
      - `metadata` (jsonb)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Policies for authenticated users to manage their case data
*/

CREATE TABLE IF NOT EXISTS entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  entity_type text NOT NULL,
  name text NOT NULL,
  aliases text[] DEFAULT '{}',
  description text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  location_type text NOT NULL,
  name text NOT NULL,
  address text,
  city text,
  state text,
  country text,
  coordinates text,
  description text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS timeline_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  event_type text NOT NULL,
  event_date date,
  event_time time,
  time_precision text DEFAULT 'unknown',
  title text NOT NULL,
  description text,
  location_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  entity_a_id uuid REFERENCES entities(id) ON DELETE CASCADE NOT NULL,
  entity_b_id uuid REFERENCES entities(id) ON DELETE CASCADE NOT NULL,
  relationship_type text NOT NULL,
  description text,
  confidence integer DEFAULT 50 CHECK (confidence >= 0 AND confidence <= 100),
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE relationships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view entities in their cases"
  ON entities FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = entities.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert entities in their cases"
  ON entities FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = entities.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update entities in their cases"
  ON entities FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = entities.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = entities.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete entities in their cases"
  ON entities FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = entities.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view locations in their cases"
  ON locations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = locations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert locations in their cases"
  ON locations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = locations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update locations in their cases"
  ON locations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = locations.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = locations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete locations in their cases"
  ON locations FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = locations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view timeline events in their cases"
  ON timeline_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = timeline_events.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert timeline events in their cases"
  ON timeline_events FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = timeline_events.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update timeline events in their cases"
  ON timeline_events FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = timeline_events.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = timeline_events.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete timeline events in their cases"
  ON timeline_events FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = timeline_events.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view relationships in their cases"
  ON relationships FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = relationships.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert relationships in their cases"
  ON relationships FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = relationships.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update relationships in their cases"
  ON relationships FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = relationships.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = relationships.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete relationships in their cases"
  ON relationships FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = relationships.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_entities_case_id ON entities(case_id);
CREATE INDEX IF NOT EXISTS idx_entities_type ON entities(entity_type);
CREATE INDEX IF NOT EXISTS idx_locations_case_id ON locations(case_id);
CREATE INDEX IF NOT EXISTS idx_timeline_events_case_id ON timeline_events(case_id);
CREATE INDEX IF NOT EXISTS idx_timeline_events_date ON timeline_events(event_date);
CREATE INDEX IF NOT EXISTS idx_relationships_case_id ON relationships(case_id);
CREATE INDEX IF NOT EXISTS idx_relationships_entities ON relationships(entity_a_id, entity_b_id);
