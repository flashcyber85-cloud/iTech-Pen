// "كشف الراتب / Fiche de paie": French (default, as the supplied spreadsheet) or Arabic.
// The calculation follows that spreadsheet: gross = sum of the pay lines, total deductions = sum of the deduction
// lines, net = gross − total deductions. Money is handled in whole centimes so sums never drift.
// Everything is inline-styled so the preview, the print and the Word export look the same.
import { dinarsInWords } from './numwords';
import { headerAlign } from './talab';
import { CV, fontStack, paperOf } from './model';
import { payWording } from './pay-ideas';

export type PayLang = 'fr' | 'ar';
export type PayRow = { /** key of a ready line: its name follows the language until it is retyped */ k?: string; d?: string; a: string };
export type PayInfo = { l: string; v: string; /** 'e': belongs to the employer block of the sea-trade sheet */ g?: 'e' };
type L2 = Record<PayLang, string>;

export const payLang = (k: Record<string, string>): PayLang => (k.lang === 'ar' ? 'ar' : 'fr');

const LINES: Record<string, L2> = {
  base: { fr: 'Salaire de base', ar: 'الأجر القاعدي' },
  bonus: { fr: 'Primes et indemnités', ar: 'المنح والتعويضات' },
  other: { fr: 'Autres éléments', ar: 'عناصر أخرى' },
  contrib: { fr: 'Cotisations / retenues', ar: 'الاشتراكات / الاقتطاعات' },
  otherded: { fr: 'Autres retenues', ar: 'اقتطاعات أخرى' },
  ss: { fr: 'Retenue SS', ar: 'اقتطاع الضمان الاجتماعي' },
  fnpos: { fr: 'Retenue FNPOS', ar: 'اقتطاع FNPOS' },
};
const DEFAULT_ROWS = { gains: ['base', 'bonus', 'other'], deds: ['contrib', 'otherded'] };
/** The sea-trade sheets start with the lines of the supplied model: base salary, SS and FNPOS deductions (names only, no amount). */
const SEA_ROWS = { gains: ['base'], deds: ['ss', 'fnpos'] };
const isSea = (k: Record<string, string>) => !!PAY_TEMPLATES[k.template]?.sheet;
/** Labels of the sea-trade sheet's two blocks (employer, then employee); the values are typed. */
const SHEET_INFO: Record<string, Record<PayLang, [string, 'e' | ''][]>> = {
  ship: { fr: [['Activité', 'e'], ['Port', 'e'], ['N° employeur', 'e'], ['Date de naissance', ''], ['Lieu de naissance', ''], ['N° SS', '']], ar: [['النشاط', 'e'], ['الميناء', 'e'], ['رقم المستخدِم', 'e'], ['تاريخ الازدياد', ''], ['مكان الازدياد', ''], ['رقم الضمان الاجتماعي', '']] },
  farm: { fr: [['Activité', 'e'], ['Commune', 'e'], ['N° employeur', 'e'], ['Date de naissance', ''], ['Lieu de naissance', ''], ['N° SS', '']], ar: [['النشاط', 'e'], ['البلدية', 'e'], ['رقم المستخدِم', 'e'], ['تاريخ الازدياد', ''], ['مكان الازدياد', ''], ['رقم الضمان الاجتماعي', '']] },
  health: { fr: [['Activité', 'e'], ['N° d’agrément', 'e'], ['N° employeur', 'e'], ['Date de naissance', ''], ['Lieu de naissance', ''], ['N° SS', '']], ar: [['النشاط', 'e'], ['رقم الاعتماد', 'e'], ['رقم المستخدِم', 'e'], ['تاريخ الازدياد', ''], ['مكان الازدياد', ''], ['رقم الضمان الاجتماعي', '']] },
  school: { fr: [['Activité', 'e'], ['N° d’agrément', 'e'], ['N° employeur', 'e'], ['Date de naissance', ''], ['Lieu de naissance', ''], ['N° SS', '']], ar: [['النشاط', 'e'], ['رقم الاعتماد', 'e'], ['رقم المستخدِم', 'e'], ['تاريخ الازدياد', ''], ['مكان الازدياد', ''], ['رقم الضمان الاجتماعي', '']] },
};
/** The base-salary line also follows the employee's status. */
export const rowName = (r: PayRow, l: PayLang, k: Record<string, string> = {}) => r.d ?? (r.k === 'base' ? payWording(k, l).base : r.k ? LINES[r.k]?.[l] ?? '' : '');

const parse = <T>(json: string | undefined, ok: (x: any) => T | null): T[] | undefined => {
  try { const a = JSON.parse(json ?? ''); return Array.isArray(a) ? a.map(ok).filter((x): x is Awaited<T> & {} => x !== null) as T[] : undefined; } catch { return undefined; }
};
const s = (x: unknown) => (typeof x === 'string' ? x : '');
export const payRows = (k: Record<string, string>, list: 'gains' | 'deds'): PayRow[] =>
  parse<PayRow>(k[list], x => (x && typeof x === 'object' ? { ...(s(x.k) ? { k: s(x.k) } : {}), ...(typeof x.d === 'string' ? { d: x.d } : {}), a: s(x.a) } : null))
  ?? (isSea(k) ? SEA_ROWS : DEFAULT_ROWS)[list].map(key => ({ k: key, a: '' }));
