// Amounts in words for receipts and contracts: Algerian dinars, Arabic or French. Integers up to 999 999 999 999.
const AR_ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const AR_HUND = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
const ar999 = (n: number, beforeScale = false): string => {
  const h = Math.floor(n / 100), r = n % 100, out: string[] = [];
  if (h) out.push(beforeScale && h === 2 && r === 0 ? 'مائتا' : AR_HUND[h]);
  if (r) out.push(r < 20 ? AR_ONES[r] : r % 10 ? `${AR_ONES[r % 10]} و${AR_TENS[Math.floor(r / 10)]}` : AR_TENS[r / 10]);
  return out.join(' و');
};
/** 1 → ألف / 2 → ألفان / 3..10 → آلاف / more → "<n> ألف", the same for million and milliard. */
const arScale = (g: number, one: string, two: string, few: string) => (g === 1 ? one : g === 2 ? two : g <= 10 ? `${ar999(g)} ${few}` : `${ar999(g, true)} ${one}`);
const arWords = (n: number): string => {
  const g = [n % 1000, Math.floor(n / 1000) % 1000, Math.floor(n / 1e6) % 1000, Math.floor(n / 1e9)];
  // The last word stands right before "دينار": 200 → مائتا, 2000 → ألفا, 2 000 000 → مليونا (not مائتان / ألفان / مليونان).
  const lowest = g.findIndex(x => x > 0);
  const out: string[] = [];
  if (g[3]) out.push(lowest === 3 && g[3] === 2 ? 'مليارا' : arScale(g[3], 'مليار', 'ملياران', 'مليارات'));
  if (g[2]) out.push(lowest === 2 && g[2] === 2 ? 'مليونا' : arScale(g[2], 'مليون', 'مليونان', 'ملايين'));
  if (g[1]) out.push(lowest === 1 && g[1] === 2 ? 'ألفا' : arScale(g[1], 'ألف', 'ألفان', 'آلاف'));
  if (g[0]) out.push(lowest === 0 && g[0] === 200 ? 'مائتا' : ar999(g[0]));
  return out.join(' و');
};

const FR_U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const FR_T = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
const teen = (u: number) => (u < 17 ? FR_U[u] : `dix-${FR_U[u - 10]}`);
const fr100 = (n: number, last: boolean): string => {
  if (n < 17) return FR_U[n];
  if (n < 20) return `dix-${FR_U[n - 10]}`;
  if (n < 70) { const u = n % 10; return FR_T[Math.floor(n / 10)] + (u === 1 ? ' et un' : u ? `-${FR_U[u]}` : ''); }
  if (n < 80) return n === 71 ? 'soixante et onze' : `soixante-${teen(n - 60)}`;
  return n === 80 ? (last ? 'quatre-vingts' : 'quatre-vingt') : `quatre-vingt-${teen(n - 80)}`;
};
const fr999 = (n: number, last: boolean): string => {
  const h = Math.floor(n / 100), r = n % 100, out: string[] = [];
  if (h) out.push(h === 1 ? 'cent' : `${FR_U[h]} cent${r === 0 && last ? 's' : ''}`);
  if (r) out.push(fr100(r, last));
  return out.join(' ');
};
const frWords = (n: number): string => {
  const g = [n % 1000, Math.floor(n / 1000) % 1000, Math.floor(n / 1e6) % 1000, Math.floor(n / 1e9)];
  const out: string[] = [];
  if (g[3]) out.push(`${fr999(g[3], false)} milliard${g[3] > 1 ? 's' : ''}`);
  if (g[2]) out.push(`${fr999(g[2], false)} million${g[2] > 1 ? 's' : ''}`);
  if (g[1]) out.push(g[1] === 1 ? 'mille' : `${fr999(g[1], false)} mille`);
  if (g[0]) out.push(fr999(g[0], true));
  return out.join(' ');
};

/** "450000" → «أربعمائة وخمسون ألف دينار جزائري» / «quatre cent cinquante mille dinars algériens». Empty when not a usable whole amount. */
export function dinarsInWords(amount: string | number, lang: 'ar' | 'fr'): string {
  const n = typeof amount === 'number' ? amount : parseInt(String(amount).replace(/[\s\u00a0\u202f.]/g, '').split(',')[0].replace(/\D/g, ''), 10);
  if (!Number.isFinite(n) || n < 0 || n > 999_999_999_999) return '';
  if (lang === 'fr') {
    if (n === 0) return 'zéro dinar algérien';
    if (n === 1) return 'un dinar algérien';
    return `${frWords(n)} ${n % 1e6 === 0 ? 'de ' : ''}dinars algériens`;
  }
  if (n === 0) return 'صفر دينار جزائري';
  if (n === 1) return 'دينار جزائري واحد';
  if (n === 2) return 'ديناران جزائريان';
  const r = n % 100;
  return `${arWords(n)} ${r >= 3 && r <= 10 ? 'دنانير جزائرية' : 'دينار جزائري'}`;
}
/** 450000 → "450 000" (non-breaking spaces). */
export const groupDigits = (amount: string): string => {
  const d = String(amount).replace(/[\s\u00a0\u202f]/g, '').split(',')[0].replace(/\D/g, '');
  return d ? d.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') : '';
};
