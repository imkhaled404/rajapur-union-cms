const path = require('path');
const fs = require('fs');
const { hashPassword } = require('./helpers');

const USE_PG = Boolean(process.env.DATABASE_URL);

const DEFAULT_SETTINGS = {
  // Hero & Identity
  kicker_bn: 'আসন্ন স্থানীয় সরকার নির্বাচন',
  kicker_en: 'Upcoming Union Parishad Election',
  candidate_name_bn: 'মোঃ শাহজাহান বেপারী',
  candidate_name_en: 'Md. Shahjahan Bepari',
  candidate_role_bn: 'চেয়ারম্যান পদপ্রার্থী, ১নং রাজাপুর ইউনিয়ন পরিষদ',
  candidate_role_en: 'Chairman Candidate, 1 No. Rajapur Union Parishad',
  slogan_bn: 'সেবা, উন্নয়ন ও ন্যায় প্রতিষ্ঠায় নিজেকে উৎসর্গ করতে প্রতিশ্রুতিবদ্ধ — ইনশাআল্লাহ।',
  slogan_en: 'Committed to dedicating myself to service, development, and justice — InshaAllah.',
  cta_primary_bn: 'প্রতিশ্রুতি দেখুন',
  cta_primary_en: 'See my promises',
  cta_secondary_bn: 'মতামত জানান',
  cta_secondary_en: 'Share your opinion',
  election_date: '2027-01-07',
  show_countdown: '1',
  hero_photo: '/uploads/campaign/hero-portrait.jpg',
  symbol_photo: '/uploads/campaign/symbol-paddy.jpg',
  symbol_label_bn: 'প্রতীক',
  symbol_label_en: 'Symbol',
  symbol_name_bn: 'ধানের শীষ',
  symbol_name_en: 'Sheaf of Paddy',
  footer_vote_badge_bn: 'জনগণের সেবা করাই আমার রাজনীতি।',
  footer_vote_badge_en: 'Serving the people is my politics.',

  // Bio
  bio_title_bn: 'আমার পরিচয়',
  bio_title_en: 'About Me',
  bio_photo: '/uploads/campaign/mosque-speech.jpg',
  bio_text_bn:
    'আমি ১নং রাজাপুর ইউনিয়নের সন্তান। দীর্ঘদিন ধরে এই এলাকার মাটি ও মানুষের সুখ-দুঃখের সাথে মিশে কাজ করে আসছি। ৭নং ওয়ার্ডের ইউপি সদস্য হিসেবে জনগণের কাছাকাছি থেকে রাস্তাঘাট, মসজিদ-মাদ্রাসা ও সামাজিক উন্নয়নে নিজেকে নিয়োজিত রেখেছি।\n\nজনগণের সেবা করাই আমার রাজনীতি। সেবা, উন্নয়ন ও ন্যায় প্রতিষ্ঠায় নিজেকে উৎসর্গ করতে আমি প্রতিশ্রুতিবদ্ধ। আপনাদের দোয়া ও মূল্যবান সমর্থন নিয়ে ১নং রাজাপুর ইউনিয়নকে একটি আধুনিক, স্বচ্ছ ও সমৃদ্ধ ইউনিয়ন হিসেবে গড়ে তুলতে চাই — ইনশাআল্লাহ।',
  bio_text_en:
    'I am a proud son of 1 No. Rajapur Union and have long worked closely with the people of this community through every joy and hardship. Serving as the UP Member of Ward 7, I have remained dedicated to local roads, mosques, education, and community welfare.\n\nServing the people is my politics. I am committed to dedicating myself to service, development, and justice. With your prayers and support, I aspire to build 1 No. Rajapur Union into a modern, transparent, and prosperous union — InshaAllah.',

  // Section titles
  promises_title_bn: 'আমার প্রতিশ্রুতি',
  promises_title_en: 'My Promises',
  promises_subtitle_bn: 'নির্বাচিত হলে প্রথম দিন থেকেই ১নং রাজাপুর ইউনিয়নের উন্নয়নে এই কাজগুলো বাস্তবায়নে আমি অঙ্গীকারবদ্ধ।',
  promises_subtitle_en: 'If elected, I am committed to implementing these initiatives for 1 No. Rajapur Union from day one.',

  activities_title_bn: 'কার্যক্রম ও খবর',
  activities_title_en: 'Activities & News',
  activities_subtitle_bn: 'মাঠের গণসংযোগ, মসজিদ ও বাজার পরিদর্শন এবং জনসেবামূলক কার্যক্রমের হালনাগাদ।',
  activities_subtitle_en: 'Updates from field outreach, mosque & bazaar visits, and public welfare activities.',

  gallery_title_bn: 'ছবি ও ভিডিও',
  gallery_title_en: 'Photos & Videos',

  // Contact & Footer
  contact_title_bn: 'যোগাযোগ করুন',
  contact_title_en: 'Contact Us',
  contact_intro_bn: '১নং রাজাপুর ইউনিয়নের যেকোনো সমস্যা, পরামর্শ বা মতামত সরাসরি আমাকে জানান। প্রতিটি বার্তা আমি গুরুত্বের সাথে পড়ি।',
  contact_intro_en: 'Share any local issue, suggestion, or feedback for 1 No. Rajapur Union directly with me. I personally read every message.',
  contact_form_title_bn: 'আপনার কথা লিখুন',
  contact_form_title_en: 'Write to us',
  phone_display_bn: '০১৭০০০০০০০০',
  phone_display_en: '01700000000',
  phone_raw: '01700000000',
  whatsapp_display_bn: '০১৭০০০০০০০০',
  whatsapp_display_en: '01700000000',
  whatsapp_raw: '8801700000000',
  facebook_url: 'https://www.facebook.com/',
  facebook_label: 'facebook.com',
  office_label_bn: 'নির্বাচনী কার্যালয়',
  office_label_en: 'Campaign Office',
  office_address_bn: 'নির্বাচনী কার্যালয়, ১নং রাজাপুর ইউনিয়ন বাজার, রাজাপুর',
  office_address_en: 'Campaign Office, 1 No. Rajapur Union Bazar, Rajapur',
  copyright_bn: '© ২০২৬ মোঃ শাহজাহান বেপারী',
  copyright_en: '© 2026 Md. Shahjahan Bepari',

  // Theme & Visibility
  color_primary: '#0b6e4f',
  color_primary_dark: '#09563e',
  color_primary_soft: '#d5e1d8',
  color_accent: '#f2a516',
  color_bg: '#f6f4ee',
  show_bio: '1',
  show_promises: '1',
  show_activities: '1',
  show_gallery: '1',
  show_contact: '1',
  show_lang_switch: '1',

  // SEO
  site_meta_desc_bn: 'মোঃ শাহজাহান বেপারী — চেয়ারম্যান পদপ্রার্থী, ১নং রাজাপুর ইউনিয়ন পরিষদ। সেবা, উন্নয়ন ও ন্যায় প্রতিষ্ঠায় আপনাদের দোয়া ও সমর্থন প্রত্যাশী।',
  site_meta_desc_en: 'Md. Shahjahan Bepari — Chairman Candidate, 1 No. Rajapur Union Parishad. Seeking your prayers and support for service, development, and justice.'
};