export const payInfo = (k: Record<string, string>): PayInfo[] => parse<PayInfo>(k.info, x => (x && typeof x === 'object' ? { l: s(x.l), v: s(x.v), ...(x.g === 'e' ? { g: 'e' as const } : {}) } : null)) ?? (isSea(k) ? (SHEET_INFO[PAY_TEMPLATES[k.template].etype ?? 'ship'] ?? SHEET_INFO.ship)[payLang(k)].map(([l, g]) => ({ l, v: '', ...(g ? { g } : {}) })) : []);
export const savePayList = (k: Record<string, string>, list: 'gains' | 'deds' | 'info', rows: unknown[]) => { k[list] = JSON.stringify(rows); };
/** Employer types that have their own sheet templates. */
export const SHEET_ETYPES = Object.keys(SHEET_INFO);
/**
 * Leaving (or changing) a sheet profile: the info lines and pay / deduction lines that nobody filled go, so the plain
 * defaults (or the new profile's defaults) come back. Anything the user typed stays.
 */
export function dropSheetDefaults(k: Record<string, string>) {
  const labels = new Set(Object.values(SHEET_INFO).flatMap(x => [...x.fr, ...x.ar].map(r => r[0])));
  if (k.info !== undefined) { const keep = payInfo(k).filter(x => x.v.trim() || !labels.has(x.l.trim())); if (keep.length) savePayList(k, 'info', keep); else delete k.info; }
  for (const list of ['gains', 'deds'] as const) {
    if (k[list] === undefined) continue;
    const rows = payRows(k, list), def = SEA_ROWS[list];
    if (rows.length === def.length && rows.every((r, i) => r.k === def[i] && !r.a.trim())) delete k[list];
  }
}

/* ---------- amounts ---------- */
/** "3500", "3 500,50", "3,500.00", "٣٥٠٠" → centimes; '' → 0; anything else → null. */
export function cents(text: string): number | null {
  let t = text.replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660)).replace(/٫/g, '.').replace(/[\s  ٬]|DA|دج/gi, '');
  if (!t) return 0;
  const neg = t.startsWith('-'); if (neg) t = t.slice(1);
  if (!/^\d[\d.,]*$/.test(t)) return null;
  const seps = t.replace(/\d/g, '');
  let whole = t, frac = '';
  if (seps) {
    const last = Math.max(t.lastIndexOf('.'), t.lastIndexOf(',')), tail = t.slice(last + 1);
    // The last separator is the decimal one when 1 or 2 digits follow it; groups of three are thousands.
    if (tail.length <= 2) { whole = t.slice(0, last); frac = tail; }
    if (whole.split(/[.,]/).slice(1).some(g => g.length !== 3)) return null;
    if (frac && whole.includes(t[last])) return null;
  }
  const n = Number(whole.replace(/[.,]/g, '')) * 100 + Number(frac.padEnd(2, '0') || 0);
  return Number.isSafeInteger(n) && n <= 1e14 ? (neg ? -n : n) : null;
}
export function money(c: number, style: string | undefined): string {
  const [w, f] = (Math.abs(c) / 100).toFixed(2).split('.');
  const fr = style === 'space';
  return `${c < 0 ? '-' : ''}${w.replace(/\B(?=(\d{3})+(?!\d))/g, fr ? ' ' : ',')}${fr ? ',' : '.'}${f}`;
}
/** "9%" → 900 (hundredths of a percent); null when the text is not a percentage. */
const percent = (t: string) => { const m = t.replace(/\s/g, '').match(/^(\d{1,3}(?:[.,]\d{1,2})?)%$/); return m ? Math.round(Number(m[1].replace(',', '.')) * 100) : null; };

export type PayCell = { c: number | null; rate: string; typed: boolean };
/**
 * A deduction may be a percentage of the gross ("9%"); a pay line after the first may be a percentage of the first
 * one (the base salary). `bad` means something could not be read: no total is shown then, rather than a wrong one.
 */
export function payTotals(k: Record<string, string>) {
  let bad = false, any = false;
  const cell = (a: string, base: number | null): PayCell => {
    const typed = !!a.trim(), p = percent(a);
    if (typed) any = true;
    const c = p !== null ? (base === null ? null : Math.round(base * p / 10000)) : cents(a);
    if (c === null) bad = true;
    return { c, rate: p !== null ? `${p / 100}%` : '', typed };
  };
  const gr = payRows(k, 'gains');
  const first = gr.length ? cell(gr[0].a, null) : null;
  const gains = gr.map((r, n) => (n === 0 ? first! : cell(r.a, first!.c)));
  const gross = gains.reduce((t, x) => t + (x.c ?? 0), 0);
  const gainsBad = bad;
  const deds = payRows(k, 'deds').map(r => cell(r.a, gainsBad ? null : gross));
  const total = deds.reduce((t, x) => t + (x.c ?? 0), 0);
  return { gains, deds, gross, total, net: gross - total, bad, any };
}
export function netWords(c: number, l: PayLang): string {
  if (c < 0) return '';
  const whole = dinarsInWords(Math.floor(c / 100), l), rest = c % 100;
  if (!whole || !rest) return whole;
  return l === 'fr' ? `${whole} et ${rest} centime${rest > 1 ? 's' : ''}` : `${whole} و ${rest} سنتيما`;
}

