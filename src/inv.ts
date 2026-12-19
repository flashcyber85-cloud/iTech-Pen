// "فاتورة / Facture": invoice, proforma invoice, quote, delivery note, credit note and purchase order, in French
// (default, as the supplied sample "Facture proforma") or Arabic.
// Calculation: line total = quantity × unit price (HT); total HT − discount = net HT; + VAT = TTC; + stamp duty = net to pay.
// Money is handled in whole centimes (see pay.ts) so sums never drift. No tax rate or duty is imposed: the VAT rate
// is typed (19 % is only the starting value) and the stamp duty is typed as an amount or a percentage of the TTC.
// Everything is inline-styled so the preview, the print and the Word export look the same.
import { CV, fontStack, paperOf } from './model';
import { cents, money, netWords } from './pay';
import { FmtDef, fmtOf } from './talab';
import { chkFlat } from './chkdata';

/* ---------- per-field formatting and visibility ---------- */
/** Bold by default (as in the sample); everything else is plain until the user chooses. Stored as fb_<key> / fu_<key> / fs_<key>. */
export const INV_FMT: FmtDef = { b: ['title', 'paystatus', 'dateline', 'company', 'client', 'caddr', 'cinfo', 'obj', 'thead', 'ref', 'qty', 'pu', 'tot', 'totals', 'sign'], u: [] };
/** Fields of the sheet: group (0 header, 1 client, 2 table, 3 bottom), key, names (ar, fr, en), can be hidden. */
export const INV_FIELDS: { g: number; key: string; n: [string, string, string]; hide: boolean }[] = [
  { g: 0, key: 'title', n: ['العنوان (فاتورة رقم…)', 'Titre (Facture N°…)', 'Title (Invoice no.…)'], hide: false },
  { g: 0, key: 'dateline', n: ['المكان والتاريخ', 'Lieu et date', 'Place and date'], hide: true },
  { g: 0, key: 'company', n: ['اسم الشركة / الشعار', 'Nom de la société / logo', 'Company name / logo'], hide: true },
  { g: 0, key: 'activity', n: ['النشاط', 'Activité', 'Activity'], hide: true },
  { g: 0, key: 'rc', n: ['السجل التجاري (RC)', 'RC', 'RC'], hide: true },
  { g: 0, key: 'nif', n: ['التعريف الجبائي (NIF)', 'NIF', 'NIF'], hide: true },
  { g: 0, key: 'nis', n: ['التعريف الإحصائي (NIS)', 'NIS', 'NIS'], hide: true },
  { g: 0, key: 'ai', n: ['رقم المادة (ART)', 'ART', 'ART'], hide: true },
  { g: 0, key: 'rib', n: ['الحساب البنكي (RIB)', 'RIB', 'RIB'], hide: true },
  { g: 0, key: 'address', n: ['العنوان (الأعلى)', 'Adresse (en-tête)', 'Address (header)'], hide: true },
  { g: 1, key: 'client', n: ['اسم الزبون', 'Client', 'Client'], hide: true },
  { g: 1, key: 'caddr', n: ['عنوان الزبون', 'Adresse du client', 'Client address'], hide: true },
  { g: 1, key: 'cinfo', n: ['خانات الزبون الإضافية', 'Lignes supplémentaires du client', 'Extra client lines'], hide: true },
  { g: 1, key: 'obj', n: ['الموضوع', 'Objet', 'Subject'], hide: true },
  { g: 2, key: 'thead', n: ['عناوين الأعمدة', 'En-têtes des colonnes', 'Column headings'], hide: true },
  { g: 2, key: 'ref', n: ['عمود المرجع', 'Colonne REF', 'REF column'], hide: true },
  { g: 2, key: 'des', n: ['التعيين', 'Désignation', 'Description'], hide: false },
  { g: 2, key: 'qty', n: ['الكمية', 'Quantité', 'Quantity'], hide: false },
  { g: 2, key: 'pu', n: ['سعر الوحدة', 'Prix unitaire', 'Unit price'], hide: false },
  { g: 2, key: 'tot', n: ['مبلغ السطر', 'Total de ligne', 'Line total'], hide: false },
  { g: 2, key: 'totals', n: ['سطور المجاميع (HT / TVA / TTC)', 'Lignes de totaux (HT / TVA / TTC)', 'Totals rows'], hide: false },
  { g: 3, key: 'words', n: ['المبلغ بالحروف', 'Montant en lettres', 'Amount in words'], hide: true },
  { g: 3, key: 'paystatus', n: ['حالة الدفع (مسددة / دفعة)', 'Règlement (payée / acompte)', 'Payment status'], hide: true },
  { g: 3, key: 'validity', n: ['مدة الصلاحية', 'Validité de l’offre', 'Offer validity'], hide: true },
  { g: 3, key: 'payment', n: ['طريقة الدفع', 'Mode de règlement', 'Payment method'], hide: true },
  { g: 3, key: 'delay', n: ['أجل التسليم', 'Délai de livraison', 'Delivery time'], hide: true },
  { g: 3, key: 'notes', n: ['الملاحظات', 'Mentions', 'Notes'], hide: true },
  { g: 3, key: 'sign', n: ['خانتا الختم والإمضاء', 'Cachet et signature', 'Stamp and signature'], hide: true },
  { g: 3, key: 'seal', n: ['صورة الختم', 'Image du cachet', 'Stamp picture'], hide: true },
  { g: 3, key: 'legal', n: ['الشكل القانوني ورأس المال', 'Forme juridique et capital', 'Legal form and capital'], hide: true },
  { g: 3, key: 'seat', n: ['المقر الاجتماعي', 'Siège social', 'Registered office'], hide: true },
  { g: 3, key: 'contact', n: ['الهاتف والفاكس والبريد', 'Téléphone, fax, e-mail', 'Phone, fax, e-mail'], hide: true },
  { g: 3, key: 'footer', n: ['أسطر التذييل الإضافية', 'Lignes de bas de page', 'Extra footer lines'], hide: true },
];
const FOOT_KEYS = ['legal', 'seat', 'contact', 'footer'], OLD_SWITCH: Record<string, string> = { words: 'words', ref: 'refcol', sign: 'signs' };
/** Hidden by `hide_<key>`, or by the earlier on / off switches (words, REF column, signatures, footer). */
export const invHidden = (k: Record<string, string>, key: string) =>
  k['hide_' + key] === '1' || (OLD_SWITCH[key] !== undefined && k[OLD_SWITCH[key]] === '0') || (FOOT_KEYS.includes(key) && k.foot === '0');
