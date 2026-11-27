-- Migration: Add syllabus_pattern to notes and note_submissions
-- Created: 2026-11-27

-- 1. Add syllabus_pattern column to notes table
ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS syllabus_pattern TEXT DEFAULT NULL;

-- 2. Add syllabus_pattern column to note_submissions table
ALTER TABLE public.note_submissions
  ADD COLUMN IF NOT EXISTS syllabus_pattern TEXT DEFAULT NULL;

-- 3. Create index for performance
CREATE INDEX IF NOT EXISTS idx_notes_syllabus_pattern ON public.notes(syllabus_pattern);
CREATE INDEX IF NOT EXISTS idx_note_submissions_syllabus_pattern ON public.note_submissions(syllabus_pattern);

-- 4. Backfill existing Mumbai University notes with Rev-2019 ('C' Scheme)
UPDATE public.notes
SET syllabus_pattern = 'Rev-2019 (''C'' Scheme)'
WHERE (university ILIKE '%Mumbai%' OR university = 'MU')
  AND (syllabus_pattern IS NULL OR syllabus_pattern = '');