/* ---------- templates ---------- */
type Look = {
  name: [string, string, string]; main: string; head: string; tint: string; line: string;
  /** title: filled band, underlined text or boxed text */
  title: 'band' | 'rule' | 'box'; grid: 'all' | 'rows'; solid: boolean; side?: boolean; duo?: boolean;
  /** one centred table (employer, employee, amounts) and a short signature, as the sea-trade model; frame around the page */
  sheet?: boolean; frame?: 'double' | 'single' | 'none'; labelFill?: boolean; /** employer type this sheet is made for (chosen with the template when none is set) */ etype?: string;
};
export const PAY_TEMPLATES: Record<string, Look> = {
  classic: { name: ['النموذج الأصلي (أزرق)', 'Modèle d’origine (bleu)', 'Original (blue)'], main: '#1F4E78', head: '#5B86A6', tint: '#D9EAF7', line: '#A6A6A6', title: 'band', grid: 'all', solid: true },
  emerald: { name: ['أخضر', 'Émeraude', 'Emerald'], main: '#14604A', head: '#4E8F79', tint: '#DDF0E8', line: '#9DB8AE', title: 'band', grid: 'all', solid: true },
  plain: { name: ['أبيض وأسود (اقتصادي)', 'Noir et blanc (économique)', 'Black and white'], main: '#000000', head: '#000000', tint: '#FFFFFF', line: '#000000', title: 'box', grid: 'all', solid: false },
  modern: { name: ['عصري', 'Moderne', 'Modern'], main: '#3B3F8F', head: '#3B3F8F', tint: '#F1F2FA', line: '#D5D7EA', title: 'rule', grid: 'rows', solid: false },
  side: { name: ['جدولان متقابلان', 'Gains et retenues côte à côte', 'Side by side'], main: '#6B2737', head: '#9A5263', tint: '#F6E6EA', line: '#BBA3A9', title: 'band', grid: 'all', solid: true, side: true },
  amber: { name: ['برتقالي دافئ', 'Ambre', 'Amber'], main: '#B45309', head: '#D08A3C', tint: '#FDF0E0', line: '#D9B98F', title: 'band', grid: 'all', solid: true },
  slate: { name: ['رمادي هادئ (خطوط أفقية)', 'Ardoise sobre (lignes simples)', 'Calm slate (plain rows)'], main: '#37474F', head: '#78909C', tint: '#ECEFF1', line: '#B0BEC5', title: 'rule', grid: 'rows', solid: false },
  violet: { name: ['بنفسجي: جدولان متقابلان', 'Violet : gains et retenues côte à côte', 'Violet side by side'], main: '#5B2C83', head: '#8E63B0', tint: '#F0E8F7', line: '#BCA7CF', title: 'band', grid: 'all', solid: true, side: true },
  teal: { name: ['سماوي (إطار العنوان)', 'Turquoise (titre encadré)', 'Teal (boxed title)'], main: '#00796B', head: '#4DA79B', tint: '#E0F2F1', line: '#9CCBC5', title: 'box', grid: 'rows', solid: false },
  sea: { name: ['الصيد والملاحة البحرية', 'Pêche et navigation maritime', 'Fishing and maritime'], main: '#000000', head: '#000000', tint: '#FFFFFF', line: '#000000', title: 'rule', grid: 'all', solid: false, sheet: true, frame: 'double', etype: 'ship' },
  seablue: { name: ['بحري أزرق (شريط الشهر)', 'Marine bleu (bandeau du mois)', 'Navy blue (month banner)'], main: '#0B3C5D', head: '#0B3C5D', tint: '#E3EEF6', line: '#9DB6C9', title: 'rule', grid: 'all', solid: true, sheet: true, frame: 'single', labelFill: true, etype: 'ship' },
  seagreen: { name: ['بحري أخضر (خطوط أفقية)', 'Marine vert (lignes simples)', 'Sea green (plain rows)'], main: '#0E6655', head: '#0E6655', tint: '#E4F2EE', line: '#9FC4BA', title: 'rule', grid: 'rows', solid: false, sheet: true, frame: 'none', labelFill: true, etype: 'ship' },
  seaduo: { name: ['البحري: نسختان في ورقة A4', 'Marine : deux exemplaires sur une A4', 'Maritime: two copies on one A4'], main: '#000000', head: '#000000', tint: '#FFFFFF', line: '#000000', title: 'rule', grid: 'all', solid: false, sheet: true, frame: 'single', duo: true, etype: 'ship' },
  farm: { name: ['فلاحي (أخضر زيتي)', 'Agricole (vert olive)', 'Farm (olive green)'], main: '#4B6B1F', head: '#4B6B1F', tint: '#EEF3E2', line: '#A9BC84', title: 'rule', grid: 'all', solid: true, sheet: true, frame: 'double', labelFill: true, etype: 'farm' },
  health: { name: ['طبي (سماوي)', 'Santé (turquoise)', 'Health (teal)'], main: '#00798C', head: '#00798C', tint: '#E0F2F5', line: '#8CC4CC', title: 'rule', grid: 'all', solid: true, sheet: true, frame: 'single', labelFill: true, etype: 'health' },
  school: { name: ['تعليمي (عنابي)', 'Enseignement (bordeaux)', 'Education (burgundy)'], main: '#7A1F3D', head: '#7A1F3D', tint: '#F6E8EC', line: '#C79AA9', title: 'rule', grid: 'rows', solid: false, sheet: true, frame: 'double', labelFill: true, etype: 'school' },
  duo: { name: ['نسختان في ورقة A4', 'Deux exemplaires sur une A4', 'Two copies on one A4'], main: '#1F4E78', head: '#5B86A6', tint: '#D9EAF7', line: '#A6A6A6', title: 'band', grid: 'all', solid: true, duo: true },
};
export const payTemplate = (k: Record<string, string>) => (PAY_TEMPLATES[k.template] ? k.template : 'classic');
export const payColor = (k: Record<string, string>) => (/^#[0-9a-f]{6}$/i.test(k.color ?? '') ? k.color : PAY_TEMPLATES[payTemplate(k)].main);
const mix = (hex: string, white: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - white) + 255 * white).toString(16).padStart(2, '0')).join('');

