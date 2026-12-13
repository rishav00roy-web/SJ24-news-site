import type { Text } from "./i18n";

/**
 * SJ24's own details. Fill these in when they're settled: every page that
 * mentions one updates. Until then the pages say "to be added".
 */
export const contact = {
  /** Readers' email, e.g. contact@sj24.in */
  email: null as string | null,
  grievanceName: "Polash Bora" as string | null,
  grievanceEmail: "liosevtech@gmail.com" as string | null,
  /** The publisher's registered address. */
  address: "Near CSIR-NEIST, Pulibor, Jorhat, Assam 785006" as string | null,
  phone: null as string | null,
  /** Advertising enquiries; falls back to the readers' email. */
  ads: null as string | null,
};
export type ContactKey = keyof typeof contact;

/** A paragraph, or a list when it's an array. {email} and the like fill in from `contact`. */
type Block = Text | Text[];
/** A person on a team page: shown as a card above the page's sections. */
export type Person = { name: string; role: Text };
export type InfoPage = {
  updated: string;
  intro?: Text;
  /** Cards shown before the sections, in this order. */
  people?: Person[];
  sections: { h: Text; body: Block[] }[];
};

const T = (en: string, as: string): Text => ({ en, as });

/** Drafts: have the Foundation or a lawyer review the Privacy Policy and Terms before launch. */
export const pages: Record<string, InfoPage> = {
  about: {
    updated: "2026-12-01",
    intro: T(
      "SATYAMEV JAYATE 24 (SJ24) is a digital news service for Assam and the Northeast, in English and Assamese.",
      "সত্যমেৱ জয়তে ২৪ (SJ24) অসম আৰু উত্তৰ-পূবৰ বাবে ইংৰাজী আৰু অসমীয়াত এটা ডিজিটেল বাতৰি সেৱা।",
    ),
    sections: [
      {
        h: T("What we cover", "আমি কি বাতৰি দিওঁ"),
        body: [
          T(
            "News from all 35 districts of Assam, the Northeast, India and the world, with explainers that make government schemes and public services easier to use.",
            "অসমৰ ৩৫খন জিলা, উত্তৰ-পূব, ভাৰত আৰু বিশ্বৰ বাতৰি, লগতে চৰকাৰী আঁচনি আৰু ৰাজহুৱা সেৱা সহজে বুজিব পৰাকৈ ব্যাখ্যামূলক লেখা।",
          ),
        ],
      },
      {
        h: T("How we work", "আমি কেনেকৈ কাম কৰোঁ"),
        body: [
          T(
            "Every story lists its sources. We correct mistakes openly and say what changed. Our reporters follow the Editorial Policy and Code of Ethics published on this site.",
            "প্ৰতিটো বাতৰিত ইয়াৰ উৎস দিয়া থাকে। ভুল হ'লে আমি খোলাখুলিকৈ শুধৰাওঁ আৰু কি সলনি হ'ল কওঁ। আমাৰ সাংবাদিকসকলে এই ৱেবছাইটত প্ৰকাশিত সম্পাদকীয় নীতি আৰু আচৰণবিধি মানি চলে।",
          ),
        ],
      },
      {
        h: T("Who publishes SJ24", "SJ24 কোনে প্ৰকাশ কৰে"),
        body: [
          T(
            "SJ24 is a digital news initiative of Gousamuh Gramaya Foundation, a Section 8 (not-for-profit) company.",
            "SJ24 গোসমূহ গ্ৰাম্য ফাউণ্ডেচনৰ এটা ডিজিটেল বাতৰি উদ্যোগ। ফাউণ্ডেচনটো এটা ধাৰা ৮ (অলাভজনক) কোম্পানী।",
          ),
        ],
      },
    ],
  },

  publisher: {
    updated: "2026-12-01",
    sections: [
      {
        h: T("Gousamuh Gramaya Foundation", "গোসমূহ গ্ৰাম্য ফাউণ্ডেচন"),
        body: [
          T(
            "SJ24 is published by Gousamuh Gramaya Foundation, a company registered under Section 8 of the Companies Act, 2013. Section 8 companies work for public benefit and do not pay profits to their members.",
            "SJ24 প্ৰকাশ কৰে গোসমূহ গ্ৰাম্য ফাউণ্ডেচনে, যিটো কোম্পানী আইন, ২০১৩-ৰ ধাৰা ৮ অনুসৰি পঞ্জীয়নভুক্ত। ধাৰা ৮ কোম্পানীয়ে ৰাজহুৱা হিতৰ বাবে কাম কৰে আৰু সদস্যসকলক লাভ বিতৰণ নকৰে।",
          ),
          T("Registered address: {address}", "পঞ্জীয়নভুক্ত ঠিকনা: {address}"),
          T(
            "CIN: U72200AS2025NPL027736 · Registration No: 027736 · Incorporated 4 March 2025",
            "CIN: U72200AS2025NPL027736 · পঞ্জীয়ন নং: 027736 · নিগমিত: ৪ মাৰ্চ ২০২৫",
          ),
          T("Email: {email}", "ইমেইল: {email}"),
        ],
      },
    ],
  },

  team: {
    updated: "2026-12-10",
    intro: T(
      "The desk team behind SATYAMEV JAYATE 24.",
      "সত্যমেৱ জয়তে ২৪-ৰ ডেস্ক দল।",
    ),
    people: [
      { name: "Polash Jyoti Bora", role: T("CEO", "মুখ্য কাৰ্যবাহী বিষয়া (CEO)") },
      { name: "Partha Pratim Borthakur", role: T("Management Team", "পৰিচালনা দল") },
      { name: "Mintu Bora", role: T("Management Head", "পৰিচালনা মুৰব্বী") },
      { name: "Deepika Das", role: T("Executive Editor", "কাৰ্যবাহী সম্পাদক") },
      { name: "Priyakhi Hazarika", role: T("Senior Sub Editor", "জ্যেষ্ঠ উপ-সম্পাদক") },
      {
        name: "Sourav Paban Dutta",
        role: T("Senior Graphic & Video Editing Head", "জ্যেষ্ঠ গ্ৰাফিক আৰু ভিডিঅ' সম্পাদনা মুৰব্বী"),
      },
      { name: "Rishav Roy", role: T("CTO", "মুখ্য প্ৰযুক্তি বিষয়া (CTO)") },
    ],
    sections: [
      {
        h: T("Gousamuh Gramaya Foundation", "গোসমূহ গ্ৰাম্য ফাউণ্ডেচন"),
        body: [
          [
            T("CIN: U72200AS2025NPL027736", "CIN: U72200AS2025NPL027736"),
            T("Registration No: 027736", "পঞ্জীয়ন নং: 027736"),
            T("Date of incorporation: 4 March 2025", "নিগমিত হোৱাৰ তাৰিখ: ৪ মাৰ্চ ২০২৫"),
            T("Registered office: {address}", "পঞ্জীয়নভুক্ত কাৰ্যালয়: {address}"),
          ],
          T("Want to work with us? See Join Our Team.", "আমাৰ সৈতে কাম কৰিব বিচাৰে? আমাৰ দলত যোগ দিয়ক পৃষ্ঠাটো চাওক।"),
        ],
      },
    ],
  },

  "editorial-policy": {
    updated: "2026-12-01",
    intro: T(
      "These are the rules SJ24's newsroom works by.",
      "SJ24-ৰ বাতৰি কোঠাই এই নিয়মবোৰ মানি কাম কৰে।",
    ),
    sections: [
      {
        h: T("Accuracy and sources", "শুদ্ধতা আৰু উৎস"),
        body: [
          [
            T("We check facts before we publish, and we name our sources under every story.", "প্ৰকাশৰ আগতে আমি তথ্য পৰীক্ষা কৰোঁ আৰু প্ৰতিটো বাতৰিৰ তলত উৎস উল্লেখ কৰোঁ।"),
            T("We prefer official records and people who saw events first-hand.", "আমি চৰকাৰী নথি আৰু ঘটনা নিজ চকুৰে দেখা লোকক অগ্ৰাধিকাৰ দিওঁ।"),
            T("We say clearly when something is a plan or an announcement rather than something that has happened.", "কোনো কথা যদি সংঘটিত হোৱা নহয়, পৰিকল্পনা বা ঘোষণাহে, তেন্তে আমি সেয়া স্পষ্টকৈ কওঁ।"),
            T("Photos we did not take are credited, with their licence, under the photo.", "আমি নোতোলা ফটোৰ তলত ফটোগ্ৰাফাৰ আৰু অনুজ্ঞাপত্ৰৰ নাম দিয়া থাকে।"),
          ],
        ],
      },
      {
        h: T("How a story is published", "বাতৰি কেনেকৈ প্ৰকাশ হয়"),
        body: [
          T(
            "A reporter files a draft; an editor checks it and either publishes it or sends it back with notes. Only editors can publish.",
            "সাংবাদিকে খচৰা জমা দিয়ে; সম্পাদকে পৰীক্ষা কৰি প্ৰকাশ কৰে বা মন্তব্যসহ ঘূৰাই পঠিয়ায়। কেৱল সম্পাদকেহে প্ৰকাশ কৰিব পাৰে।",
          ),
        ],
      },
      {
        h: T("Independence", "স্বাধীনতা"),
        body: [
          T(
            "Advertisers and sponsors have no say in what we report. Any sponsored content will be clearly labelled as such.",
            "আমি কি বাতৰি দিওঁ, তাত বিজ্ঞাপনদাতা বা পৃষ্ঠপোষকৰ কোনো ভূমিকা নাথাকে। পৃষ্ঠপোষকতাৰ লেখা থাকিলে সেয়া স্পষ্টকৈ চিহ্নিত কৰা হ'ব।",
          ),
        ],
      },
      {
        h: T("Corrections", "শুধৰণি"),
        body: [
          T(
            "When we get something wrong, we fix it and add a note to the story saying what changed. See Corrections and Clarifications.",
            "ভুল হ'লে আমি শুধৰাওঁ আৰু বাতৰিত কি সলনি হ'ল তাৰ টোকা দিওঁ। চাওক: শুধৰণি আৰু স্পষ্টীকৰণ।",
          ),
        ],
      },
    ],
  },

  "code-of-ethics": {
    updated: "2026-12-01",
    intro: T(
      "As a publisher of news on the internet in India, SJ24 follows the Code of Ethics under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, including the Norms of Journalistic Conduct of the Press Council of India.",
      "ভাৰতত ইণ্টাৰনেটত বাতৰি প্ৰকাশক হিচাপে SJ24-এ তথ্য প্ৰযুক্তি (মধ্যস্থতাকাৰী নিৰ্দেশিকা আৰু ডিজিটেল মিডিয়া নৈতিকতা সংহিতা) নিয়মাৱলী, ২০২১-ৰ নৈতিকতা সংহিতা মানি চলে, ভাৰতীয় প্ৰেছ পৰিষদৰ সাংবাদিকতাৰ আচৰণ বিধিকে ধৰি।",
    ),
    sections: [
      {
        h: T("Our commitments", "আমাৰ প্ৰতিশ্ৰুতি"),
        body: [
          [
            T("Report truthfully, fairly and without bias.", "সত্যতাৰে, ন্যায্যভাৱে আৰু পক্ষপাতহীনভাৱে বাতৰি দিয়া।"),
            T("Respect people's privacy; report private lives only where the public interest needs it.", "মানুহৰ ব্যক্তিগত জীৱনক সন্মান কৰা; ৰাজহুৱা স্বাৰ্থত প্ৰয়োজন হ'লেহে সেই বিষয়ে লিখা।"),
            T("Never name or identify victims of sexual offences, or children in conflict with the law.", "যৌন অপৰাধৰ ভুক্তভোগী বা আইনৰ সংঘাতত থকা শিশুৰ নাম বা পৰিচয় কেতিয়াও প্ৰকাশ নকৰা।"),
            T("Avoid content that promotes hatred or violence between communities.", "সম্প্ৰদায়ৰ মাজত ঘৃণা বা হিংসা উচটোৱা সমল পৰিহাৰ কৰা।"),
            T("Give people we report on a fair chance to respond.", "যাৰ বিষয়ে বাতৰি দিওঁ, তেওঁলোকক উত্তৰ দিয়াৰ উচিত সুযোগ দিয়া।"),
            T("Correct errors promptly and openly.", "ভুল সোনকালে আৰু খোলাখুলিকৈ শুধৰোৱা।"),
            T("Accept no gifts or payments that could influence our reporting.", "বাতৰিত প্ৰভাৱ পেলাব পৰা কোনো উপহাৰ বা ধন গ্ৰহণ নকৰা।"),
          ],
        ],
      },
      {
        h: T("If you think we've broken this code", "আমি এই সংহিতা ভংগ কৰিছোঁ বুলি ভাবিলে"),
        body: [
          T(
            "Write to our Grievance Officer. The Grievance Redressal page explains how complaints are handled and how quickly.",
            "আমাৰ অভিযোগ বিষয়ালৈ লিখক। অভিযোগ কেনেকৈ আৰু কিমান সময়ৰ ভিতৰত নিষ্পত্তি কৰা হয়, অভিযোগ নিষ্পত্তি পৃষ্ঠাত দিয়া আছে।",
          ),
        ],
      },
    ],
  },

  contact: {
    updated: "2026-12-01",
    sections: [
      {
        h: T("Write to SJ24", "SJ24-লৈ লিখক"),
        body: [
          T("Email: {email}", "ইমেইল: {email}"),
          T("Phone: {phone}", "ফোন: {phone}"),
          T("Address: {address}", "ঠিকনা: {address}"),
        ],
      },
      {
        h: T("News tips", "বাতৰিৰ সম্ভেদ"),
        body: [
          T(
            "Seen something we should report? Email us with what happened, where and when, and how we can reach you. We protect the identity of people who ask us to.",
            "আমি দিব লগা কোনো বাতৰি দেখিছে নেকি? কি, ক'ত আৰু কেতিয়া হ'ল আৰু আপোনাৰ সৈতে কেনেকৈ যোগাযোগ কৰিব পাৰি, ইমেইল কৰক। কোনোবাই অনুৰোধ কৰিলে আমি তেওঁৰ পৰিচয় গোপন ৰাখোঁ।",
          ),
        ],
      },
      {
        h: T("Complaints and corrections", "অভিযোগ আৰু শুধৰণি"),
        body: [
          T(
            "For a complaint about our content, write to our Grievance Officer ({grievanceEmail}). To report a mistake, see Corrections and Clarifications.",
            "আমাৰ সমলৰ বিষয়ে অভিযোগৰ বাবে অভিযোগ বিষয়ালৈ লিখক ({grievanceEmail})। ভুল জনাবলৈ শুধৰণি আৰু স্পষ্টীকৰণ পৃষ্ঠা চাওক।",
          ),
        ],
      },
    ],
  },

  advertise: {
    updated: "2026-12-01",
    sections: [
      {
        h: T("Reach readers across Assam and the Northeast", "অসম আৰু উত্তৰ-পূবৰ পাঠকৰ ওচৰ পাওক"),
        body: [
          T(
            "SJ24 offers display advertising on its website, in English and Assamese. For rates and available spaces, email {ads}.",
            "SJ24-এ ইংৰাজী আৰু অসমীয়া দুয়োটা ৱেবছাইটতে বিজ্ঞাপনৰ সুবিধা দিয়ে। দৰ আৰু উপলব্ধ স্থানৰ বাবে ইমেইল কৰক: {ads}।",
          ),
        ],
      },
      {
        h: T("Our rules for advertising", "বিজ্ঞাপনৰ বাবে আমাৰ নিয়ম"),
        body: [
          [
            T("Advertising is always clearly marked and kept apart from news.", "বিজ্ঞাপন সদায় স্পষ্টকৈ চিহ্নিত আৰু বাতৰিৰ পৰা পৃথক থাকে।"),
            T("Advertisers have no say in our reporting.", "আমাৰ বাতৰিত বিজ্ঞাপনদাতাৰ কোনো ভূমিকা নাথাকে।"),
            T("We don't accept misleading, illegal or harmful advertisements.", "আমি বিভ্ৰান্তিকৰ, অবৈধ বা ক্ষতিকাৰক বিজ্ঞাপন গ্ৰহণ নকৰোঁ।"),
          ],
        ],
      },
    ],
  },

  join: {
    updated: "2026-12-01",
    sections: [
      {
        h: T("Work with SJ24", "SJ24-ৰ সৈতে কাম কৰক"),
        body: [
          T(
            "We're building a newsroom with reporters across Assam's 35 districts, as well as editors, translators, video producers and photographers.",
            "আমি অসমৰ ৩৫খন জিলাত সাংবাদিকৰ লগতে সম্পাদক, অনুবাদক, ভিডিঅ' প্ৰযোজক আৰু ফটোগ্ৰাফাৰৰে এটা বাতৰি কোঠা গঢ়ি তুলিছোঁ।",
          ),
          T(
            "To apply, email {email} with a short note about yourself, where you're based, and two or three pieces of your work.",
            "আবেদন কৰিবলৈ নিজৰ বিষয়ে চমু টোকা, আপুনি ক'ত থাকে আৰু আপোনাৰ দুই-তিনিটা কামৰ নমুনাসহ {email}-লৈ ইমেইল কৰক।",
          ),
        ],
      },
    ],
  },

  "reporter-registration": {
    updated: "2026-12-01",
    sections: [
      {
        h: T("Coming soon", "সোনকালে আহিব"),
        body: [
          T(
            "We're finalising how reporters register with SJ24. Details will be published here soon. Meanwhile, see Join Our Team.",
            "সাংবাদিকে SJ24-ত কেনেকৈ পঞ্জীয়ন কৰিব, সেয়া আমি চূড়ান্ত কৰি আছোঁ। সবিশেষ সোনকালে ইয়াত দিয়া হ'ব। তেতিয়ালৈকে আমাৰ দলত যোগ দিয়ক পৃষ্ঠাটো চাওক।",
          ),
        ],
      },
    ],
  },

  privacy: {
    updated: "2026-12-08",
    intro: T(
      "This policy explains what personal data SJ24 collects, why, and the choices you have. It is written to follow India's Digital Personal Data Protection Act, 2023.",
      "SJ24-এ কি ব্যক্তিগত তথ্য সংগ্ৰহ কৰে, কিয় কৰে আৰু আপোনাৰ কি কি বিকল্প আছে, এই নীতিত বুজাই দিয়া হৈছে। ই ভাৰতৰ ডিজিটেল ব্যক্তিগত তথ্য সুৰক্ষা আইন, ২০২৩ অনুসৰি লিখা।",
    ),
    sections: [
      {
        h: T("Reading the news", "বাতৰি পঢ়োঁতে"),
        body: [
          T(
            "You can read stories without an account. Your browser stores a few small settings on your device only: your language, light or dark mode, and how many free stories you've read. When you open a story, we add one to that story's read count (once a day per browser); nothing about you is sent or kept. We don't use advertising or tracking cookies at present.",
            "একাউণ্ট নোলোৱাকৈও বাতৰি পঢ়িব পাৰে। আপোনাৰ ব্ৰাউজাৰে কেৱল আপোনাৰ ডিভাইচতে কেইটামান সৰু ছেটিং ৰাখে: ভাষা, পোহৰ বা আন্ধাৰ ধৰণ আৰু কিমানটা বিনামূলীয়া বাতৰি পঢ়িলে। আপুনি এটা বাতৰি খুলিলে সেই বাতৰিৰ পঢ়া-সংখ্যাত এক যোগ হয় (ব্ৰাউজাৰ প্ৰতি দিনে এবাৰ); আপোনাৰ বিষয়ে একো পঠোৱা বা ৰখা নহয়। আপুনি এটা বাতৰি খুলিলে সেই বাতৰিৰ পঢ়া-সংখ্যাত এক যোগ হয় (ব্ৰাউজাৰ প্ৰতি দিনে এবাৰ); আপোনাৰ বিষয়ে একো পঠোৱা বা ৰখা নহয়। বৰ্তমান আমি বিজ্ঞাপন বা অনুসৰণকাৰী কুকি ব্যৱহাৰ নকৰোঁ।",
          ),
        ],
      },
      {
        h: T("Reader accounts", "পাঠকৰ একাউণ্ট"),
        body: [
          T(
            "If you create a free account, we keep your name, email address and password (stored only in scrambled form) so you can sign in and read every story. Reader accounts are for people aged 18 and over.",
            "বিনামূলীয়া একাউণ্ট খুলিলে, আপুনি ছাইন ইন কৰি সকলো বাতৰি পঢ়িব পৰাকৈ আমি আপোনাৰ নাম, ইমেইল আৰু পাছৱৰ্ড (কেৱল সাংকেতিক ৰূপত) ৰাখোঁ। পাঠকৰ একাউণ্ট ১৮ বছৰ বা তাতকৈ বেছি বয়সৰ লোকৰ বাবে।",
          ),
        ],
      },
      {
        h: T("The newsletter", "বাতৰি-পত্ৰ"),
        body: [
          T(
            "If you sign up, we keep your email address and chosen language, only to send you the newsletter. Every newsletter will have a link to stop it.",
            "চাবস্ক্ৰাইব কৰিলে কেৱল বাতৰি-পত্ৰ পঠিয়াবলৈ আমি আপোনাৰ ইমেইল আৰু বাছনি কৰা ভাষা ৰাখোঁ। প্ৰতিখন বাতৰি-পত্ৰত বন্ধ কৰাৰ লিংক থাকিব।",
          ),
        ],
      },
      {
        h: T("Videos", "ভিডিঅ'"),
        body: [
          T(
            "Our videos are played from YouTube in its privacy-enhanced mode. When you play one, YouTube (Google) handles your data under its own privacy policy.",
            "আমাৰ ভিডিঅ'বোৰ ইউটিউবৰ গোপনীয়তা-বৰ্ধিত ধৰণেৰে চলে। ভিডিঅ' চলালে ইউটিউবে (গুগল) নিজৰ গোপনীয়তা নীতি অনুসৰি আপোনাৰ তথ্য ব্যৱহাৰ কৰে।",
          ),
        ],
      },
      {
        h: T("Who processes your data", "আপোনাৰ তথ্য কোনে ব্যৱহাৰ কৰে"),
        body: [
          T(
            "Your account and newsletter details are stored with Supabase, our database provider, and the website is run by our hosting providers. They process data only to run SJ24. We never sell your personal data.",
            "আপোনাৰ একাউণ্ট আৰু বাতৰি-পত্ৰৰ তথ্য আমাৰ ডাটাবেছ সেৱা প্ৰদানকাৰী Supabase-ত থাকে আৰু ৱেবছাইটটো আমাৰ হ'ষ্টিং সেৱা প্ৰদানকাৰীয়ে চলায়। তেওঁলোকে কেৱল SJ24 চলাবলৈ তথ্য ব্যৱহাৰ কৰে। আমি কেতিয়াও আপোনাৰ ব্যক্তিগত তথ্য বিক্ৰী নকৰোঁ।",
          ),
        ],
      },
      {
        h: T("Your rights", "আপোনাৰ অধিকাৰ"),
        body: [
          T(
            "You can ask to see, correct or delete your personal data, withdraw your consent, or complain about how we handle it. Email {grievanceEmail}. We keep your data only as long as your account or newsletter subscription is active, or as the law requires.",
            "আপুনি নিজৰ ব্যক্তিগত তথ্য চাবলৈ, শুধৰাবলৈ বা মচিবলৈ, সন্মতি উঠাই ল'বলৈ বা আমি তথ্য কেনেকৈ ব্যৱহাৰ কৰোঁ তাৰ বিষয়ে অভিযোগ কৰিবলৈ ক'ব পাৰে। ইমেইল কৰক: {grievanceEmail}। একাউণ্ট বা বাতৰি-পত্ৰ সক্ৰিয় হৈ থকালৈকে, বা আইনে বিচৰা সময়লৈকেহে আমি তথ্য ৰাখোঁ।",
          ),
        ],
      },
      {
        h: T("Changes", "সলনি"),
        body: [
          T(
            "If we start showing ads or change how we use data, we will update this page and the date at the top.",
            "আমি বিজ্ঞাপন দেখুৱাবলৈ আৰম্ভ কৰিলে বা তথ্য ব্যৱহাৰৰ ধৰণ সলনি কৰিলে এই পৃষ্ঠা আৰু ওপৰৰ তাৰিখ আপডেট কৰিম।",
          ),
        ],
      },
    ],
  },

  terms: {
    updated: "2026-12-01",
    intro: T(
      "By using sj24.in you agree to these terms.",
      "sj24.in ব্যৱহাৰ কৰিলে আপুনি এই চৰ্তসমূহত সন্মত হয়।",
    ),
    sections: [
      {
        h: T("Using our content", "আমাৰ সমল ব্যৱহাৰ"),
        body: [
          T(
            "Our stories are for your personal reading. You may share links and quote short extracts with credit to SJ24 and a link to the story. Copying whole stories or photos needs our written permission. Photos from others belong to their owners and are used under the licence shown with each one.",
            "আমাৰ বাতৰি আপোনাৰ ব্যক্তিগত পঠনৰ বাবে। SJ24-ক কৃতিত্ব দি আৰু বাতৰিৰ লিংকসহ আপুনি লিংক শ্বেয়াৰ কৰিব আৰু চমু অংশ উদ্ধৃত কৰিব পাৰে। গোটেই বাতৰি বা ফটো নকল কৰিবলৈ আমাৰ লিখিত অনুমতি লাগিব। আনৰ ফটো তেওঁলোকৰে সম্পত্তি, প্ৰতিখনৰ লগত দিয়া অনুজ্ঞাপত্ৰ অনুসৰি ব্যৱহাৰ কৰা হৈছে।",
          ),
        ],
      },
      {
        h: T("Accounts", "একাউণ্ট"),
        body: [
          T(
            "Keep your password private and use your own details. We may close accounts that are misused.",
            "পাছৱৰ্ড গোপনে ৰাখক আৰু নিজৰ তথ্যহে ব্যৱহাৰ কৰক। অপব্যৱহাৰ কৰা একাউণ্ট আমি বন্ধ কৰিব পাৰোঁ।",
          ),
        ],
      },
      {
        h: T("No misuse", "অপব্যৱহাৰ নকৰিব"),
        body: [
          T(
            "Don't try to break, overload or copy the site automatically, or use it for anything unlawful.",
            "ৱেবছাইটটো ভাঙিবলৈ, অতিৰিক্ত বোজা দিবলৈ, স্বয়ংক্ৰিয়ভাৱে নকল কৰিবলৈ বা কোনো অবৈধ কামত ব্যৱহাৰ কৰিবলৈ চেষ্টা নকৰিব।",
          ),
        ],
      },
      {
        h: T("Changes and law", "সলনি আৰু আইন"),
        body: [
          T(
            "We may update these terms; the date at the top shows the latest version. These terms are governed by the laws of India.",
            "আমি এই চৰ্তসমূহ আপডেট কৰিব পাৰোঁ; ওপৰৰ তাৰিখে শেহতীয়া সংস্কৰণ দেখুৱায়। এই চৰ্তসমূহ ভাৰতৰ আইনৰ অধীন।",
          ),
        ],
      },
    ],
  },

  disclaimer: {
    updated: "2026-12-01",
    sections: [
      {
        h: T("Information, not advice", "তথ্য, পৰামৰ্শ নহয়"),
        body: [
          T(
            "We work to keep our reporting accurate and up to date, but news changes. Our explainers are general information, not legal, medical or financial advice. Check with the official source before you act on anything important.",
            "আমাৰ বাতৰি শুদ্ধ আৰু শেহতীয়া ৰাখিবলৈ আমি চেষ্টা কৰোঁ, কিন্তু বাতৰি সলনি হয়। আমাৰ ব্যাখ্যামূলক লেখা সাধাৰণ তথ্যহে, আইনী, চিকিৎসা বা আৰ্থিক পৰামৰ্শ নহয়। কোনো গুৰুত্বপূৰ্ণ সিদ্ধান্ত লোৱাৰ আগতে চৰকাৰী উৎসত পৰীক্ষা কৰক।",
          ),
        ],
      },
      {
        h: T("Other websites", "আন ৱেবছাইট"),
        body: [
          T(
            "Links to other websites, including our sources, are for your information. We are not responsible for their content.",
            "আমাৰ উৎসকে ধৰি আন ৱেবছাইটৰ লিংক আপোনাৰ তথ্যৰ বাবে। সেইবোৰৰ সমলৰ বাবে আমি দায়বদ্ধ নহয়।",
          ),
        ],
      },
      {
        h: T("Views", "মতামত"),
        body: [
          T(
            "Opinion pieces are the writers' own views and not necessarily SJ24's.",
            "মতামতমূলক লেখা লেখকৰ নিজৰ মত, SJ24-ৰ মত হ'বই বুলি নাই।",
          ),
        ],
      },
    ],
  },

  grievance: {
    updated: "2026-12-01",
    intro: T(
      "Under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, SJ24 has a Grievance Officer for complaints about our content.",
      "তথ্য প্ৰযুক্তি (মধ্যস্থতাকাৰী নিৰ্দেশিকা আৰু ডিজিটেল মিডিয়া নৈতিকতা সংহিতা) নিয়মাৱলী, ২০২১ অনুসৰি আমাৰ সমলৰ বিষয়ে অভিযোগৰ বাবে SJ24-ৰ এজন অভিযোগ বিষয়া আছে।",
    ),
    sections: [
      {
        h: T("Grievance Officer", "অভিযোগ বিষয়া"),
        body: [
          T("Name: {grievanceName}", "নাম: {grievanceName}"),
          T("Email: {grievanceEmail}", "ইমেইল: {grievanceEmail}"),
          T("Address: {address}", "ঠিকনা: {address}"),
        ],
      },
      {
        h: T("How to complain", "কেনেকৈ অভিযোগ কৰিব"),
        body: [
          T(
            "Email the Grievance Officer with the link to the story, what you think is wrong, and your name and contact details.",
            "বাতৰিৰ লিংক, কি ভুল বুলি ভাবে আৰু আপোনাৰ নাম আৰু যোগাযোগৰ তথ্যসহ অভিযোগ বিষয়ালৈ ইমেইল কৰক।",
          ),
        ],
      },
      {
        h: T("What happens next", "তাৰ পিছত কি হয়"),
        body: [
          [
            T("We acknowledge your complaint within 24 hours.", "২৪ ঘণ্টাৰ ভিতৰত আমি আপোনাৰ অভিযোগ পোৱাৰ কথা জনাওঁ।"),
            T("We decide on it and tell you our decision within 15 days.", "১৫ দিনৰ ভিতৰত সিদ্ধান্ত লৈ আপোনাক জনাওঁ।"),
            T(
              "If you are not satisfied, you can appeal to the self-regulating body SJ24 belongs to, as the Rules provide.",
              "সন্তুষ্ট নহ'লে নিয়মাৱলী অনুসৰি SJ24 সদস্য হোৱা স্ব-নিয়ন্ত্ৰক সংস্থালৈ আপুনি আবেদন কৰিব পাৰে।",
            ),
          ],
        ],
      },
    ],
  },

  corrections: {
    updated: "2026-12-01",
    sections: [
      {
        h: T("We fix mistakes openly", "আমি খোলাখুলিকৈ ভুল শুধৰাওঁ"),
        body: [
          T(
            "When a story has an error, we correct it and add a note at the bottom of the story saying what changed and when. We don't quietly remove mistakes.",
            "বাতৰিত ভুল থাকিলে আমি শুধৰাওঁ আৰু বাতৰিৰ তলত কি আৰু কেতিয়া সলনি হ'ল তাৰ টোকা দিওঁ। আমি ভুল নিমাতে আঁতৰাই নিদিওঁ।",
          ),
          T(
            "If a story turns out to be wrong at its core, we take it down and say so.",
            "কোনো বাতৰি মূলতে ভুল প্ৰমাণিত হ'লে আমি সেইটো আঁতৰাই দিওঁ আৰু সেই কথা জনাওঁ।",
          ),
        ],
      },
      {
        h: T("Spotted a mistake?", "ভুল দেখিছে নেকি?"),
        body: [
          T(
            "Email {email} with the link to the story and what's wrong. For a formal complaint, see Grievance Redressal.",
            "বাতৰিৰ লিংক আৰু কি ভুল সেয়া লিখি {email}-লৈ ইমেইল কৰক। আনুষ্ঠানিক অভিযোগৰ বাবে অভিযোগ নিষ্পত্তি পৃষ্ঠা চাওক।",
          ),
        ],
      },
    ],
  },
};

/** Assamese page titles (the English ones are in infoPages). */
export const titlesAs: Record<string, string> = {
  about: "SJ24-ৰ বিষয়ে",
  publisher: "প্ৰকাশকৰ বিষয়ে",
  team: "আমাৰ দল",
  "editorial-policy": "সম্পাদকীয় নীতি",
  "code-of-ethics": "নৈতিকতা সংহিতা",
  contact: "যোগাযোগ কৰক",
  advertise: "আমাৰ সৈতে বিজ্ঞাপন দিয়ক",
  join: "আমাৰ দলত যোগ দিয়ক",
  "reporter-registration": "সাংবাদিক পঞ্জীয়ন",
  privacy: "গোপনীয়তা নীতি",
  terms: "চৰ্ত আৰু নিয়মাৱলী",
  disclaimer: "দায়বদ্ধতা অস্বীকাৰ",
  grievance: "অভিযোগ নিষ্পত্তি",
  corrections: "শুধৰণি আৰু স্পষ্টীকৰণ",
};
