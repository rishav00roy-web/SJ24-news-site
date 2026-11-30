-- Story photos. Run after 0008. Safe to run more than once.
--
-- One photo per story, as {"src", "alt": {"en", "as"}, "caption": {"en", "as"},
-- "credit", "creditUrl", "focus"}. Someone else's photo is only used with its
-- credit, so the database refuses a photo without an https link, a
-- description and a credit. Changing a photo doesn't mark a story "Updated".

alter table public.stories
  add column if not exists photo jsonb
  constraint stories_photo_shape check (
    photo is null or (
      jsonb_typeof(photo) = 'object'
      and photo->>'src' like 'https://%'
      and coalesce(photo->'alt'->>'en', '') <> ''
      and coalesce(btrim(photo->>'credit'), '') <> ''
    )
  );

-- Logged-out readers may read it (0006 lists the columns they can see).
grant select (photo) on public.stories to anon;

-- Photos for the first stories: free-to-use photos from Wikimedia Commons,
-- each credited with its author and licence. Only fills stories with none yet.
update public.stories s
set photo = v.photo
from (values
  ($sj$doloo-greenfield-airport-approved$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Silchar_airport_front-arrival-terminal.jpg/1280px-Silchar_airport_front-arrival-terminal.jpg", "alt": {"en": "The front of the arrival terminal at Silchar airport", "as": "শিলচৰ বিমানবন্দৰৰ আগমন টাৰ্মিনেলৰ সন্মুখভাগ"}, "caption": {"en": "Silchar's existing airport at Kumbhirgram (file photo)", "as": "কুম্ভীৰগ্ৰামত থকা শিলচৰৰ বৰ্তমানৰ বিমানবন্দৰ (ফাইল ফটো)"}, "credit": "KEmel49 / Wikimedia Commons, CC BY-SA 4.0", "creditUrl": "https://commons.wikimedia.org/wiki/File:Silchar_airport_front-arrival-terminal.jpg"}$sj$::jsonb),
  ($sj$bhupen-hazarika-centenary-concludes-in-delhi$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/The_100th_birth_anniversary_of_Dr._Bhupen_Hazarika_was_celebrated_at_his_Samadhi_Kshetra_in_Guwahati_%2847582%29.jpg/1280px-The_100th_birth_anniversary_of_Dr._Bhupen_Hazarika_was_celebrated_at_his_Samadhi_Kshetra_in_Guwahati_%2847582%29.jpg", "alt": {"en": "Posters of Bhupen Hazarika under an evening sky at his Samadhi Kshetra in Guwahati", "as": "গুৱাহাটীৰ সমাধি ক্ষেত্ৰত সন্ধিয়াৰ আকাশৰ তলত ভূপেন হাজৰিকাৰ পোষ্টাৰ"}, "caption": {"en": "His Samadhi Kshetra in Guwahati during celebrations of his 100th birth anniversary (file photo)", "as": "জন্মৰ ১০০ বছৰ উদযাপনৰ সময়ত গুৱাহাটীত তেওঁৰ সমাধি ক্ষেত্ৰ (ফাইল ফটো)"}, "credit": "পাপৰি বৰা / Wikimedia Commons, CC BY-SA 4.0", "creditUrl": "https://commons.wikimedia.org/wiki/File:The_100th_birth_anniversary_of_Dr._Bhupen_Hazarika_was_celebrated_at_his_Samadhi_Kshetra_in_Guwahati_(47582).jpg", "focus": "bottom"}$sj$::jsonb),
  ($sj$assam-cabinet-ayushman-asom-free-college-admission$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Assam_Legislative_Assembly_complex_with_New_Assembly_Hall.jpg/1280px-Assam_Legislative_Assembly_complex_with_New_Assembly_Hall.jpg", "alt": {"en": "The Assam Legislative Assembly complex in Dispur, with the new Assembly hall", "as": "নতুন বিধানসভা ভৱনৰ সৈতে দিছপুৰৰ অসম বিধানসভা চৌহদ"}, "caption": {"en": "The Assam Legislative Assembly complex in Dispur, Guwahati (file photo)", "as": "গুৱাহাটীৰ দিছপুৰত অসম বিধানসভা চৌহদ (ফাইল ফটো)"}, "credit": "GeoEvan / Wikimedia Commons, CC BY 4.0", "creditUrl": "https://commons.wikimedia.org/wiki/File:Assam_Legislative_Assembly_complex_with_New_Assembly_Hall.jpg"}$sj$::jsonb),
  ($sj$trai-mobile-network-test-tinsukia-guwahati-rail-route$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/New-Tinsukia_Railway_Station.jpg/1280px-New-Tinsukia_Railway_Station.jpg", "alt": {"en": "New Tinsukia railway station", "as": "নিউ তিনিচুকীয়া ৰেলৱে ষ্টেচন"}, "caption": {"en": "New Tinsukia railway station (file photo)", "as": "নিউ তিনিচুকীয়া ৰেলৱে ষ্টেচন (ফাইল ফটো)"}, "credit": "Rajeev248 / Wikimedia Commons, CC BY-SA 3.0", "creditUrl": "https://commons.wikimedia.org/wiki/File:New-Tinsukia_Railway_Station.jpg"}$sj$::jsonb),
  ($sj$assam-cabinet-six-new-municipal-boards$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Majuli_-_The_largest_river_island.jpg/1280px-Majuli_-_The_largest_river_island.jpg", "alt": {"en": "A view of Majuli, the river island in the Brahmaputra", "as": "ব্ৰহ্মপুত্ৰৰ নদীদ্বীপ মাজুলীৰ এটা দৃশ্য"}, "caption": {"en": "Majuli, the river island in the Brahmaputra (file photo)", "as": "ব্ৰহ্মপুত্ৰৰ নদীদ্বীপ মাজুলী (ফাইল ফটো)"}, "credit": "Udit Kapoor / Wikimedia Commons, CC BY-SA 4.0", "creditUrl": "https://commons.wikimedia.org/wiki/File:Majuli_-_The_largest_river_island.jpg"}$sj$::jsonb),
  ($sj$ayushman-asom-card-explained$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/GMCH_Assam.jpg/1280px-GMCH_Assam.jpg", "alt": {"en": "Gauhati Medical College and Hospital", "as": "গুৱাহাটী চিকিৎসা মহাবিদ্যালয় আৰু চিকিৎসালয়"}, "caption": {"en": "Gauhati Medical College and Hospital in Guwahati (file photo)", "as": "গুৱাহাটীৰ গুৱাহাটী চিকিৎসা মহাবিদ্যালয় আৰু চিকিৎসালয় (ফাইল ফটো)"}, "credit": "Baruah ranuj / Wikimedia Commons, CC0", "creditUrl": "https://commons.wikimedia.org/wiki/File:GMCH_Assam.jpg"}$sj$::jsonb),
  ($sj$sewa-setu-apply-certificates-online$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/A_woman_in_Punjab_using_a_smartphone_whilst_walking.jpg/1280px-A_woman_in_Punjab_using_a_smartphone_whilst_walking.jpg", "alt": {"en": "A woman looking at her smartphone as she walks", "as": "খোজ কাঢ়ি যাওঁতে স্মাৰ্টফোন চাই থকা এগৰাকী মহিলা"}, "caption": {"en": "A woman using a smartphone (file photo)", "as": "স্মাৰ্টফোন ব্যৱহাৰ কৰি থকা এগৰাকী মহিলা (ফাইল ফটো)"}, "credit": "Biswarup Ganguly / Wikimedia Commons, CC BY 3.0", "creditUrl": "https://commons.wikimedia.org/wiki/File:A_woman_in_Punjab_using_a_smartphone_whilst_walking.jpg"}$sj$::jsonb),
  ($sj$who-was-bhupen-hazarika$sj$, $sj${"src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Dr._Bhupen_Hazarika%2C_Assam%2C_India.jpg/960px-Dr._Bhupen_Hazarika%2C_Assam%2C_India.jpg", "alt": {"en": "Portrait of Bhupen Hazarika", "as": "ভূপেন হাজৰিকাৰ প্ৰতিকৃতি"}, "caption": {"en": "Bhupen Hazarika (file photo)", "as": "ভূপেন হাজৰিকা (ফাইল ফটো)"}, "credit": "Utpal Baruah, UB Photos / Wikimedia Commons, CC BY-SA 3.0", "creditUrl": "https://commons.wikimedia.org/wiki/File:Dr._Bhupen_Hazarika,_Assam,_India.jpg", "focus": "top"}$sj$::jsonb)
) as v(slug, photo)
where s.slug = v.slug and s.photo is null;
