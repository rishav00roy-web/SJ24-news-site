-- Corrections to two of SJ24's first stories (30 November 2026). Run after 0007.
-- Safe to run more than once.
--
-- 1. The DIPR Assam clip used for "Watch: the full closing ceremony..."
--    (YouTube vxJ3xx9HMqc) is a 21-second promo posted on 21 November, not a
--    recording of the ceremony. That story comes down. Editors can bring it
--    back as a draft (archived -> draft) with the real recording once one is
--    posted.
-- 2. The centenary news story cited the same clip as the "closing ceremony
--    broadcast". Its paragraph on who performed came from the programme
--    announced before the event, so it goes until a report from the evening
--    confirms it. The award's terms (Rs 10 lakh, a citation, every three
--    years) gain their source: PTI, via ThePrint.

update public.stories
set status = 'archived'
where slug = 'watch-bhupen-hazarika-centenary-closing-ceremony'
  and status = 'published';

update public.stories
set body = (
      select coalesce(jsonb_agg(p order by i), '[]'::jsonb)
      from jsonb_array_elements(body) with ordinality as e(p, i)
      where p->>'en' not like 'More than 1,000 artistes%'
    ),
    sources = $sj$[{"name": "Narendra Modi (YouTube): PM's speech at the closing ceremony", "url": "https://www.youtube.com/watch?v=gOpmP8UmVUA"}, {"name": "ThePrint (PTI): Assam govt to present 1st Bhupen Hazarika National Award to Usha Mangeshkar", "url": "https://theprint.in/india/assam-govt-to-present-1st-bhupen-hazarika-national-award-to-usha-mangeshkar-himanta/3079982/"}]$sj$::jsonb
where slug = 'bhupen-hazarika-centenary-concludes-in-delhi';