export const PAY_FOOT: L2 = { fr: 'Modèle simplifié – À compléter selon les éléments réels de paie', ar: 'نموذج مبسط – يُستكمل حسب العناصر الفعلية للأجر' };
const W = {
  fr: { title: 'FICHE DE PAIE', sub: 'Montants en dinars algériens (DA)', company: 'Entreprise', name: 'Nom et prénom', job: 'Poste occupé', period: 'Mois / Année', pay: 'ÉLÉMENTS DE RÉMUNÉRATION', ded: 'RETENUES', no: 'N°', des: 'Désignation', amt: 'Montant (DA)', gross: 'SALAIRE BRUT', total: 'TOTAL DES RETENUES', net: 'NET À PAYER', totalShort: 'TOTAL', date: 'Date de paiement', boss: 'Signature de l’employeur', worker: 'Signature de l’employé', words: 'Arrêtée la présente fiche de paie à la somme nette de : ', notes: 'Observations', state: 'République Algérienne Démocratique et Populaire', c1: 'Exemplaire de l’employé', c2: 'Exemplaire de l’employeur', colon: ' :' },
  ar: { title: 'كشف الراتب', sub: 'المبالغ بالدينار الجزائري (دج)', company: 'المؤسسة', name: 'الاسم واللقب', job: 'المنصب المشغول', period: 'الشهر / السنة', pay: 'عناصر الأجر', ded: 'الاقتطاعات', no: 'رقم', des: 'البيان', amt: 'المبلغ (دج)', gross: 'الأجر الخام', total: 'مجموع الاقتطاعات', net: 'الصافي للدفع', totalShort: 'المجموع', date: 'تاريخ الدفع', boss: 'إمضاء المستخدِم', worker: 'إمضاء العامل', words: 'حدد صافي هذا الكشف بمبلغ: ', notes: 'ملاحظات', state: 'الجمهورية الجزائرية الديمقراطية الشعبية', c1: 'نسخة العامل', c2: 'نسخة المستخدِم', colon: ':' },
};
const date = (iso: string | undefined, l: PayLang) => { const m = (iso ?? '').match(/^(\d{4})-(\d\d)-(\d\d)$/); return m ? (l === 'ar' ? `${m[1]}/${m[2]}/${m[3]}` : `${m[3]}/${m[2]}/${m[1]}`) : ''; };

export const PAY_SIZE = 14;
/** The footer line is on by default, except on the sea-trade sheets (the model has none). */
export const payFoot = (k: Record<string, string>) => (isSea(k) ? k.foot === '1' : k.foot !== '0');
/**
 * Scale that keeps the sheet on one A4 page as lines are added (estimated from the number of rows). It stops at 0.62
 * so the text stays readable; a longer sheet then continues on a second page.
 */
