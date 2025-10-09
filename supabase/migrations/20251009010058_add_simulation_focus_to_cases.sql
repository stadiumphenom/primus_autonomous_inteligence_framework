/*
  # Add simulation_focus field to cases table

  1. Changes
    - Add `simulation_focus` column to `cases` table
      - Type: text
      - Default: 'Determine what most likely happened and who was involved.'
      - Nullable: false
    
  2. Purpose
    - Enables Clue Mode in ROSE v5.0 simulation engine
    - Provides contextual focus for scenario generation
    - Guides the simulation towards specific investigative questions
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cases' AND column_name = 'simulation_focus'
  ) THEN
    ALTER TABLE cases ADD COLUMN simulation_focus text DEFAULT 'Determine what most likely happened and who was involved.' NOT NULL;
  END IF;
END $$;