export function setInvHidden(k: Record<string, string>, key: string, hidden: boolean) {
  if (k.foot === '0' && FOOT_KEYS.includes(key)) { delete k.foot; for (const f of FOOT_KEYS) k['hide_' + f] = '1'; }
  if (OLD_SWITCH[key] !== undefined) delete k[OLD_SWITCH[key]];
  if (hidden) k['hide_' + key] = '1'; else delete k['hide_' + key];
}

export type InvLang = 'fr' | 'ar';
export type InvRow = { /** reference; numbered 01, 02... until typed */ r?: string; d: string; q: string; p: string };
export type InvInfo = { l: string; v: string };
type L2 = Record<InvLang, string>;

export const invLang = (k: Record<string, string>): InvLang => (k.lang === 'ar' ? 'ar' : 'fr');

/* ---------- stored lists ---------- */
const s = (x: unknown) => (typeof x === 'string' ? x : '');
const parse = <T>(json: string | undefined, ok: (x: any) => T | null): T[] | undefined => {
  try { const a = JSON.parse(json ?? ''); return Array.isArray(a) ? (a.map(ok).filter(x => x !== null) as T[]) : undefined; } catch { return undefined; }
};
export const invRows = (k: Record<string, string>): InvRow[] => k.type === 'chk' ? chkFlat(k) :
  parse<InvRow>(k.rows, x => (x && typeof x === 'object' ? { ...(s(x.r) ? { r: s(x.r) } : {}), d: s(x.d), q: s(x.q), p: s(x.p) } : null)) ?? [{ d: '', q: '1', p: '' }];
export const invInfo = (k: Record<string, string>): InvInfo[] => parse<InvInfo>(k.cinfo, x => (x && typeof x === 'object' ? { l: s(x.l), v: s(x.v) } : null)) ?? [];
export const saveInvList = (k: Record<string, string>, list: 'rows' | 'cinfo', rows: unknown[]) => { k[list] = JSON.stringify(rows); };
export const refOf = (r: InvRow, n: number) => r.r ?? String(n + 1).padStart(2, '0');

/* ---------- document types ---------- */
type IType = { name: [string, string, string]; title: L2; words: L2; /** the client signs too, by default */ client: boolean; sign2: L2 };
export const INV_TYPES: Record<string, IType> = {
  invoice: { name: ['فاتورة', 'Facture', 'Invoice'], title: { fr: 'FACTURE', ar: 'فاتورة' }, words: { fr: 'La présente facture est arrêtée à la somme de :', ar: 'أوقفت هذه الفاتورة عند مبلغ:' }, client: false, sign2: { fr: 'Cachet et signature du client', ar: 'ختم وإمضاء الزبون' } },
  proforma: { name: ['فاتورة شكلية', 'Facture proforma', 'Proforma invoice'], title: { fr: 'FACTURE PROFORMA', ar: 'فاتورة شكلية' }, words: { fr: 'La présente facture proforma est arrêtée à la somme de :', ar: 'أوقفت هذه الفاتورة الشكلية عند مبلغ:' }, client: true, sign2: { fr: 'Bon pour accord du client', ar: 'قرئ وصودق عليه (الزبون)' } },
  quote: { name: ['عرض سعر', 'Devis', 'Quote'], title: { fr: 'DEVIS', ar: 'عرض سعر' }, words: { fr: 'Le présent devis est arrêté à la somme de :', ar: 'أوقف عرض السعر هذا عند مبلغ:' }, client: true, sign2: { fr: 'Bon pour accord du client', ar: 'قرئ وصودق عليه (الزبون)' } },
  order: { name: ['سند طلب', 'Bon de commande', 'Purchase order'], title: { fr: 'BON DE COMMANDE', ar: 'سند طلب' }, words: { fr: 'Le présent bon de commande est arrêté à la somme de :', ar: 'أوقف سند الطلب هذا عند مبلغ:' }, client: true, sign2: { fr: 'Bon pour accord du fournisseur', ar: 'موافقة المورّد' } },
  delivery: { name: ['وصل تسليم', 'Bon de livraison', 'Delivery note'], title: { fr: 'BON DE LIVRAISON', ar: 'وصل تسليم' }, words: { fr: 'Le présent bon de livraison est arrêté à la somme de :', ar: 'أوقف وصل التسليم هذا عند مبلغ:' }, client: true, sign2: { fr: 'Reçu par le client', ar: 'استلمه الزبون' } },
  chk: { name: ['فاتورة شاقوري', 'Facture Chakouri', 'Chakouri invoice'], title: { fr: 'FACTURE', ar: 'فاتورة' }, words: { fr: 'Arrêté la présente facture à la somme de :', ar: 'أوقفت هذه الفاتورة عند مبلغ:' }, client: false, sign2: { fr: 'Cachet et signature du client', ar: 'ختم وإمضاء الزبون' } },
  credit: { name: ['فاتورة دائنة (تخفيض)', 'Facture d’avoir', 'Credit note'], title: { fr: 'FACTURE D’AVOIR', ar: 'فاتورة دائنة' }, words: { fr: 'La présente facture d’avoir est arrêtée à la somme de :', ar: 'أوقفت هذه الفاتورة الدائنة عند مبلغ:' }, client: false, sign2: { fr: 'Cachet et signature du client', ar: 'ختم وإمضاء الزبون' } },
};
export const invType = (k: Record<string, string>) => (INV_TYPES[k.type] ? k.type : 'invoice');
export const invClientSign = (k: Record<string, string>) => (k.signclient === '1' ? true : k.signclient === '0' ? false : INV_TYPES[invType(k)].client);
/** VAT rate typed in the form; 19 until something else (or nothing) is typed. */
export const invRate = (k: Record<string, string>) => (k.tva === undefined ? '19' : k.tva.trim());