export function payDensity(k: Record<string, string>, pw = 210, ph = 297) {
  const T = PAY_TEMPLATES[payTemplate(k)], g = payRows(k, 'gains').length, d = payRows(k, 'deds').length;
  const notes = k.notes?.trim() ? 1 + k.notes.trim().split('\n').reduce((t, x) => t + Math.max(1, Math.ceil(x.length / 80)), 0) * 0.7 : 0;
  const rows = payInfo(k).length + (T.sheet ? 3 : 0) + (T.side ? Math.max(g, d) : g + d) + notes + (k.words === '1' ? 1.5 : 0) + (k.header === '1' ? 1 : 0);
  const size = Math.min(17, Math.max(11, Number(k.size) || PAY_SIZE)) / PAY_SIZE;
  // The sheet scales with the paper (A5 = 0.7 of A4); the room follows the paper height.
  const ps = Math.min(pw / 210, ph / 297), fixed = T.sheet ? 380 : T.side ? 460 : 560, room = (T.duo ? (payLang(k) === 'ar' ? 405 : 440) : 1010) * ph / 297;
  const need = (fixed + rows * 32) * size * ps;
  return Math.max(T.duo ? 0.5 : 0.62, Math.min(1, room / need)) * size * ps;
}

/** `word`: no outer padding (the Word page margin plays that role). */
export function renderPay(cv: CV, word = false): string {
  // Word lays tables out taller than the browser: two copies would be unreadably small, so Word gets one full-size copy.
  const k = word && PAY_TEMPLATES[payTemplate(cv.pay)].duo ? { ...cv.pay, template: 'classic' } : cv.pay, l = payLang(k), w = payWording(k, l), t = { ...W[l], company: w.employer, job: w.job, gross: w.gross, boss: w.boss, worker: w.worker, c1: w.copyWorker, c2: w.copyBoss, bossShort: w.bossShort }, ar = l === 'ar', T = PAY_TEMPLATES[payTemplate(k)];
  const dir = ar ? 'rtl' : 'ltr', start = ar ? 'right' : 'left', end = ar ? 'left' : 'right';
  const e = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const own = payColor(k) !== T.main, main = payColor(k);
  const head = own ? mix(main, 0.25) : T.head, tint = own && T.tint !== '#FFFFFF' ? mix(main, 0.85) : T.tint;
  const scale = payDensity(k, paperOf(cv).w, paperOf(cv).h) * (word ? 0.9 : 1), size = PAY_SIZE * scale;
  const px = (n: number) => `${Math.round(n * scale * 10) / 10}px`;
  const stack = fontStack(k.font || (ar ? 'arial' : 'arial')).replace(/"/g, "'");
  const totals = payTotals(k);
  const fmt = (c: number) => `<span dir="ltr">${e(money(c, k.numfmt))}</span>`;
  const sum = (c: number) => (totals.bad ? '—' : totals.any ? fmt(c) : '&nbsp;');

  const border = T.grid === 'all' ? `border:1px solid ${T.line}` : `border:0;border-bottom:1px solid ${T.line}`;
  const td = (html: string, style = '', attrs = '') => `<td ${attrs} style="${border};padding:${px(5)} ${px(7)};line-height:1.35;vertical-align:middle;${style}">${html}</td>`;
  const table = (body: string, top = 16, extra = '') => `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed;margin-top:${px(top)};${extra}">${body}</table>`;
  const fill = (bg: string) => `background:${bg};background-color:${bg};`;
  const solid = (bg: string) => (T.solid ? `${fill(bg)}color:#fff;` : `color:${main};`);
  const soft = `${T.tint === '#FFFFFF' ? '' : fill(tint)}color:${main};font-weight:bold;`;
  const P = (style: string, html: string, align = start) => `<p align="${align}" style="margin:0;line-height:1.35;text-align:${align};${style}">${html}</p>`;

  const title = T.title === 'band' ? table(`<tr><td align="center" style="${fill(main)}color:#fff;text-align:center;padding:${px(11)};font-size:${px(27)};font-weight:bold">${e(t.title)}</td></tr>`, 0)
    : T.title === 'box' ? table(`<tr><td align="center" style="border:2px solid ${main};color:${main};text-align:center;padding:${px(9)};font-size:${px(24)};font-weight:bold">${e(t.title)}</td></tr>`, 0)
      : P(`color:${main};font-size:${px(28)};font-weight:bold;border-bottom:3px solid ${main};padding-bottom:${px(6)}`, e(t.title));
  const sub = P(`color:#666;font-size:${px(12.5)};margin-top:${px(5)}`, e(t.sub), T.title === 'rule' ? start : 'center');

  const infoAll0 = payInfo(k).filter(x => x.l.trim() || x.v.trim());
  const grpE: [string, string][] = [[t.company, k.company ?? ''], ...infoAll0.filter(x => x.g === 'e').map(x => [x.l, x.v] as [string, string])];
  const grpW: [string, string][] = [[w.nameLabel, k.name ?? ''], [t.job, k.job ?? ''], ...infoAll0.filter(x => x.g !== 'e').map(x => [x.l, x.v] as [string, string])];
  const grpP: [string, string][] = [[t.period, k.period ?? '']];
  const infoGap = `<tr><td colspan="2" style="border:0;padding:0;height:${px(7)};line-height:1;font-size:1px">&nbsp;</td></tr>`;
  const infoRow = ([label, v]: [string, string]) => `<tr>${td(`${e(label)}${t.colon}`, soft, 'width="40%"')}${td(e(v) || '&nbsp;', '', 'width="60%"')}</tr>`;
  const info = table(`<colgroup><col width="40%"><col width="60%"></colgroup>` + [grpE, grpW, grpP].map(g => g.map(infoRow).join('')).join(infoGap));

  const block = (list: 'gains' | 'deds', top = 16, narrow = false) => {
    const rows = payRows(k, list), cells = totals[list];
    const w = narrow ? ['13%', '52%', '35%'] : ['10%', '58%', '32%'];
    const th = (x: string, n: number) => td(e(x), `${solid(head)}font-weight:bold;text-align:center;font-size:${px(13)}`, `width="${w[n]}" align="center"`);
    const body = rows.map((r, n) => {
      const c = cells[n];
      const amount = !c.typed ? '&nbsp;' : c.c === null ? `<span style="color:#b00020">⚠ ${e(r.a)}</span>` : fmt(c.c);
      return `<tr style="break-inside:avoid">${td(String(n + 1), 'text-align:center', 'align="center"')}${td((e(rowName(r, l, k)) || '&nbsp;') + (c.rate ? ` <span dir="ltr" style="color:#666">\u200E(${e(c.rate)})\u200E</span>` : ''))}${td(amount, `text-align:${end}`, `align="${end}"`)}</tr>`;
    }).join('');
    const isG = list === 'gains';
    return table(`<colgroup>${w.map(x => `<col width="${x}">`).join('')}</colgroup><thead><tr>${td(e(isG ? t.pay : t.ded), `${solid(main)}font-weight:bold;text-align:center;${T.solid ? '' : `border-bottom:2px solid ${main};`}`, 'colspan="3" align="center"')}</tr><tr>${th(t.no, 0)}${th(t.des, 1)}${th(t.amt, 2)}</tr></thead>`
      + `<tbody>${body}<tr>${td(e(isG ? t.gross : t.total), `${soft}font-size:${px(narrow ? 13.5 : 15)}`, 'colspan="2"')}${td(sum(isG ? totals.gross : totals.total), `${soft}text-align:${end};font-size:${px(15)}`, `align="${end}"`)}</tr></tbody>`, top);
  };
  const money2 = T.side
    ? table(`<tr><td width="49%" valign="top" style="padding:0">${block('gains', 0, true)}</td><td width="2%" style="padding:0">&nbsp;</td><td width="49%" valign="top" style="padding:0">${block('deds', 0, true)}</td></tr>`, 16)
    : block('gains') + block('deds');

  const netStyle = T.solid ? `${fill(main)}color:#fff;border:1px solid ${main};` : `border:2px solid ${main};color:${main};`;
  const net = table(`<tr><td width="55%" style="${netStyle}${word ? '' : `border-${end}:0;`}padding:${px(9)} ${px(8)};font-weight:bold;font-size:${px(18)}">${e(t.net)}</td><td width="45%" align="${end}" style="${netStyle}${word ? '' : `border-${start}:0;`}padding:${px(9)} ${px(8)};font-weight:bold;font-size:${px(18)};text-align:${end}">${sum(totals.net)}</td></tr>`, 16, 'break-inside:avoid');
  const words = k.words === '1' ? P(`margin-top:${px(8)}`, `${e(t.words)}<b>${totals.bad || !totals.any ? '....................................' : e(netWords(totals.net, l) || '—')}</b>`) : '';
  const notes = k.notes?.trim() ? P(`margin-top:${px(10)};white-space:pre-wrap`, `<b>${e(t.notes)}${t.colon}</b> ${e(k.notes.trim())}`) : '';
  const paid = table(`<tr>${td(`${e(t.date)}${t.colon}`, soft, 'width="40%"')}${td(e(date(k.payDate, l)) || '&nbsp;', '', 'width="60%"')}</tr>`, 14);
  const sign = k.signs === '0' ? '' : table(`<tr>${[t.boss, t.worker].map(x => `<td width="50%" valign="top" align="center" style="padding:0;text-align:center;color:${main};font-weight:bold;height:${px(T.duo ? 55 : 80)}">${e(x)}</td>`).join('')}</tr>`, 22, 'break-inside:avoid');
  const foot = !payFoot(k) ? '' : P(`color:#555;font-size:${px(11)};margin-top:${px(10)}`, e(k.footer?.trim() || PAY_FOOT[l]), 'center');
  const state = k.header === '1' ? P(`font-weight:bold;margin-bottom:${px(k.hgap === '0' ? 8 : 22)};font-size:${px(15)}`, e(t.state), headerAlign(k)) : '';

  /* ----- sea-trade sheet: one centred table, a short signature ----- */
  const up = (x: string) => (ar ? x : x.toLocaleUpperCase('fr'));
  const sd = (html: string, st = '', attrs = '') => `<td ${attrs} style="${border};padding:${px(3.5)} ${px(8)};line-height:1.3;vertical-align:middle;text-align:center;font-size:${px(16.5)};${st}">${html}</td>`;
  const lab = (x: string) => sd(e(x), `font-weight:bold;${T.labelFill ? fill(tint) + `color:${main};` : ''}`, 'width="50%" align="center"');
  const sheetBody = (copy = '') => {
    const per = k.period?.trim() ?? '', month = !per ? '' : ar ? (/^شهر/.test(per) ? per : `شهر ${per}`) : /^mois/i.test(per) ? up(per) : `MOIS ${/^[aeiouhàâéèêëîïôûy]/i.test(per) ? 'D’' : 'DE '}${up(per)}`;
    const infoAll = payInfo(k).filter(x => x.l.trim() || x.v.trim());
    const eRows: [string, string][] = [[up(t.company), k.company ?? ''], ...infoAll.filter(x => x.g === 'e').map(x => [up(x.l), x.v] as [string, string])];
    const wRows: [string, string][] = [[up(t.name), k.name ?? ''], ...(k.job?.trim() ? [[up(t.job), k.job] as [string, string]] : []), ...infoAll.filter(x => x.g !== 'e').map(x => [up(x.l), x.v] as [string, string])];
    const gap = `<tr><td colspan="2" style="${border};height:${px(14)};line-height:1;font-size:1px">&nbsp;</td></tr>`;
    const two = (rows: [string, string][]) => rows.map(([a, v]) => `<tr>${lab(a)}${sd(e(v) || '&nbsp;', '', 'width="50%" align="center"')}</tr>`).join('');
    const money1 = (name: string, amount: string, strong = false) => `<tr style="break-inside:avoid">${lab(name)}${sd(amount, strong ? 'font-weight:bold;' : '', 'width="50%" align="center"')}</tr>`;
    const amt = (c: PayCell) => (!c.typed ? '&nbsp;' : c.c === null ? `<span style="color:#b00020">⚠</span>` : fmt(c.c));
    const gRows = payRows(k, 'gains'), dRows = payRows(k, 'deds');
    const lines = gRows.map((r, n) => money1(e(rowName(r, l, k)) || '&nbsp;', amt(totals.gains[n]))).join('')
      + (gRows.length > 1 ? money1(e(up(t.gross)), sum(totals.gross), true) : '')
      + dRows.map((r, n) => { const c = totals.deds[n]; return money1((e(rowName(r, l, k)) || '&nbsp;') + (c.rate ? ` <span dir="ltr">\u200E(${e(c.rate)})\u200E</span>` : ''), amt(c)); }).join('')
      + money1(e(t.totalShort), sum(totals.total)) + money1(e(t.net), sum(totals.net), true)
      + (k.payDate ? money1(e(t.date), e(date(k.payDate, l))) : '');
    const head = month ? `<tr><td colspan="2" style="${border};padding:${px(3.5)} ${px(8)};text-align:center;font-weight:bold;font-size:${px(16.5)};${T.solid ? `${fill(main)}color:#fff;` : ''}">${e(month)}</td></tr>` : '';
    const grid = `<table width="86%" align="center" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed;margin:${px(copy ? 14 : 30)} auto 0">${head}${two(eRows)}${gap}${two(wRows)}${gap}${lines}</table>`;
    const bossBlock = `<td width="${k.sign2 === '1' ? 50 : 100}%" valign="top" align="center" style="padding:0;text-align:center"><p align="center" style="margin:0;font-weight:bold;text-decoration:underline;font-size:${px(19)}">${e(up(t.bossShort))}</p>${k.company?.trim() ? `<p align="center" style="margin:${px(2)} 0 0;font-weight:bold;font-size:${px(11.5)}">${e(up(k.company.trim()))}</p>` : ''}</td>`;
    const workerBlock = k.sign2 === '1' ? `<td width="50%" valign="top" align="center" style="padding:0;text-align:center"><p align="center" style="margin:0;font-weight:bold;text-decoration:underline;font-size:${px(19)}">${e(up(t.worker.replace(/^Signature /, '').replace(/^إمضاء /, '')))}</p>${k.name?.trim() ? `<p align="center" style="margin:${px(2)} 0 0;font-weight:bold;font-size:${px(11.5)}">${e(up(k.name.trim()))}</p>` : ''}</td>` : '';
    const signs = k.signs === '0' ? '' : table(`<tr>${bossBlock}${workerBlock}</tr>`, copy ? 18 : 40, 'break-inside:avoid');
    const inner = (copy ? P(`color:#666;font-size:${px(11)};text-align:${end}`, e(copy), end) : '') + (state || '') + P(`font-size:${px(copy ? 22 : 26)};font-weight:bold;margin-top:${px(copy ? 6 : 36)}${T.solid || T.labelFill ? `;color:${main}` : ''}`, e(t.title), 'center') + grid + words + notes + signs + foot;
    if (T.frame === 'none') return inner;
    const frame = T.frame === 'double' ? `${px(5)} double ${main}` : `${px(2)} solid ${main}`;
    return `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed"><tr><td style="border:${frame};padding:${px(16)} ${px(14)} ${px(copy ? 14 : 22)};vertical-align:top"><div style="${copy || word ? '' : 'min-height:calc(var(--hc) - 44mm)'}">${inner}</div></td></tr></table>`;
  };
  const sheet = (copy = '') => T.sheet ? sheetBody(copy) : state + (copy ? P(`color:#666;font-size:${px(11)};margin-bottom:${px(3)}`, e(copy), end) : '') + title + sub + info + money2 + net + words + notes + paid + sign + foot;
  const body = T.duo
    ? `<div style="break-inside:avoid">${sheet(t.c1)}</div><p style="margin:${word ? '8px 0' : '3mm 0'};border-top:1px dashed #777;font-size:1px;line-height:1">&nbsp;</p><div style="break-inside:avoid">${sheet(t.c2)}</div>`
    : sheet();
  return `<div class="cvpage pay" dir="${dir}" lang="${l}" style="--mg:1mm;--fs:${size}px;--lh:1.35;--ff:${stack};color:#000;font-family:${stack};font-size:${size}px;line-height:1.35;padding:${word ? '0' : T.duo ? '6mm 12mm 0' : '11mm 14mm 0'}">${body}</div>`;
}

/* ---------- the month after the one written on a payslip ---------- */
const MONTHS: string[][] = [
  ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'],
  ['جانفي', 'فيفري', 'مارس', 'افريل', 'ماي', 'جوان', 'جويلية', 'اوت', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'],
  ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو', 'يوليو', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'],
];
const MONTH_SHOW: string[][] = [
  ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
];
const flat = (x: string) => x.toLowerCase().replace(/[éèêë]/g, 'e').replace(/[àâä]/g, 'a').replace(/[ûü]/g, 'u').replace(/[ôö]/g, 'o').replace(/[îï]/g, 'i').replace(/ç/g, 'c').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
/**
 * The period of the next month in the same style: "Août 2022" → "Septembre 2022", "12/2022" → "01/2023", "2022-08" → "2022-09",
 * "أوت 2022" → "سبتمبر 2022". Empty when the text is not understood.
 */
export function nextPeriod(text: string): string {
  const s = text.trim();
  let m = /(\d{1,2})(\s*[/.\-]\s*)(\d{4})/.exec(s);
  if (m && +m[1] >= 1 && +m[1] <= 12) { const mo = +m[1] % 12 + 1, yr = +m[3] + (+m[1] === 12 ? 1 : 0); return s.replace(m[0], `${m[1].length === 2 ? String(mo).padStart(2, '0') : mo}${m[2]}${yr}`); }
  m = /(\d{4})(\s*[/.\-]\s*)(\d{1,2})/.exec(s);
  if (m && +m[3] >= 1 && +m[3] <= 12) { const mo = +m[3] % 12 + 1, yr = +m[1] + (+m[3] === 12 ? 1 : 0); return s.replace(m[0], `${yr}${m[2]}${m[3].length === 2 ? String(mo).padStart(2, '0') : mo}`); }
  const f = flat(s);
  let best: { at: number; len: number; fam: number; idx: number } | null = null;
  MONTHS.forEach((fam, fi) => fam.forEach((name, idx) => {
    const re = new RegExp(`(^|[^\\p{L}])(${name})(?![\\p{L}])`, 'u'), r = re.exec(f);
    if (r) { const at = r.index + r[1].length; if (!best || at < best.at || (at === best.at && name.length > best.len)) best = { at, len: name.length, fam: fi, idx }; }
  }));
  if (!best) return '';
  const b = best as { at: number; len: number; fam: number; idx: number };
  const word = s.slice(b.at, b.at + b.len), next = MONTH_SHOW[b.fam][(b.idx + 1) % 12];
  const shown = word === word.toUpperCase() && word !== word.toLowerCase() ? next.toLocaleUpperCase() : word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase() ? next[0].toLocaleUpperCase() + next.slice(1) : next;
  // "d’août" / "de septembre": the little word before a French month follows the next month's first letter.
  const vowel = /^[aeiouhy]/.test(flat(next));
  const pre = b.fam === 0 ? s.slice(0, b.at).replace(/(^|\s)([dD])(?:[’']|e\s)$/, (_m, sp: string, d: string) => `${sp}${d}${vowel ? '’' : d === 'D' && /[A-ZÉÈÀÛ]/.test(s.slice(b.at, b.at + 1)) && s.slice(b.at, b.at + b.len) === s.slice(b.at, b.at + b.len).toUpperCase() ? 'E ' : 'e '}`) : s.slice(0, b.at);
  let out = pre + shown + s.slice(b.at + b.len);
  if (b.idx === 11) out = out.replace(/\d{4}/, y => String(+y + 1));
  return out;
}
