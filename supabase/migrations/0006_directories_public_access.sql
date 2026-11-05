-- Fix RLS policies for public directories
-- Allow anonymous users to read lawyers, judges, and law firms

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "lawyers_public_read" ON public.lawyers;
DROP POLICY IF EXISTS "judges_public_read" ON public.judges;
DROP POLICY IF EXISTS "law_firms_public_read" ON public.law_firms;

-- Create public read policies for directories
CREATE POLICY "lawyers_public_read" ON public.lawyers
  FOR SELECT
  USING (status = 'active');

CREATE POLICY "judges_public_read" ON public.judges
  FOR SELECT
  USING (status = 'active');

CREATE POLICY "law_firms_public_read" ON public.law_firms
  FOR SELECT
  USING (status = 'active');