/* ---------- amounts ---------- */
const percent = (t: string) => { const m = t.replace(/\s/g, '').match(/^(\d{1,3}(?:[.,]\d{1,2})?)%$/); return m ? Math.round(Number(m[1].replace(',', '.')) * 100) : null; };
export type InvLine = { q: number | null; p: number | null; t: number | null; typed: boolean };
/** Line totals, discount, VAT, TTC, stamp duty and net. `bad`: something typed could not be read, so no total is shown. */
export function invTotals(k: Record<string, string>) {
  let bad = false, any = false;
  const lines: InvLine[] = invRows(k).map(r => {
    const typed = !!(r.d.trim() || r.p.trim());
    if (r.p.trim()) any = true;
    const q = r.q.trim() ? cents(r.q) : 100, p = cents(r.p);
    const t = q === null || p === null ? null : Math.round((p * q) / 100);
    if (t === null) bad = true;
    return { q, p, t, typed };
  });
  const ht = lines.reduce((a, x) => a + (x.t ?? 0), 0);
  const dTxt = (k.discount ?? '').trim(), dp = percent(dTxt);
  let disc = dTxt ? (dp !== null ? Math.round((ht * dp) / 10000) : cents(dTxt)) : 0;
  if (disc === null) { bad = true; disc = 0; }
  const netHt = ht - disc;
  const rate = invRate(k), rn = rate === '' ? null : Number(rate.replace('%', '').replace(',', '.'));
  const hasTva = rate !== '' && rn !== null && Number.isFinite(rn) && rn >= 0;
  if (rate !== '' && !hasTva) bad = true;
  const tva = hasTva ? Math.round((netHt * Math.round(rn! * 100)) / 10000) : 0;
  const ttc = netHt + tva;
  const sTxt = (k.stamp ?? '').trim(), sp = percent(sTxt);
  let stamp = sTxt ? (sp !== null ? Math.round((ttc * sp) / 10000) : cents(sTxt)) : 0;
  if (stamp === null) { bad = true; stamp = 0; }
  return { lines, ht, disc, hasDisc: !!dTxt, netHt, hasTva, rate: hasTva ? String(rn).replace('.', ',') : '', tva, ttc, stamp, hasStamp: !!sTxt, net: ttc + stamp, bad, any };
}