const DEFAULT_FACTS = [
  { label_bn: 'বর্তমান দায়িত্ব', label_en: 'Current Role', value_bn: 'ইউপি সদস্য, ৭নং ওয়ার্ড', value_en: 'UP Member, Ward 7', sort_order: 1 },
  { label_bn: 'সাংগঠনিক পদবী', label_en: 'Leadership', value_bn: 'সভাপতি, ১নং রাজাপুর ইউনিয়ন বিএনপি', value_en: 'President, 1 No. Rajapur Union BNP', sort_order: 2 },
  { label_bn: 'নির্বাচনী এলাকা', label_en: 'Constituency', value_bn: '১নং রাজাপুর ইউনিয়ন', value_en: '1 No. Rajapur Union', sort_order: 3 },
  { label_bn: 'মূলমন্ত্র', label_en: 'Motto', value_bn: 'জনগণের সেবা করাই আমার রাজনীতি', value_en: 'Serving people is my politics', sort_order: 4 }
];

const DEFAULT_PROMISES = [
  {
    icon: 'road',
    title_bn: 'ইউনিয়নের সব কাঁচা রাস্তা পাকা ও কালভার্ট নির্মাণ',
    title_en: 'Paving rural roads & building culverts',
    desc_bn: 'প্রতিটি ওয়ার্ডে বর্ষায় চলাচল উপযোগী টেকসই রাস্তা, ব্রিজ ও ড্রেনেজ ব্যবস্থা গড়ে তোলা।',
    desc_en: 'Building durable all-weather roads, culverts, and drainage across every ward.',
    sort_order: 1
  },
  {
    icon: 'health',
    title_bn: 'গরীব ও অসহায়দের জন্য নিয়মিত বিনামূল্যে স্বাস্থ্যসেবা',
    title_en: 'Regular free healthcare for underprivileged families',
    desc_bn: 'মা, শিশু ও প্রবীণদের স্বাস্থ্যসেবা এবং জরুরি ওষুধ সহায়তায় বিশেষ উদ্যোগ।',
    desc_en: 'Special care for mothers, children, and seniors with essential medicine support.',
    sort_order: 2
  },
  {
    icon: 'education',
    title_bn: 'স্কুল, মাদ্রাসা ও মসজিদের অবকাঠামো উন্নয়ন',
    title_en: 'Developing schools, madrasas & mosques',
    desc_bn: 'শিক্ষা প্রতিষ্ঠানে বিশুদ্ধ পানি, নিরাপদ স্যানিটেশন এবং মেধাবী শিক্ষার্থীদের বৃত্তি সহায়তা।',
    desc_en: 'Clean drinking water, sanitation, and scholarships for deserving students.',
    sort_order: 3
  },
  {
    icon: 'agriculture',
    title_bn: 'কৃষকদের ন্যায্য অধিকার ও আধুনিক কৃষি সহায়তা',
    title_en: 'Fair support and resources for local farmers',
    desc_bn: 'সার, বীজ ও সেচ সুবিধা সহজলভ্য করা এবং কৃষিপণ্যের ন্যায্যমূল্য নিশ্চিত করা।',
    desc_en: 'Ensuring timely access to fertilizer, seeds, irrigation, and fair market prices.',
    sort_order: 4
  },
  {
    icon: 'youth',
    title_bn: 'বেকার তরুণদের কারিগরি ও কম্পিউটার প্রশিক্ষণ',
    title_en: 'Vocational & IT training for local youth',
    desc_bn: 'মাদকমুক্ত সমাজ গঠন এবং যুবসমাজকে আত্মকর্মসংস্থানে দক্ষ করে তোলা।',
    desc_en: 'Building a drug-free society and empowering youth through self-employment skills.',
    sort_order: 5
  },
  {
    icon: 'shield',
    title_bn: 'স্বচ্ছ, ন্যায়ভিত্তিক ও দুর্নীতিমুক্ত ইউনিয়ন পরিষদ',
    title_en: 'Transparent, just & corruption-free Union Parishad',
    desc_bn: 'সকল সরকারি ভাতা, বরাদ্দ ও নাগরিক সেবা হয়রানিমুক্তভাবে প্রকৃত হকদারের হাতে পৌঁছে দেওয়া।',
    desc_en: 'Delivering all public allowances, budgets, and citizen services transparently.',
    sort_order: 6
  }
];

