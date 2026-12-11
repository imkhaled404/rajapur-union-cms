const crypto = require('crypto');

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const BN_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];
const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function toBnDigits(input) {
  return String(input).replace(/\d/g, d => BN_DIGITS[Number(d)]);
}

function formatPromiseNum(index, lang = 'bn') {
  const padded = String(index + 1).padStart(2, '0');
  return lang === 'bn' ? toBnDigits(padded) : padded;
}

function formatDate(dateStr, lang = 'bn') {
  if (!dateStr) return '';
  const parts = String(dateStr).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const [y, m, d] = parts;
  if (lang === 'en') {
    return `${d} ${EN_MONTHS[m - 1] || ''} ${y}`;
  }
  return `${toBnDigits(d)} ${BN_MONTHS[m - 1] || ''} ${toBnDigits(y)}`;
}

function calcDaysLeft(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '11, 110, 79';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function slugify(str) {
  const ascii = String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (ascii) return ascii.slice(0, 80);
  return `post-${Date.now().toString(36)}`;
}

function extractYouTubeId(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/
  ];
  for (const p of patterns) {
    const m = trimmed.match(p);
    if (m) return m[1];
  }
  return '';
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const hash = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (hash.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(hash, keyBuf);
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

const PROMISE_ICONS = {
  road: {
    label_bn: 'রাস্তা ও অবকাঠামো',
    label_en: 'Roads & Infrastructure',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 8 4"/><path d="M20 20 16 4"/><path d="M12 6v2"/><path d="M12 11v2"/><path d="M12 16v3"/></svg>`
  },
  health: {
    label_bn: 'স্বাস্থ্যসেবা',
    label_en: 'Healthcare',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`
  },
  education: {
    label_bn: 'শিক্ষা ও স্কুল',
    label_en: 'Education & Schools',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v16H4.5A2.5 2.5 0 0 0 2 21V5.5Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v16h7.5a2.5 2.5 0 0 1 2.5 2V5.5Z"/></svg>`
  },
  agriculture: {
    label_bn: 'কৃষি ও কৃষক',
    label_en: 'Agriculture',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10"/><path d="M12 12c0-4 3-7 7-7 0 4-3 7-7 7Z"/><path d="M12 14c0-4-3-7-7-7 0 4 3 7 7 7Z"/></svg>`
  },
  youth: {
    label_bn: 'তরুণ ও প্রশিক্ষণ',
    label_en: 'Youth & Training',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m2 9 10-5 10 5-10 5-10-5Z"/><path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M22 9v6"/></svg>`
  },
  shield: {
    label_bn: 'স্বচ্ছতা ও নিরাপত্তা',
    label_en: 'Transparency & Security',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>`
  },
  water: {
    label_bn: 'বিশুদ্ধ পানি',
    label_en: 'Clean Water',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7 6.3 9.2A7 7 0 1 0 17.7 9.2L12 2.7Z"/></svg>`
  },
  electric: {
    label_bn: 'বিদ্যুৎ ও আলো',
    label_en: 'Electricity & Lighting',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z"/></svg>`
  },
  community: {
    label_bn: 'সমাজসেবা ও নারী',
    label_en: 'Community & Welfare',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
  },
  digital: {
    label_bn: 'ডিজিটাল সেবা',
    label_en: 'Digital Services',
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 18v3"/></svg>`
  }
};

function getPromiseIconSvg(key) {
  return (PROMISE_ICONS[key] || PROMISE_ICONS.shield).svg;
}

module.exports = {
  toBnDigits,
  formatPromiseNum,
  formatDate,
  calcDaysLeft,
  escapeHtml,
  hexToRgb,
  slugify,
  extractYouTubeId,
  hashPassword,
  verifyPassword,
  generateToken,
  PROMISE_ICONS,
  getPromiseIconSvg
};