/* ---------- templates ---------- */
type Look = {
  name: [string, string, string]; main: string; head: string; tint: string; line: string;
  /** title: plain text, filled band, boxed, left rule with the date on the same row, or centred between double rules */
  title: 'plain' | 'band' | 'box' | 'rule' | 'classic' | 'card';
  /** the title sits in the middle: header, then the client lines, then the title with air around it, then the table */
  mid?: boolean;
  grid: 'all' | 'rows'; hd: 'solid' | 'tint' | 'none'; totals: 'inline' | 'box'; parties: 'stack' | 'side'; num: 'center' | 'end'; serif?: boolean;
};
export const INV_TEMPLATES: Record<string, Look> = {
  original: { name: ['النموذج الأصلي (كما في الصورة)', 'Modèle d’origine (comme l’exemple)', 'Original (as the sample)'], main: '#2E7D32', head: '#FFFFFF', tint: '#FFFFFF', line: '#000000', title: 'plain', grid: 'all', hd: 'none', totals: 'inline', parties: 'stack', num: 'center' },
  blue: { name: ['أزرق (شريط العنوان)', 'Bleu (bandeau)', 'Blue (banner)'], main: '#1F4E78', head: '#5B86A6', tint: '#D9EAF7', line: '#A6A6A6', title: 'band', grid: 'all', hd: 'solid', totals: 'inline', parties: 'stack', num: 'end' },
  modern: { name: ['عصري', 'Moderne', 'Modern'], main: '#3B3F8F', head: '#3B3F8F', tint: '#F1F2FA', line: '#D5D7EA', title: 'rule', grid: 'rows', hd: 'tint', totals: 'box', parties: 'stack', num: 'end' },
  plain: { name: ['أبيض وأسود (اقتصادي)', 'Noir et blanc (économique)', 'Black and white'], main: '#000000', head: '#000000', tint: '#FFFFFF', line: '#000000', title: 'box', grid: 'all', hd: 'none', totals: 'inline', parties: 'stack', num: 'end' },
  side: { name: ['البائع والزبون جنبا إلى جنب', 'Vendeur et client côte à côte', 'Seller and client side by side'], main: '#6B2737', head: '#9A5263', tint: '#F6E6EA', line: '#BBA3A9', title: 'band', grid: 'all', hd: 'solid', totals: 'box', parties: 'side', num: 'end' },
  sample: { name: ['بروفورما (العنوان في الوسط، إطار بظل)', 'Proforma (titre au centre, cadre ombré)', 'Proforma (centred title, shadow frame)'], main: '#000000', head: '#D9D9D9', tint: '#D9D9D9', line: '#000000', title: 'card', grid: 'all', hd: 'tint', totals: 'inline', parties: 'stack', num: 'center', mid: true },
  midblue: { name: ['أزرق (العنوان في الوسط)', 'Bleu (titre au centre)', 'Blue (centred title)'], main: '#1F4E78', head: '#5B86A6', tint: '#D9EAF7', line: '#A6A6A6', title: 'band', grid: 'all', hd: 'solid', totals: 'inline', parties: 'stack', num: 'end', mid: true },
  midbox: { name: ['أبيض وأسود (العنوان في الوسط، إطار)', 'Noir et blanc (titre au centre, cadre)', 'Black and white (centred title, box)'], main: '#000000', head: '#000000', tint: '#FFFFFF', line: '#000000', title: 'box', grid: 'all', hd: 'none', totals: 'inline', parties: 'stack', num: 'end', mid: true },
  midcard: { name: ['أخضر مزرق (العنوان في الوسط، إطار بظل)', 'Sarcelle (titre au centre, cadre ombré)', 'Teal (centred title, shadow frame)'], main: '#0F5C5C', head: '#0F5C5C', tint: '#E3F1F1', line: '#9DBDBD', title: 'card', grid: 'all', hd: 'solid', totals: 'box', parties: 'stack', num: 'end', mid: true },
  midclassic: { name: ['كلاسيكي (العنوان في الوسط)', 'Classique (titre au centre)', 'Classic (centred title)'], main: '#0F4C5C', head: '#0F4C5C', tint: '#E7F0F2', line: '#9DB7BD', title: 'classic', grid: 'rows', hd: 'tint', totals: 'box', parties: 'stack', num: 'end', serif: true, mid: true },
  classic: { name: ['كلاسيكي (خط مسطّر)', 'Classique (empattements)', 'Classic (serif)'], main: '#0F4C5C', head: '#0F4C5C', tint: '#E7F0F2', line: '#9DB7BD', title: 'classic', grid: 'rows', hd: 'tint', totals: 'box', parties: 'stack', num: 'end', serif: true },
};
export const invTemplate = (k: Record<string, string>) => (INV_TEMPLATES[k.template] ? k.template : 'original');
export const invColor = (k: Record<string, string>) => (/^#[0-9a-f]{6}$/i.test(k.color ?? '') ? k.color : INV_TEMPLATES[invTemplate(k)].main);
const mix = (hex: string, white: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - white) + 255 * white).toString(16).padStart(2, '0')).join('');

export const INV_SIZE = 13;
const W = {
  fr: { no: 'N°', client: 'Client', addr: 'Adresse', obj: 'Objet', ref: 'REF', des: 'DÉSIGNATION', qty: 'QTE', pu: 'PU/HT', tot: 'TOTAL HT', ht: 'TOTAL HT', total: 'TOTAL', disc: 'REMISE', nht: 'NET HT', tva: 'TVA', ttc: 'TOTAL TTC', stamp: 'DROIT DE TIMBRE', net: 'NET À PAYER', ttcWord: ' TTC', seller: 'Émetteur', sign: 'Cachet et signature', validity: 'Validité de l’offre', payment: 'Mode de règlement', delay: 'Délai de livraison', seat: 'Siège social', tel: 'Tél', fax: 'Fax', mail: 'e-mail', rc: 'RC N°', nif: 'NIF N°', nis: 'NIS N°', ai: 'ART N°', rib: 'RIB', le: 'Le', colon: ' :' },
  ar: { no: 'رقم', client: 'الزبون', addr: 'العنوان', obj: 'الموضوع', ref: 'الرقم', des: 'التعيين', qty: 'الكمية', pu: 'سعر الوحدة', tot: 'المبلغ دون رسم', ht: 'المجموع دون رسم', total: 'المجموع', disc: 'التخفيض', nht: 'الصافي دون رسم', tva: 'الرسم على القيمة المضافة', ttc: 'المجموع بكل الرسوم', stamp: 'حق الطابع', net: 'الصافي للدفع', ttcWord: ' بجميع الرسوم', seller: 'المُصدِر', sign: 'الختم والإمضاء', validity: 'مدة صلاحية العرض', payment: 'طريقة الدفع', delay: 'أجل التسليم', seat: 'المقر الاجتماعي', tel: 'الهاتف', fax: 'الفاكس', mail: 'البريد الإلكتروني', rc: 'رقم السجل التجاري', nif: 'رقم التعريف الجبائي', nis: 'رقم التعريف الإحصائي', ai: 'رقم المادة', rib: 'الحساب البنكي', le: 'في', colon: ':' },
};
export const invWords = W;
/** Ready labels offered for the extra client lines. */
export const INV_CLIENT_IDEAS: { fr: string[]; ar: string[] } = {
  fr: ['RC N°', 'NIF N°', 'NIS N°', 'ART N°', 'Tél', 'E-mail'],
  ar: ['رقم السجل التجاري', 'رقم التعريف الجبائي', 'رقم التعريف الإحصائي', 'رقم المادة', 'الهاتف', 'البريد الإلكتروني'],
};
export const invDateText = (iso: string | undefined, l: InvLang) => dateText(iso, l);
const dateText = (iso: string | undefined, l: InvLang) => { const m = (iso ?? '').match(/^(\d{4})-(\d\d)-(\d\d)$/); return m ? (l === 'ar' ? `${m[1]}/${m[2]}/${m[3]}` : `${m[3]}/${m[2]}/${m[1]}`) : ''; };