const DEFAULT_POSTS = [
  {
    slug: 'rajapur-bazaar-mass-outreach',
    title_bn: '১নং রাজাপুর ইউনিয়নের বাজারে ব্যাপক গণসংযোগ ও কুশল বিনিময়',
    title_en: 'Mass outreach and greetings across 1 No. Rajapur Union Bazaar',
    excerpt_bn: 'সন্ধ্যায় স্থানীয় বাজারের ব্যবসায়ী, দোকানদার ও সাধারণ ভোটারদের সাথে আন্তরিক কুশল বিনিময় ও দোয়া প্রার্থনা করেন মোঃ শাহজাহান বেপারী।',
    excerpt_en: 'Md. Shahjahan Bepari met local shopkeepers, traders, and voters across the evening bazaar to exchange greetings and seek prayers.',
    body_bn: '১নং রাজাপুর ইউনিয়নের বিভিন্ন হাট-বাজারে সাধারণ মানুষ, ক্ষুদ্র ব্যবসায়ী ও প্রবীণ মুরুব্বীদের সাথে সরাসরি সাক্ষাৎ ও গণসংযোগ করেছেন চেয়ারম্যান পদপ্রার্থী মোঃ শাহজাহান বেপারী।\n\nগণসংযোগকালে তিনি এলাকার বিভিন্ন রাস্তাঘাট, বাজারের পরিবেশ উন্নয়ন ও নাগরিক সেবার মান বাড়ানোর বিষয়ে এলাকাবাসীর মতামত শোনেন এবং সকলের দোয়া ও সমর্থন কামনা করেন।',
    body_en: 'Chairman candidate Md. Shahjahan Bepari conducted a warm door-to-door and bazaar outreach across 1 No. Rajapur Union, greeting shopkeepers, elders, and residents.\n\nDuring the visit, he listened closely to community feedback on local roads, market infrastructure, and citizen services, asking for everyone’s prayers and support.',
    image: '/uploads/campaign/evening-outreach.jpg',
    published_at: '2026-12-04',
    is_published: 1
  },
  {
    slug: 'mosque-gathering-rajapur-union',
    title_bn: 'স্থানীয় মসজিদে মুসল্লি ও এলাকাবাসীর সাথে মতবিনিময় ও দোয়া',
    title_en: 'Community discussion and prayer gathering at local mosque',
    excerpt_bn: 'নামাজ শেষে স্থানীয় মসজিদে উপস্থিত মুসল্লি ও প্রবীণদের সামনে ১নং রাজাপুর ইউনিয়নের উন্নয়ন পরিকল্পনা তুলে ধরেন মোঃ শাহজাহান বেপারী।',
    excerpt_en: 'Following prayers at the local mosque, Md. Shahjahan Bepari shared his vision for service, development, and justice in 1 No. Rajapur Union.',
    body_bn: 'স্থানীয় জামে মসজিদে নামাজ শেষে উপস্থিত মুসল্লি, আলেম-ওলামা এবং এলাকার গণ্যমান্য ব্যক্তিবর্গের সাথে মতবিনিময় করেন ১নং রাজাপুর ইউনিয়ন পরিষদের চেয়ারম্যান পদপ্রার্থী মোঃ শাহজাহান বেপারী।\n\nএ সময় তিনি ন্যায়বিচার প্রতিষ্ঠা, সামাজিক সম্প্রীতি রক্ষা এবং স্বচ্ছতার সাথে ইউনিয়নের উন্নয়ন কাজ এগিয়ে নেওয়ার অঙ্গীকার ব্যক্ত করে সকলের দোয়া কামনা করেন।',
    body_en: 'After congregational prayers at the local mosque, Chairman candidate Md. Shahjahan Bepari addressed local worshippers, religious scholars, and elders.\n\nHe reiterated his pledge to uphold justice, preserve social harmony, and lead transparent community development across every ward of 1 No. Rajapur Union.',
    image: '/uploads/campaign/mosque-gathering.jpg',
    published_at: '2026-12-04',
    is_published: 1
  },
  {
    slug: 'pharmacy-traders-visit-rajapur',
    title_bn: 'এলাকার ব্যবসায়ী ও ফার্মেসি মালিকদের সাথে সৌজন্য সাক্ষাৎ',
    title_en: 'Courtesy visit with local pharmacists and bazaar traders',
    excerpt_bn: 'বাজারের ফার্মেসি ও দোকানগুলোতে ঘুরে স্থানীয় ব্যবসায়ী ও সাধারণ মানুষের খোঁজখবর নেন এবং ইউনিয়নের স্বাস্থ্যসেবা নিয়ে আলোচনা করেন।',
    excerpt_en: 'Visited local pharmacies and shops to check in with business owners and discuss accessible rural healthcare initiatives.',
    body_bn: '১নং রাজাপুর বাজারের ফার্মেসি ও বিভিন্ন ব্যবসাপ্রতিষ্ঠান পরিদর্শন করে ব্যবসায়ীদের সাথে সৌজন্য সাক্ষাৎ করেছেন মোঃ শাহজাহান বেপারী।\n\nএলাকার সাধারণ মানুষের প্রাথমিক স্বাস্থ্যসেবা সহজলভ্য করা এবং বাজারের নিরাপত্তা ও পরিচ্ছন্নতা বজায় রাখার বিষয়ে ব্যবসায়ীদের সাথে ফলপ্রসূ আলোচনা হয়।',
    body_en: 'Md. Shahjahan Bepari visited pharmacies and shops in 1 No. Rajapur Bazar to exchange greetings with local entrepreneurs and residents.\n\nProductive discussions were held on expanding primary healthcare access for low-income families and improving bazaar cleanliness and safety.',
    image: '/uploads/campaign/pharmacy-greeting.jpg',
    published_at: '2026-12-02',
    is_published: 1
  },
  {
    slug: 'rajapur-union-public-rally',
    title_bn: '১নং রাজাপুর ইউনিয়নে জনগণের স্বতঃস্ফূর্ত অংশগ্রহণে গণমিছিল',
    title_en: 'Spontaneous public rally with residents of 1 No. Rajapur Union',
    excerpt_bn: 'সর্বস্তরের নেতাকর্মী ও সাধারণ জনগণকে সাথে নিয়ে এলাকায় গণমিছিল ও প্রচারণা কার্যক্রমে নেতৃত্ব দেন মোঃ শাহজাহান বেপারী।',
    excerpt_en: 'Md. Shahjahan Bepari led a vibrant public march and campaign rally alongside enthusiastic residents and supporters.',
    body_bn: '১নং রাজাপুর ইউনিয়নের সর্বস্তরের জনগণ ও নেতাকর্মীদের স্বতঃস্ফূর্ত অংশগ্রহণে এক বর্ণাঢ্য গণমিছিল অনুষ্ঠিত হয়েছে।\n\nমিছিলে নেতৃত্ব দিয়ে মোঃ শাহজাহান বেপারী বলেন, “জনগণের সেবা করাই আমার রাজনীতি। সবাই মিলে একটি সুন্দর, নিরাপদ ও উন্নত রাজাপুর ইউনিয়ন গড়ে তুলব — ইনশাআল্লাহ।”',
    body_en: 'A vibrant public rally was held with the enthusiastic participation of residents and supporters across 1 No. Rajapur Union.\n\nLeading the procession, Md. Shahjahan Bepari stated: “Serving the people is my politics. Together we will build a peaceful, safe, and developed Rajapur Union — InshaAllah.”',
    image: '/uploads/campaign/rally-march.jpg',
    published_at: '2026-12-02',
    is_published: 1
  }
];

