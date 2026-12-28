// Sections and districts. They will move to the database so editors can change them.
import type { Text } from "./i18n";

export type Category = { slug: string; name: Text };

export const categories: Category[] = [
  { slug: "assam", name: { en: "Assam", as: "অসম" } },
  { slug: "northeast", name: { en: "Northeast", as: "উত্তৰ-পূব" } },
  { slug: "national", name: { en: "National", as: "ৰাষ্ট্ৰীয়" } },
  { slug: "international", name: { en: "International", as: "আন্তঃৰাষ্ট্ৰীয়" } },
  { slug: "politics", name: { en: "Politics", as: "ৰাজনীতি" } },
  { slug: "business", name: { en: "Business", as: "ব্যৱসায়" } },
  { slug: "agriculture", name: { en: "Agriculture", as: "কৃষি" } },
  { slug: "education", name: { en: "Education", as: "শিক্ষা" } },
  { slug: "health", name: { en: "Health", as: "স্বাস্থ্য" } },
  { slug: "environment", name: { en: "Environment", as: "পৰিৱেশ" } },
  { slug: "technology", name: { en: "Technology", as: "প্ৰযুক্তি" } },
  { slug: "sports", name: { en: "Sports", as: "খেল" } },
  { slug: "entertainment", name: { en: "Entertainment", as: "মনোৰঞ্জন" } },
  { slug: "culture", name: { en: "Culture", as: "সংস্কৃতি" } },
  { slug: "history", name: { en: "History", as: "ইতিহাস" } },
  { slug: "opinion", name: { en: "Literary Hub", as: "সাহিত্য চ’ৰা" } },
  { slug: "special-reports", name: { en: "Special Reports", as: "বিশেষ প্ৰতিবেদন" } },
  { slug: "explainers", name: { en: "Explainers", as: "ব্যাখ্যা" } },
];

export type District = { slug: string; name: Text };

// 35 districts. Confirm against the state government list before launch.
export const districts: District[] = [
  ["bajali", "Bajali", "বাজালী"],
  ["baksa", "Baksa", "বাক্সা"],
  ["barpeta", "Barpeta", "বৰপেটা"],
  ["biswanath", "Biswanath", "বিশ্বনাথ"],
  ["bongaigaon", "Bongaigaon", "বঙাইগাঁও"],
  ["cachar", "Cachar", "কাছাৰ"],
  ["charaideo", "Charaideo", "চৰাইদেউ"],
  ["chirang", "Chirang", "চিৰাং"],
  ["darrang", "Darrang", "দৰং"],
  ["dhemaji", "Dhemaji", "ধেমাজি"],
  ["dhubri", "Dhubri", "ধুবুৰী"],
  ["dibrugarh", "Dibrugarh", "ডিব্ৰুগড়"],
  ["dima-hasao", "Dima Hasao", "ডিমা হাছাও"],
  ["goalpara", "Goalpara", "গোৱালপাৰা"],
  ["golaghat", "Golaghat", "গোলাঘাট"],
  ["hailakandi", "Hailakandi", "হাইলাকান্দি"],
  ["hojai", "Hojai", "হোজাই"],
  ["jorhat", "Jorhat", "যোৰহাট"],
  ["kamrup", "Kamrup", "কামৰূপ"],
  ["kamrup-metropolitan", "Kamrup Metropolitan", "কামৰূপ মহানগৰ"],
  ["karbi-anglong", "Karbi Anglong", "কাৰ্বি আংলং"],
  ["kokrajhar", "Kokrajhar", "কোকৰাঝাৰ"],
  ["lakhimpur", "Lakhimpur", "লখিমপুৰ"],
  ["majuli", "Majuli", "মাজুলী"],
  ["morigaon", "Morigaon", "মৰিগাঁও"],
  ["nagaon", "Nagaon", "নগাঁও"],
  ["nalbari", "Nalbari", "নলবাৰী"],
  ["sivasagar", "Sivasagar", "শিৱসাগৰ"],
  ["sonitpur", "Sonitpur", "শোণিতপুৰ"],
  ["south-salmara-mankachar", "South Salmara-Mankachar", "দক্ষিণ শালমাৰা-মানকাচৰ"],
  ["sribhumi", "Sribhumi", "শ্ৰীভূমি"],
  ["tamulpur", "Tamulpur", "তামুলপুৰ"],
  ["tinsukia", "Tinsukia", "তিনিচুকীয়া"],
  ["udalguri", "Udalguri", "ওদালগুৰি"],
  ["west-karbi-anglong", "West Karbi Anglong", "পশ্চিম কাৰ্বি আংলং"],
].map(([slug, en, as]) => ({ slug, name: { en, as } }));

export type Source = { name: string; url: string };

/**
 * A story's photo. Someone else's photo is only ever used with its credit:
 * a photo without one is not shown.
 */
export type Photo = {
  /** https only. Wikimedia Commons, PIB and SJ24's own storage are resized by the site. */
  src: string;
  /** What the photo shows, for people who can't see it. */
  alt: Text;
  /** Shown under the photo on the article page. */
  caption?: Text;
  /** Who took it and under what licence, e.g. "PIB" or "Jane Doe / Wikimedia Commons, CC BY-SA 4.0". */
  credit: string;
  /** Where the credit links: the photo's own page, with its licence. */
  creditUrl?: string;
  /** Which part to keep when the photo is cropped to fit (default: the middle). */
  focus?: "top" | "bottom";
  /** More photos, shown after the story text (same credit). */
  more?: { src: string; alt: Text; caption?: Text }[];
};

export type Story = {
  slug: string;
  category: string;
  district?: string;
  kind: "story" | "video" | "photo";
  headline: Text;
  subheadline: Text;
  body: Text[];
  byline: string;
  publishedAt: string;
  updatedAt?: string;
  correction?: Text;
  photo?: Photo;
  /** Video stories play from YouTube. */
  youtube?: { id: string; channel: string };
  sources: Source[];
  tags: string[];
  /** The homepage lead. Editors will choose it in the newsroom. */
  lead?: boolean;
  /** Becomes the lead the moment this (until then scheduled) story goes live. */
  leadNext?: boolean;
  /** Addresses this story had before; links to them redirect here. */
  previousSlugs?: string[];
  /** Order in "Top stories" (1 first). */
  priority?: number;
  /** Tint of the picture area while a story has no photo. */
  tone: "navy" | "red" | "saffron" | "green" | "teal" | "stone";
};

export function categoryOf(slug: string) {
  return categories.find((c) => c.slug === slug);
}

export function districtOf(slug?: string) {
  return slug ? districts.find((d) => d.slug === slug) : undefined;
}
