/*
  # Split Entities into Specialized Tables

  1. New Tables
    - `people` - Human subjects
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `role` (text) - victim, suspect, witness, investigator, family, associate
      - `first_name` (text)
      - `last_name` (text)
      - `aliases` (text array)
      - `age` (integer)
      - `date_of_birth` (date)
      - `gender` (text)
      - `race_ethnicity` (text)
      - `height` (text)
      - `weight` (text)
      - `hair_color` (text)
      - `eye_color` (text)
      - `occupation` (text)
      - `phone` (text)
      - `email` (text)
      - `address_id` (uuid, foreign key to locations)
      - `last_seen_date` (date)
      - `last_seen_location_id` (uuid, foreign key to locations)
      - `notes` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `organizations` - Companies, agencies, groups
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `org_type` (text) - law_enforcement, business, nonprofit, gang, government
      - `name` (text)
      - `acronym` (text)
      - `phone` (text)
      - `email` (text)
      - `website` (text)
      - `address_id` (uuid, foreign key to locations)
      - `contact_person_id` (uuid, foreign key to people)
      - `notes` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `vehicles` - Cars, trucks, motorcycles
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `vehicle_type` (text) - car, truck, motorcycle, van, suv
      - `make` (text)
      - `model` (text)
      - `year` (integer)
      - `color` (text)
      - `license_plate` (text)
      - `state_registered` (text)
      - `vin` (text)
      - `owner_id` (uuid, foreign key to people)
      - `last_seen_date` (date)
      - `last_seen_location_id` (uuid, foreign key to locations)
      - `notes` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `evidence` - Physical items, documents, digital files
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `evidence_type` (text) - physical, document, digital, biological, weapon, clothing
      - `item_number` (text)
      - `description` (text)
      - `collected_date` (date)
      - `collected_by_id` (uuid, foreign key to people)
      - `collected_location_id` (uuid, foreign key to locations)
      - `chain_of_custody` (jsonb)
      - `lab_results` (text)
      - `storage_location` (text)
      - `notes` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `communications` - Phone calls, messages, emails
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `comm_type` (text) - phone_call, sms, email, social_media, letter
      - `from_person_id` (uuid, foreign key to people)
      - `to_person_id` (uuid, foreign key to people)
      - `comm_date` (date)
      - `comm_time` (time)
      - `duration_seconds` (integer)
      - `content` (text)
      - `transcription` (text)
      - `phone_number_from` (text)
      - `phone_number_to` (text)
      - `notes` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `financial_records` - Transactions, accounts
      - `id` (uuid, primary key)
      - `case_id` (uuid, foreign key)
      - `record_type` (text) - bank_transaction, credit_card, cash, wire_transfer, check
      - `person_id` (uuid, foreign key to people)
      - `transaction_date` (date)
      - `amount` (decimal)
      - `currency` (text)
      - `description` (text)
      - `account_number` (text)
      - `institution_name` (text)
      - `notes` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Policies for authenticated users to manage their case data

  3. Indexes
    - Foreign key indexes for performance
    - Search indexes on key fields
*/