const DEFAULT_GALLERY = [
  { type: 'photo', image: '/uploads/campaign/banner-poster.jpg', video_url: '', caption_bn: 'নির্বাচনী ব্যানার — ১নং রাজাপুর ইউনিয়ন পরিষদ', caption_en: 'Campaign Banner — 1 No. Rajapur Union Parishad', is_featured: 1, sort_order: 1 },
  { type: 'photo', image: '/uploads/campaign/mosque-speech.jpg', video_url: '', caption_bn: 'মসজিদে এলাকাবাসীর উদ্দেশ্যে বক্তব্য', caption_en: 'Addressing residents at local mosque', is_featured: 0, sort_order: 2 },
  { type: 'photo', image: '/uploads/campaign/mosque-gathering.jpg', video_url: '', caption_bn: 'মুসল্লি ও মুরুব্বীদের সাথে মতবিনিময়', caption_en: 'Community meeting with worshippers and elders', is_featured: 0, sort_order: 3 },
  { type: 'photo', image: '/uploads/campaign/rally-march.jpg', video_url: '', caption_bn: 'জনগণের সাথে গণমিছিল ও প্রচারণা', caption_en: 'Leading public rally and campaign march', is_featured: 0, sort_order: 4 },
  { type: 'photo', image: '/uploads/campaign/pharmacy-greeting.jpg', video_url: '', caption_bn: 'স্থানীয় ফার্মেসি ও ব্যবসায়ীদের সাথে সাক্ষাৎ', caption_en: 'Greeting local pharmacists and traders', is_featured: 0, sort_order: 5 },
  { type: 'photo', image: '/uploads/campaign/market-hug-1.jpg', video_url: '', caption_bn: 'বাজারে ব্যবসায়ীদের সাথে আন্তরিক কোলাকুলি', caption_en: 'Warm embrace with local shopkeeper', is_featured: 0, sort_order: 6 },
  { type: 'photo', image: '/uploads/campaign/market-handshake-1.jpg', video_url: '', caption_bn: 'চায়ের দোকানে এলাকাবাসীর সাথে কুশল বিনিময়', caption_en: 'Exchanging greetings at local tea stall', is_featured: 0, sort_order: 7 },
  { type: 'photo', image: '/uploads/campaign/evening-outreach.jpg', video_url: '', caption_bn: 'সন্ধ্যায় বাজারে গণসংযোগ ও দোয়া প্রার্থনা', caption_en: 'Evening mass outreach at the bazaar', is_featured: 0, sort_order: 8 },
  { type: 'photo', image: '/uploads/campaign/shop-visit-1.jpg', video_url: '', caption_bn: 'দোকানদার ও তরুণদের সাথে সৌজন্য সাক্ষাৎ', caption_en: 'Visiting local shops and youth', is_featured: 0, sort_order: 9 },
  { type: 'photo', image: '/uploads/campaign/market-hug-2.jpg', video_url: '', caption_bn: 'মুরুব্বীদের সাথে ভালোবাসা ও দোয়া বিনিময়', caption_en: 'Heartfelt greetings with village elders', is_featured: 0, sort_order: 10 },
  { type: 'photo', image: '/uploads/campaign/pharmacy-handshake.jpg', video_url: '', caption_bn: 'বাজারে ফার্মেসি পরিদর্শন ও শুভেচ্ছা বিনিময়', caption_en: 'Visiting pharmacy owners in the market', is_featured: 0, sort_order: 11 },
  { type: 'photo', image: '/uploads/campaign/tea-stall-hug.jpg', video_url: '', caption_bn: 'এলাকাবাসীর ভালোবাসা ও সমর্থন', caption_en: 'Warm support from local citizens', is_featured: 0, sort_order: 12 },
  { type: 'photo', image: '/uploads/campaign/bazaar-talk.jpg', video_url: '', caption_bn: 'ক্ষুদ্র ব্যবসায়ীদের খোঁজখবর গ্রহণ', caption_en: 'Listening to small business owners', is_featured: 0, sort_order: 13 }
];

