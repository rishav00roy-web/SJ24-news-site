export type Lang = "en" | "as";
export type Text = { en: string; as: string };

export function getLang(value: string | string[] | undefined): Lang {
  return value === "as" ? "as" : "en";
}

export function t(text: Text, lang: Lang) {
  return text[lang] || text.en;
}

/** Adds ?lang=as to internal links while the reader is in Assamese. */
export function href(path: string, lang: Lang) {
  if (lang === "en") return path;
  return path.includes("?") ? `${path}&lang=as` : `${path}?lang=as`;
}

export const ui = {
  tagline: { en: "The truth is rising.", as: "এখন দেশ, অজস্ৰ কণ্ঠ।" },
  search: { en: "Search news", as: "বাতৰি বিচাৰক" },
  latest: { en: "Latest news", as: "শেহতীয়া বাতৰি" },
  topStories: { en: "Top stories", as: "মুখ্য বাতৰি" },
  sources: { en: "Sources", as: "উৎস" },
  watchOn: { en: "Video", as: "ভিডিঅ'" },
  districts: { en: "District news", as: "জিলাৰ বাতৰি" },
  allDistricts: { en: "All districts", as: "সকলো জিলা" },
  northeast: { en: "Across the Northeast", as: "উত্তৰ-পূবৰ বাতৰি" },
  video: { en: "Video news", as: "ভিডিঅ' বাতৰি" },
  gallery: { en: "Photo gallery", as: "ফটো গেলেৰী" },
  opinion: { en: "Editorial and opinion", as: "সম্পাদকীয় আৰু মতামত" },
  special: { en: "Special reports", as: "বিশেষ প্ৰতিবেদন" },
  explainers: { en: "Explainers", as: "ব্যাখ্যা" },
  rural: { en: "Rural and community", as: "গ্ৰাম্য আৰু সমাজ" },
  readMore: { en: "Read more", as: "আৰু পঢ়ক" },
  by: { en: "By", as: "প্ৰতিবেদক" },
  share: { en: "Share", as: "শ্বেয়াৰ" },
  print: { en: "Print", as: "প্ৰিণ্ট" },
  copyLink: { en: "Copy link", as: "লিংক কপি" },
  copied: { en: "Link copied", as: "লিংক কপি হ'ল" },
  moreShare: { en: "More", as: "অধিক" },
  related: { en: "Related news", as: "সম্পৰ্কীয় বাতৰি" },
  correction: { en: "Correction", as: "সংশোধন" },
  advert: { en: "Advertisement", as: "বিজ্ঞাপন" },
  publisher: {
    en: "A digital news initiative of Gousamuh Gramaya Foundation, a Section 8 company.",
    as: "গৌসমূহ গ্ৰাম্য ফাউণ্ডেশ্যনৰ এক ডিজিটেল বাতৰি উদ্যোগ।",
  },
  noStories: { en: "No stories here yet.", as: "ইয়াত এতিয়াও কোনো বাতৰি নাই।" },
  results: { en: "Results for", as: "ফলাফল" },
  dark: { en: "Dark mode", as: "আন্ধাৰ ম'ড" },
} satisfies Record<string, Text>;
