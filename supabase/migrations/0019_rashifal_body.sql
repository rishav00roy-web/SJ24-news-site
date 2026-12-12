-- The whole day's Rashifal as pasted by the desk (header, 12 signs, note).
-- The site picks the signs out of it; signs[] keeps the parsed texts.
alter table public.rashifal add column if not exists body text;