// ==================== Unified Dual Driver (PostgreSQL on Vercel / SQLite Local) ====================
let pgPool = null;
let sqliteDb = null;

if (USE_PG) {
  const { Pool } = require('pg');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 20000
  });
} else {
  const { DatabaseSync } = require('node:sqlite');
  const DATA_DIR = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  sqliteDb = new DatabaseSync(path.join(DATA_DIR, 'union_cms.sqlite'));
  sqliteDb.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
}

function toPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

async function all(sql, params = []) {
  if (USE_PG) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows;
  }
  return sqliteDb.prepare(sql).all(...params);
}

async function get(sql, params = []) {
  if (USE_PG) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows[0] || null;
  }
  return sqliteDb.prepare(sql).get(...params) || null;
}

async function run(sql, params = []) {
  if (USE_PG) {
    const res = await pgPool.query(toPgSql(sql), params);
    return { rowCount: res.rowCount, rows: res.rows };
  }
  const info = sqliteDb.prepare(sql).run(...params);
  return { rowCount: info.changes, lastInsertRowid: info.lastInsertRowid };
}

async function insertAndGet(table, cols, values) {
  const placeholders = cols.map(() => '?').join(', ');
  if (USE_PG) {
    const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`;
    const res = await pgPool.query(toPgSql(sql), values);
    return res.rows[0];
  }
  const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
  const info = sqliteDb.prepare(sql).run(...values);
  return sqliteDb.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(info.lastInsertRowid);
}

async function initSchema() {
  if (USE_PG) {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS bio_facts (
        id SERIAL PRIMARY KEY,
        label_bn TEXT NOT NULL DEFAULT '',
        label_en TEXT NOT NULL DEFAULT '',
        value_bn TEXT NOT NULL DEFAULT '',
        value_en TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS promises (
        id SERIAL PRIMARY KEY,
        icon TEXT NOT NULL DEFAULT 'shield',
        title_bn TEXT NOT NULL DEFAULT '',
        title_en TEXT NOT NULL DEFAULT '',
        desc_bn TEXT NOT NULL DEFAULT '',
        desc_en TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title_bn TEXT NOT NULL DEFAULT '',
        title_en TEXT NOT NULL DEFAULT '',
        excerpt_bn TEXT NOT NULL DEFAULT '',
        excerpt_en TEXT NOT NULL DEFAULT '',
        body_bn TEXT NOT NULL DEFAULT '',
        body_en TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '',
        published_at TEXT NOT NULL DEFAULT '',
        is_published INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
      );
      CREATE TABLE IF NOT EXISTS gallery_items (
        id SERIAL PRIMARY KEY,
        type TEXT NOT NULL DEFAULT 'photo',
        image TEXT NOT NULL DEFAULT '',
        video_url TEXT NOT NULL DEFAULT '',
        caption_bn TEXT NOT NULL DEFAULT '',
        caption_en TEXT NOT NULL DEFAULT '',
        is_featured INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        message TEXT NOT NULL,
        lang TEXT NOT NULL DEFAULT 'bn',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
      );
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
        expires_at BIGINT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        mime_type TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
      );
    `);
  } else {
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS bio_facts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        label_bn TEXT NOT NULL DEFAULT '',
        label_en TEXT NOT NULL DEFAULT '',
        value_bn TEXT NOT NULL DEFAULT '',
        value_en TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS promises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        icon TEXT NOT NULL DEFAULT 'shield',
        title_bn TEXT NOT NULL DEFAULT '',
        title_en TEXT NOT NULL DEFAULT '',
        desc_bn TEXT NOT NULL DEFAULT '',
        desc_en TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        title_bn TEXT NOT NULL DEFAULT '',
        title_en TEXT NOT NULL DEFAULT '',
        excerpt_bn TEXT NOT NULL DEFAULT '',
        excerpt_en TEXT NOT NULL DEFAULT '',
        body_bn TEXT NOT NULL DEFAULT '',
        body_en TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '',
        published_at TEXT NOT NULL DEFAULT '',
        is_published INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS gallery_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL DEFAULT 'photo',
        image TEXT NOT NULL DEFAULT '',
        video_url TEXT NOT NULL DEFAULT '',
        caption_bn TEXT NOT NULL DEFAULT '',
        caption_en TEXT NOT NULL DEFAULT '',
        is_featured INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        message TEXT NOT NULL,
        lang TEXT NOT NULL DEFAULT 'bn',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        admin_id INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        mime_type TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  }
}