/** Scale that keeps the sheet on one A4 page as lines are added (estimated; it stops at 0.62, then the sheet continues on a second page). */
export function invDensity(k: Record<string, string>, pw = 210, ph = 297) {
  if (k.type === 'chk') return Math.min(17, Math.max(10, Number(k.size) || INV_SIZE)) / INV_SIZE * Math.min(pw / 210, ph / 297); // long tables simply continue on the next pages
  const T = INV_TEMPLATES[invTemplate(k)];
  const lines = invRows(k).reduce((t, r) => t + Math.max(1, r.d.split('\n').reduce((a, x) => a + Math.max(1, Math.ceil(x.length / 42)), 0)), 0);
  const text = (x: string | undefined, per: number) => (x?.trim() ? x.trim().split('\n').reduce((t, y) => t + Math.max(1, Math.ceil(y.length / per)), 0) : 0);
  const extra = invInfo(k).filter(x => x.l.trim() || x.v.trim()).length * 1.6 + text(k.obj, 60) * 0.8 + text(k.notes, 90) * 0.9 + [k.validity, k.payment, k.delay].filter(x => x?.trim()).length * 0.9 + text(k.footer, 100) * 0.8;
  const size = Math.min(17, Math.max(10, Number(k.size) || INV_SIZE)) / INV_SIZE;
  // The sheet scales with the paper (A5 = 0.7 of A4); the room follows the paper height.
  const ps = Math.min(pw / 210, ph / 297), room = 1010 * ph / 297;
  const need = (560 + (T.parties === 'side' ? 40 : 0) + (k.seal ? 20 : 0) + lines * 20 + extra * 20) * size * ps;
  return Math.max(0.62, Math.min(1, room / need)) * size * ps;
}

