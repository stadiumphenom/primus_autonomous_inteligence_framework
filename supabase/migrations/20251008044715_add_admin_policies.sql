/*
  # Add Admin Policies

  1. Overview
    - Adds admin role support to the PRIMUS database
    - Admins can access all cases and related data across all users
    - Uses app_metadata to identify admin users

  2. Changes
    - Creates permissive admin policies for all tables
    - Admin policies check for 'admin' role in JWT app_metadata
    - Existing user policies remain unchanged

  3. Security
    - Admin role must be set in auth.users.raw_app_metadata
    - Only Supabase admins can modify app_metadata
    - Admin policies are permissive (allow all operations)
*/

-- Admin policies for cases
CREATE POLICY "Admins can view all cases"
  ON cases FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can insert all cases"
  ON cases FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can update all cases"
  ON cases FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin')
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can delete all cases"
  ON cases FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

-- Admin policies for resources
CREATE POLICY "Admins can view all resources"
  ON resources FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can insert all resources"
  ON resources FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can update all resources"
  ON resources FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin')
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can delete all resources"
  ON resources FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

-- Admin policies for notes
CREATE POLICY "Admins can view all notes"
  ON notes FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can insert all notes"
  ON notes FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can update all notes"
  ON notes FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin')
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can delete all notes"
  ON notes FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

-- Admin policies for simulations
CREATE POLICY "Admins can view all simulations"
  ON simulations FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can insert all simulations"
  ON simulations FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can update all simulations"
  ON simulations FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin')
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can delete all simulations"
  ON simulations FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

-- Admin policies for persons
CREATE POLICY "Admins can view all persons"
  ON persons FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can insert all persons"
  ON persons FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can update all persons"
  ON persons FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin')
  WITH CHECK ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can delete all persons"
  ON persons FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'role' = 'admin');