async function seedIfEmpty() {
  const sRow = await get('SELECT COUNT(*) as c FROM settings');
  if (Number(sRow.c) === 0) {
    await updateSettings(DEFAULT_SETTINGS);
  }

  if (Number((await get('SELECT COUNT(*) as c FROM bio_facts')).c) === 0) {
    for (const f of DEFAULT_FACTS) {
      await run(
        'INSERT INTO bio_facts (label_bn, label_en, value_bn, value_en, sort_order) VALUES (?, ?, ?, ?, ?)',
        [f.label_bn, f.label_en, f.value_bn, f.value_en, f.sort_order]
      );
    }
  }

  if (Number((await get('SELECT COUNT(*) as c FROM promises')).c) === 0) {
    for (const p of DEFAULT_PROMISES) {
      await run(
        'INSERT INTO promises (icon, title_bn, title_en, desc_bn, desc_en, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)',
        [p.icon, p.title_bn, p.title_en, p.desc_bn, p.desc_en, p.sort_order]
      );
    }
  }

  if (Number((await get('SELECT COUNT(*) as c FROM posts')).c) === 0) {
    for (const p of DEFAULT_POSTS) {
      await run(
        'INSERT INTO posts (slug, title_bn, title_en, excerpt_bn, excerpt_en, body_bn, body_en, image, published_at, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [p.slug, p.title_bn, p.title_en, p.excerpt_bn, p.excerpt_en, p.body_bn, p.body_en, p.image, p.published_at, p.is_published]
      );
    }
  }

  if (Number((await get('SELECT COUNT(*) as c FROM gallery_items')).c) === 0) {
    for (const g of DEFAULT_GALLERY) {
      await run(
        'INSERT INTO gallery_items (type, image, video_url, caption_bn, caption_en, is_featured, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)',
        [g.type, g.image, g.video_url, g.caption_bn, g.caption_en, g.is_featured, g.sort_order]
      );
    }
  }

  if (Number((await get('SELECT COUNT(*) as c FROM messages')).c) === 0) {
    await run(
      'INSERT INTO messages (name, phone, message, lang, is_read) VALUES (?, ?, ?, ?, ?)',
      [
        'মোঃ রফিকুল ইসলাম',
        '01711223344',
        'আসসালামু আলাইকুম। আমাদের ১নং রাজাপুর ইউনিয়নের রাস্তার সংস্কারের জন্য আপনার কাছে অনুরোধ রইলো। আপনার জন্য দোয়া করি।',
        'bn',
        0
      ]
    );
  }

  if (Number((await get('SELECT COUNT(*) as c FROM admins')).c) === 0) {
    await run(
      'INSERT INTO admins (username, email, password_hash) VALUES (?, ?, ?)',
      ['admin', 'admin@rajapur.local', hashPassword('admin123')]
    );
  }
}

let readyPromise = null;
function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await initSchema();
      await seedIfEmpty();
    })().catch(err => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

async function getSettings() {
  const rows = await all('SELECT key, value FROM settings');
  const map = { ...DEFAULT_SETTINGS };
  for (const r of rows) map[r.key] = r.value;
  return map;
}

async function updateSettings(entries) {
  for (const [k, v] of Object.entries(entries)) {
    if (v === undefined || v === null) continue;
    if (USE_PG) {
      await run(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
        [k, String(v)]
      );
    } else {
      await run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [k, String(v)]);
    }
  }
}

async function resetDemoData() {
  await run('DELETE FROM settings');
  await run('DELETE FROM bio_facts');
  await run('DELETE FROM promises');
  await run('DELETE FROM posts');
  await run('DELETE FROM gallery_items');
  await seedIfEmpty();
}

module.exports = {
  USE_PG,
  DEFAULT_SETTINGS,
  ensureReady,
  all,
  get,
  run,
  insertAndGet,
  getSettings,
  updateSettings,
  resetDemoData
};