/** The grouped sheet registers itself here (it needs this module, so it cannot be imported back). */
let chkRenderer: ((cv: CV, word: boolean) => string) | null = null;
export const setChkRenderer = (f: (cv: CV, word: boolean) => string) => { chkRenderer = f; };
/** `word`: no outer padding (the Word page margin plays that role). */
export function renderInv(cv: CV, word = false): string {
  if (cv.inv.type === 'chk' && chkRenderer) return chkRenderer(cv, word);
  const k = cv.inv, l = invLang(k), t = W[l], ty = INV_TYPES[invType(k)], T = INV_TEMPLATES[invTemplate(k)], ar = l === 'ar';
  const dir = ar ? 'rtl' : 'ltr', start = ar ? 'right' : 'left', end = ar ? 'left' : 'right';
  const e = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const br = (x: unknown) => e(x).replace(/\r?\n/g, '<br>');
  const main = invColor(k), own = main !== T.main;
  const head = own ? mix(main, 0.25) : T.head, tint = own && T.tint !== '#FFFFFF' ? mix(main, 0.85) : T.tint;
  const scale = invDensity(k, paperOf(cv).w, paperOf(cv).h) * (word ? 0.92 : 1), size = INV_SIZE * scale;
  const px = (n: number) => `${Math.round(n * scale * 10) / 10}px`;
  const stack = fontStack(k.font || (T.serif ? 'times' : 'arial')).replace(/"/g, "'");
  const tot = invTotals(k), style = k.numfmt === 'comma' ? '' : 'space';
  const fmt = (c: number) => `<span dir="ltr">${e(money(c, style))}</span>`;
  const sum = (c: number) => (tot.bad ? '—' : tot.any ? fmt(c) : '&nbsp;');
  const fill = (bg: string) => `background:${bg};background-color:${bg};`;
  const border = T.grid === 'all' ? `border:1px solid ${T.line}` : `border:0;border-bottom:1px solid ${T.line}`;
  const td = (html: string, st = '', attrs = '') => `<td ${attrs} style="${border};padding:${px(5)} ${px(7)};line-height:1.35;vertical-align:middle;${st}">${html}</td>`;
  const table = (body: string, top = 14, extra = '', w = '100%') => `<table width="${w}" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed;margin-top:${px(top)};${extra}">${body}</table>`;
  const P = (st: string, html: string, align = start) => `<p align="${align}" style="margin:0;line-height:1.4;text-align:${align};${st}">${html}</p>`;
  const bold = `font-weight:bold;`;
  const label = T.hd === 'solid' || T.grid === 'rows' ? `${T.tint === '#FFFFFF' ? '' : fill(tint)}color:${main};${bold}` : bold;
  const ltr = (x: string) => `<span dir="ltr">${e(x)}</span>`;
  const hid = (key: string) => invHidden(k, key);
  /** Bold / underline / size chosen for one field (the size scales with the paper like the rest). */
  const fx = (key: string) => { const f = fmtOf(k, key, INV_FMT); return `font-weight:${f.b ? 'bold' : 'normal'};${f.u ? 'text-decoration:underline;' : ''}${f.size ? `font-size:${px(f.size)};` : ''}`; };

  /* ----- seller: logo (or name in the accent colour) and the fiscal lines ----- */
  const hasLogo = k.logo?.startsWith('data:image/');
  const lpos = k.logoPos === 'left' || k.logoPos === 'center' || k.logoPos === 'right' ? k.logoPos : '';
  const logoH = Math.min(220, Math.max(30, Number(k.logoH) || 72));
  const logo = hid('company') ? '' : hasLogo ? `<img src="${k.logo}" alt="" style="max-height:${px(logoH)};max-width:${px(Math.max(230, logoH * 3.2))}">`
    : k.company?.trim() ? `<span style="color:${main};font-size:${px(26)};font-style:${T.serif ? 'normal' : 'italic'};${fx('company')}">${e(k.company.trim())}</span>` : '';
  const activity = hasLogo || hid('activity') ? '' : k.activity?.trim() ? P(`color:#555;font-size:${px(11)};${fx('activity')}`, e(k.activity.trim())) : '';
  const nameUnderLogo = hasLogo && k.company?.trim() && !hid('company') ? P(`color:${main};font-size:${px(14)};${fx('company')}`, e(k.company.trim())) : '';
  const ids = ([['rc', t.rc, k.rc], ['nif', t.nif, k.nif], ['nis', t.nis, k.nis], ['ai', t.ai, k.ai], ['rib', k.bank?.trim() ? `${t.rib} ${k.bank.trim()} ${ar ? '' : 'N°'}`.trim() : t.rib, k.rib]] as [string, string, string][]).filter(x => x[2]?.trim() && !hid(x[0]));
  const idHtml = ids.map(([key, a, v]) => P(`font-size:${px(11.5)};${fx(key)}`, `${e(a)}${t.colon} ${ltr(v.trim())}`, end)).join('') + (k.address?.trim() && !hid('address') ? P(`font-size:${px(11.5)};${fx('address')}`, `<span dir="auto">${br(k.address.trim())}</span>`, end) : '');

  /* ----- title, number, date ----- */
  const no = k.no?.trim() ? ltr(k.no.trim()) : '........';
  const titleText = `${e(ty.title[l])} ${e(t.no)}${t.colon} ${no}`;
  const d = dateText(k.date, l), place = k.place?.trim() ?? '';
  const dateStr = hid('dateline') ? '' : d || place ? (place ? (ar ? `${e(place)} ${t.le}: ${d ? ltr(d) : '..../../..'}` : `${e(place)}, ${t.le.toLowerCase()} ${d ? ltr(d) : '../../....'}`) : `${ar ? 'التاريخ' : 'Date'}${t.colon} ${ltr(d)}`) : '';
  const dateLine = dateStr ? P(`margin-top:${px(10)};font-size:${px(12.5)};${fx('dateline')}`, dateStr, end) : '';
  const tTop = T.mid ? 34 : 12;
  const title = T.title === 'card' ? table(`<tr><td align="center" style="border:1px solid ${main};border-radius:${px(12)};${fill(T.tint === '#FFFFFF' ? '#EDEDED' : tint)}color:${main};text-align:center;padding:${px(9)} ${px(10)};font-size:${px(21)};font-weight:bold;box-shadow:${px(3)} ${px(4)} ${px(6)} rgba(0,0,0,.45);${fx('title')}">${titleText}</td></tr>`, tTop, 'margin-left:auto;margin-right:auto;', '52%')
    : T.title === 'band' ? table(`<tr><td align="center" style="${fill(main)}color:#fff;text-align:center;padding:${px(9)};font-size:${px(22)};${fx('title')}">${titleText}</td></tr>`, tTop)
    : T.title === 'box' ? table(`<tr><td align="center" style="border:2px solid ${main};color:${main};text-align:center;padding:${px(8)};font-size:${px(20)};${fx('title')}">${titleText}</td></tr>`, tTop)
      : T.title === 'classic' ? P(`margin-top:${px(T.mid ? 34 : 14)};color:${main};font-size:${px(22)};letter-spacing:1px;border-top:3px double ${main};border-bottom:3px double ${main};padding:${px(7)} 0;${fx('title')}`, titleText, 'center')
        : T.title === 'rule' ? table(`<tr><td style="padding:0 0 ${px(6)};border:0;border-bottom:3px solid ${main};color:${main};font-size:${px(24)};text-align:${start};${fx('title')}" align="${start}">${titleText}</td><td width="32%" style="padding:0 0 ${px(6)};border:0;border-bottom:3px solid ${main};font-size:${px(12.5)};text-align:${end};${fx('dateline')}" align="${end}">${dateStr}</td></tr>`, 14)
          : P(`margin-top:${px(12)};font-size:${px(18)};${fx('title')}`, titleText, 'center');
  const titleBlock = T.title === 'rule' ? title : dateLine + title;
  const gapAfter = P(`margin-top:${px(24)};font-size:1px;line-height:1px`, '&nbsp;');

  /* ----- client ----- */
  const extras = invInfo(k).filter(x => x.l.trim() || x.v.trim());
  type CRow = [string, string, string];
  const cMain: CRow[] = ([['client', t.client, br(k.client?.trim())], ['caddr', t.addr, br(k.caddr?.trim())], ...extras.map(x => ['cinfo', e(x.l.trim()), e(x.v.trim())] as CRow)] as CRow[]).filter(r => !hid(r[0]));
  const cObj: CRow[] = hid('obj') ? [] : [['obj', t.obj, br(k.obj?.trim())]];
  const cTable = (rows: CRow[], top = 14, w = '100%') => (rows.length ? table(`<colgroup><col width="22%"><col width="78%"></colgroup>` + rows.map(([key, a, v]) => `<tr>${td(`${a}`, `${label};text-align:${start}`, 'width="22%"')}${td(v || '&nbsp;', `text-align:${start};${fx(key)}`, 'width="78%"')}</tr>`).join(''), top, '', w) : '');

  /* ----- items ----- */
  const showRef = !hid('ref');
  const cols: [string, string, string][] = [...(showRef ? [['ref', t.ref, '9%']] : []), ['des', t.des, showRef ? '45%' : '54%'], ['qty', t.qty, '10%'], ['pu', t.pu, '18%'], ['tot', t.tot, '18%']] as [string, string, string][];
  const hdStyle = T.hd === 'solid' ? `${fill(head)}color:#fff;` : T.hd === 'tint' ? `${T.tint === '#FFFFFF' ? '' : fill(tint)}color:${main};` : `${T.title === 'box' ? `border-bottom:2px solid ${main};` : ''}`;
  const th = cols.map(([, name, w]) => td(e(name), `${hdStyle}text-align:center;font-size:${px(12)};${fx('thead')}`, `width="${w}" align="center"`)).join('');
  const nAlign = T.num === 'center' ? 'center' : end;
  const rows = invRows(k), shown = rows.length ? rows : [{ d: '', q: '', p: '' } as InvRow];
  const body = shown.map((r, n) => {
    const c = tot.lines[n] ?? { q: 0, p: 0, t: 0, typed: false };
    const bad = (x: number | null, txt: string) => (x === null ? `<span style="color:#b00020">⚠ ${e(txt)}</span>` : '');
    const cell = (key: string) => key === 'ref' ? td(e(refOf(r, n)), `text-align:center;${fx('ref')}`, 'align="center"')
      : key === 'des' ? td(br(r.d.trim()) || '&nbsp;', `text-align:${start};${fx('des')}`)
        : key === 'qty' ? td(e(r.q.trim()) || '&nbsp;', `text-align:center;${fx('qty')}`, 'align="center"')
          : key === 'pu' ? td(!r.p.trim() ? '&nbsp;' : c.p === null ? bad(c.p, r.p) : fmt(c.p), `text-align:${nAlign};${fx('pu')}`, `align="${nAlign}"`)
            : td(!r.p.trim() ? '&nbsp;' : c.t === null ? '⚠' : fmt(c.t), `text-align:${nAlign};${fx('tot')}`, `align="${nAlign}"`);
    return `<tr style="break-inside:avoid">${cols.map(([key]) => cell(key)).join('')}</tr>`;
  }).join('');

  const rateTxt = tot.hasTva ? `${tot.rate}%` : '';
  const tl: [string, string, boolean][] = [[tot.hasTva || tot.hasDisc ? t.ht : t.total, sum(tot.ht), !tot.hasTva && !tot.hasDisc]];
  if (tot.hasDisc) tl.push([t.disc, tot.bad || !tot.any ? sum(0) : fmt(-tot.disc), false], [t.nht, sum(tot.netHt), !tot.hasTva]);
  if (tot.hasTva) tl.push([`${t.tva} ${rateTxt}`, sum(tot.tva), false], [t.ttc, sum(tot.ttc), !tot.hasStamp]);
  if (tot.hasStamp) tl.push([t.stamp, sum(tot.stamp), false], [t.net, sum(tot.net), true]);
  const strong = (on: boolean) => (on ? (T.hd === 'solid' ? `${fill(main)}color:#fff;` : T.tint === '#FFFFFF' ? (T.title === 'box' ? `border:2px solid ${main};` : '') : `${fill(tint)}color:${main};`) : '');
  const totalRow = ([a, v, on]: [string, string, boolean], span: number) => `<tr>${td(e(a), `text-align:${start};${strong(on)}${fx('totals')}`, `colspan="${span}"`)}${td(v, `text-align:${end};${strong(on)}${fx('totals')}`, `align="${end}"`)}</tr>`;
  const inline = T.totals === 'inline';
  const items = table(`<colgroup>${cols.map(([, , w]) => `<col width="${w}">`).join('')}</colgroup>${hid('thead') ? '' : `<thead><tr>${th}</tr></thead>`}<tbody>${body}${inline ? tl.map(x => totalRow(x, cols.length - 1)).join('') : ''}</tbody>`, 14);

  /* ----- words, conditions, signatures, footer ----- */
  const base = tot.hasStamp ? tot.net : tot.ttc;
  const wordsText = tot.bad || !tot.any ? '....................................' : e(((netWords(base, l) || '—') + (tot.hasTva && !tot.hasStamp ? t.ttcWord : '')).toLocaleUpperCase(ar ? 'ar' : 'fr'));
  const words = hid('words') ? '' : P(`margin-top:${px(12)};${fx('words')}font-weight:bold;`, e(ty.words[l])) + P(fx('words'), wordsText);
  /* payment status: nothing for an unpaid document, a line for "paid" and for a part payment */
  const paidC = k.paid === 'partial' && (k.paidAmt ?? '').trim() ? cents(k.paidAmt!) : null;
  const payLine = hid('paystatus') || tot.bad || !tot.any ? '' : k.paid === 'paid' ? P(`margin-top:${px(10)};color:${main};font-size:${px(15)};letter-spacing:1px;${fx('paystatus')}`, ar ? 'مدفوعة' : 'PAYÉE')
    : k.paid === 'partial' && paidC !== null ? P(`margin-top:${px(10)};font-size:${px(12.5)};${fx('paystatus')}`, `${ar ? 'مبلغ مدفوع' : 'Acompte versé'}${t.colon} ${fmt(paidC)} — ${ar ? 'المتبقي للدفع' : 'Reste à payer'}${t.colon} ${fmt(base - paidC)}`) : '';
  const terms = ([['validity', t.validity, k.validity], ['payment', t.payment, k.payment], ['delay', t.delay, k.delay]] as [string, string, string][]).filter(x => x[2]?.trim() && !hid(x[0])).map(([key, a, v]) => P(`font-size:${px(12)};${fx(key)}`, `<b>${e(a)}${t.colon}</b> ${br(v.trim())}`)).join('');
  const notes = k.notes?.trim() && !hid('notes') ? P(`font-size:${px(12)};margin-top:${terms ? px(4) : '0'};${fx('notes')}`, br(k.notes.trim())) : '';
  const cond = terms || notes ? `<div style="margin-top:${px(12)}">${terms}${notes}</div>` : '';
  const seal = k.seal?.startsWith('data:image/') && !hid('seal') ? `<br><img src="${k.seal}" alt="" style="max-height:${px(92)};max-width:${px(200)}">` : '';
  const signCell = (txt: string, extra = '') => `<td width="50%" valign="top" align="center" style="padding:0;border:0;text-align:center;height:${px(84)};${fx('sign')}${extra}">${e(txt)}${extra ? '' : seal}</td>`;
  const sign = hid('sign') ? '' : table(`<tr>${invClientSign(k) ? signCell(ty.sign2[l], `color:${main};`) : `<td width="50%" style="border:0;padding:0">&nbsp;</td>`}${signCell(t.sign)}</tr>`, 18, 'break-inside:avoid');
  const foot = (() => {
    const contact = [[t.tel, k.phone], [t.fax, k.fax], [t.mail, k.email]].filter(x => x[1]?.trim()).map(([a, v]) => `${e(a)}${t.colon} ${ltr(v.trim())}`).join(' / ');
    const lines: [string, string][] = [['legal', k.legal?.trim() ? e(k.legal.trim()) : ''], ['seat', k.seat?.trim() ? `${e(t.seat)}${t.colon} ${e(k.seat.trim())}` : ''], ['contact', contact], ...(k.footer?.trim() ? k.footer.trim().split('\n').map(x => ['footer', e(x)] as [string, string]) : [])];
    const shown = lines.filter(x => x[1] && !hid(x[0]));
    return shown.length ? `<div style="margin-top:${px(14)};padding-top:${px(6)};border-top:1px solid ${T.line}">${shown.map(([key, x]) => P(`color:#444;font-size:${px(10.5)};${fx(key)}`, x, 'center')).join('')}</div>` : '';
  })();

  /* ----- layout ----- */
  const sellerBlock = `${logo || '&nbsp;'}${nameUnderLogo}${activity}`;
  // A chosen logo position (left / centre / right) puts the logo block on its own row above; "auto" keeps the template's place.
  const sellerHead = `<td width="52%" valign="top" style="padding:0;border:0;text-align:${start}" align="${start}">${lpos ? '&nbsp;' : sellerBlock}</td>`;
  const logoRow = lpos ? table(`<tr><td align="${lpos}" style="padding:0;border:0;text-align:${lpos}">${sellerBlock}</td></tr>`, 0) : '';
  const stackTop = table(`<tr>${sellerHead}<td width="48%" valign="top" style="padding:0;border:0;text-align:${end}" align="${end}">${idHtml || '&nbsp;'}</td></tr>`, 0);
  const sideTop = table(`<tr>${sellerHead}<td width="40%" valign="top" style="padding:0;border:0;text-align:${end}" align="${end}">${dateStr ? P(`font-size:${px(12.5)};${fx('dateline')}`, dateStr, end) : ''}</td></tr>`, 0)
    + title
    + table(`<tr><td width="49%" valign="top" style="padding:0;border:0"><table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed"><tr>${td(`<b style="color:${main}">${e(t.seller)}</b>`, `${T.tint === '#FFFFFF' ? '' : fill(tint)}text-align:${start}`)}</tr><tr>${td(`${idHtml.replace(/align="(left|right)"/g, `align="${start}"`).replace(/text-align:(left|right)/g, `text-align:${start}`) || '&nbsp;'}`, `text-align:${start}`)}</tr></table></td><td width="2%" style="padding:0;border:0">&nbsp;</td><td width="49%" valign="top" style="padding:0;border:0">${cTable(cMain, 0) || '&nbsp;'}</td></tr>`, 12)
    + cTable(cObj, 6);
  const top = logoRow + (T.parties === 'side' ? sideTop : T.mid ? stackTop + dateLine + cTable([...cMain, ...cObj], 14) + title + gapAfter : stackTop + titleBlock + cTable([...cMain, ...cObj], 14));
  const totalsBox = inline ? '' : table(`<tr><td width="50%" style="border:0;padding:0">&nbsp;</td><td width="50%" valign="top" style="border:0;padding:0">${table(`<colgroup><col width="55%"><col width="45%"></colgroup>${tl.map(x => totalRow(x, 1)).join('')}`, 0)}</td></tr>`, 0);
  return `<div class="cvpage inv" dir="${dir}" lang="${l}" style="--mg:1mm;--fs:${size}px;--lh:1.4;--ff:${stack};color:#000;font-family:${stack};font-size:${size}px;line-height:1.4;padding:${word ? '0' : '11mm 14mm 0'}">${top}${items}${totalsBox}${words}${payLine}${cond}${sign}${foot}</div>`;
}