CREATE TABLE IF NOT EXISTS people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL,
  first_name text NOT NULL,
  last_name text,
  aliases text[] DEFAULT '{}',
  age integer,
  date_of_birth date,
  gender text,
  race_ethnicity text,
  height text,
  weight text,
  hair_color text,
  eye_color text,
  occupation text,
  phone text,
  email text,
  address_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  last_seen_date date,
  last_seen_location_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  notes text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  org_type text NOT NULL,
  name text NOT NULL,
  acronym text,
  phone text,
  email text,
  website text,
  address_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  contact_person_id uuid REFERENCES people(id) ON DELETE SET NULL,
  notes text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  vehicle_type text NOT NULL,
  make text,
  model text,
  year integer,
  color text,
  license_plate text,
  state_registered text,
  vin text,
  owner_id uuid REFERENCES people(id) ON DELETE SET NULL,
  last_seen_date date,
  last_seen_location_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  notes text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  evidence_type text NOT NULL,
  item_number text,
  description text NOT NULL,
  collected_date date,
  collected_by_id uuid REFERENCES people(id) ON DELETE SET NULL,
  collected_location_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  chain_of_custody jsonb DEFAULT '[]',
  lab_results text,
  storage_location text,
  notes text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS communications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  comm_type text NOT NULL,
  from_person_id uuid REFERENCES people(id) ON DELETE SET NULL,
  to_person_id uuid REFERENCES people(id) ON DELETE SET NULL,
  comm_date date,
  comm_time time,
  duration_seconds integer,
  content text,
  transcription text,
  phone_number_from text,
  phone_number_to text,
  notes text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS financial_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  record_type text NOT NULL,
  person_id uuid REFERENCES people(id) ON DELETE SET NULL,
  transaction_date date,
  amount decimal(15,2),
  currency text DEFAULT 'USD',
  description text,
  account_number text,
  institution_name text,
  notes text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_records ENABLE ROW LEVEL SECURITY;

-- People policies
CREATE POLICY "Users can view people in their cases"
  ON people FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = people.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert people in their cases"
  ON people FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = people.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update people in their cases"
  ON people FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = people.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = people.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete people in their cases"
  ON people FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = people.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Organizations policies
CREATE POLICY "Users can view organizations in their cases"
  ON organizations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = organizations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert organizations in their cases"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = organizations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update organizations in their cases"
  ON organizations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = organizations.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = organizations.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete organizations in their cases"
  ON organizations FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = organizations.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Vehicles policies
CREATE POLICY "Users can view vehicles in their cases"
  ON vehicles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = vehicles.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert vehicles in their cases"
  ON vehicles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = vehicles.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update vehicles in their cases"
  ON vehicles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = vehicles.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = vehicles.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete vehicles in their cases"
  ON vehicles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = vehicles.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Evidence policies
CREATE POLICY "Users can view evidence in their cases"
  ON evidence FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = evidence.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert evidence in their cases"
  ON evidence FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = evidence.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update evidence in their cases"
  ON evidence FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = evidence.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = evidence.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete evidence in their cases"
  ON evidence FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = evidence.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Communications policies
CREATE POLICY "Users can view communications in their cases"
  ON communications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = communications.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert communications in their cases"
  ON communications FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = communications.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update communications in their cases"
  ON communications FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = communications.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = communications.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete communications in their cases"
  ON communications FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = communications.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Financial records policies
CREATE POLICY "Users can view financial records in their cases"
  ON financial_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = financial_records.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert financial records in their cases"
  ON financial_records FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = financial_records.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update financial records in their cases"
  ON financial_records FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = financial_records.case_id
      AND cases.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = financial_records.case_id
      AND cases.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete financial records in their cases"
  ON financial_records FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = financial_records.case_id
      AND cases.user_id = auth.uid()
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_people_case_id ON people(case_id);
CREATE INDEX IF NOT EXISTS idx_people_role ON people(role);
CREATE INDEX IF NOT EXISTS idx_people_name ON people(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_organizations_case_id ON organizations(case_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_case_id ON vehicles(case_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_license ON vehicles(license_plate);
CREATE INDEX IF NOT EXISTS idx_evidence_case_id ON evidence(case_id);
CREATE INDEX IF NOT EXISTS idx_evidence_type ON evidence(evidence_type);
CREATE INDEX IF NOT EXISTS idx_communications_case_id ON communications(case_id);
CREATE INDEX IF NOT EXISTS idx_communications_date ON communications(comm_date);
CREATE INDEX IF NOT EXISTS idx_financial_records_case_id ON financial_records(case_id);
CREATE INDEX IF NOT EXISTS idx_financial_records_date ON financial_records(transaction_date);
