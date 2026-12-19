import { isExtra, isMf, lineOrder, setBlockFields } from './extra-fields';
import { GROUPS, GROUPS_FR, FR_NAME, askFr, fullFr } from './talab-more';
// "طلب خطي": Arabic (default), French or English, chosen per document (talab.lang), independent of the CV language.
import { isFemale } from './gender';
import { CV, FONTS, fontStack, fullName } from './model';
import { blockIds, blockMap, bodyLines, mfValues, refHtml, sectionHtml } from './model-fields';
import { CLOSING_L, DLang, MILITARY_L, MODEL_TXT, modelOf, OPEN_L, SUBJECTS_L, TYPE_TXT, WORDS, certTextL, docLang, fmtDate, jobBodyL, otherAskL } from './doclang';

export const isArabic = (s: string) => /[\u0621-\u064A]/.test(s);
export const TALAB_KEYS = ['rg', 'idon', 'idType', 'idNo', 'idDate', 'idPlace', 'idBirth', 'idAddr', 'type', 'name', 'birthDate', 'birthPlace', 'address', 'phone', 'email', 'city', 'date', 'recipient', 'org', 'position', 'subject', 'reference', 'certs', 'experience', 'military', 'target', 'reason', 'acct', 'eff', 'eff2', 'attach', 'body', 'header', 'hgap', 'topos', 'tobf', 'toaf', 'sbbf', 'sbaf', 'font', 'size', 'line', 'margin'];
export const MILITARY: [string, string][] = [['', 'بدون ذكر'], ['done', 'أديت الخدمة الوطنية'], ['exempt', 'معفى من الخدمة الوطنية'], ['deferred', 'مؤجل']];

/* ---------- request types ---------- */
/** Extra fields a type can show besides the recipient. `labels` renames a field for that type (the request is always Arabic). */
export type TalabType = { id: string; name: string; fields: string[]; labels?: Record<string, string>; to?: string; merge?: boolean; group?: number };
const JOB = ['org', 'position', 'reference', 'certs', 'experience', 'military'];
const WHY = 'السبب (اختياري)';
export const TYPES: TalabType[] = [
  { id: 'job', name: 'طلب توظيف', fields: JOB },
  { id: 'contest', name: 'مشاركة في مسابقة توظيف', fields: JOB },
  { id: 'substitute', name: 'أستاذ مستخلف', fields: JOB },
  { id: 'worker', name: 'عون أو عامل مهني', fields: JOB },
  { id: 'internship', name: 'طلب تربص', fields: JOB },
  { id: 'renew', name: 'تجديد عقد العمل', fields: JOB },
  { id: 'resign', name: 'طلب استقالة', fields: ['org', 'position', 'eff', 'reason'], merge: true, labels: { org: 'المؤسسة', position: 'المنصب الحالي', eff: 'تاريخ بدء سريان الاستقالة (اختياري)', reason: 'سبب الاستقالة (اختياري)' } },
  { id: 'transfer', name: 'طلب تحويل', fields: ['org', 'position', 'target', 'reason'], merge: true, labels: { org: 'المؤسسة الحالية', position: 'المنصب الحالي', target: 'الجهة المطلوب التحويل إليها', reason: 'سبب التحويل (اختياري)' } },
  { id: 'leave', name: 'طلب عطلة', fields: ['org', 'position', 'eff', 'eff2', 'reason'], merge: true, labels: { org: 'جهة العمل', position: 'نوع العطلة (سنوية، مرضية، بدون أجر...)', eff: 'من تاريخ', eff2: 'إلى تاريخ', reason: WHY } },
  { id: 'booklet', name: 'طلب الاستفادة من دفتر', fields: ['org', 'position', 'reason'], merge: true, labels: { org: 'الجهة المسلِّمة (بريد، بنك، بلدية...)', position: 'اسم الدفتر (دفتر ...)', reason: WHY } },
  { id: 'closepost', name: 'طلب إغلاق الحساب البريدي الجاري', fields: ['org', 'acct', 'reason'], merge: true, to: 'السيد رئيس مركز البريد', labels: { org: 'مركز البريد (المفتوح لديه الحساب)', acct: 'رقم الحساب البريدي الجاري', reason: WHY } },
  { id: 'closebank', name: 'طلب إغلاق الحساب البنكي', fields: ['org', 'acct', 'reason'], merge: true, to: 'السيد مدير الوكالة البنكية', labels: { org: 'البنك / الوكالة', acct: 'رقم الحساب البنكي', reason: WHY } },
  { id: 'reinstate', name: 'طلب إعادة الإدماج الجامعي', fields: ['org', 'position', 'reason'], merge: true, to: 'السيد عميد كلية', labels: { org: 'الجامعة / الكلية', position: 'المستوى والتخصص', reason: 'سبب الانقطاع عن الدراسة' } },
  { id: 'enroll', name: 'طلب تسجيل', fields: ['org', 'position', 'reason'], merge: true, labels: { org: 'المؤسسة', position: 'التسجيل أو التكوين المطلوب', reason: WHY } },
  { id: 'unsub', name: 'طلب إلغاء الاشتراك في خدمة', fields: ['org', 'position', 'acct', 'eff', 'reason'], merge: true, labels: { org: 'مقدم الخدمة', position: 'الخدمة', acct: 'رقم الاشتراك أو العقد', eff: 'تاريخ سريان الإلغاء (اختياري)', reason: WHY } },
  { id: 'prosecutor', name: 'طلب مقابلة وكيل الجمهورية', fields: ['position', 'reference'], to: 'السيد وكيل الجمهورية لدى محكمة', labels: { position: 'موضوع المقابلة', reference: 'القضية أو الشكوى (رقم وتاريخ، إن وجد)' } },
  { id: 'approval', name: 'طلب الموافقة على', fields: ['org', 'position', 'reason'], merge: true, labels: { org: 'الجهة', position: 'المطلوب الموافقة عليه', reason: 'السبب أو المبرر (اختياري)' } },
  { id: 'renewdoc', name: 'طلب تجديد', fields: ['org', 'position', 'acct', 'eff', 'reason'], merge: true, labels: { org: 'الجهة المعنية', position: 'ما يُراد تجديده (بطاقة، رخصة، اشتراك...)', acct: 'رقمه (إن وجد)', eff: 'تاريخ انتهاء صلاحيته', reason: WHY } },
  { id: 'document', name: 'طلب تسليم وثيقة', fields: ['org', 'position', 'reason'], merge: true, labels: { org: 'الجهة', position: 'الوثيقة المطلوبة (شهادة عمل، كشف راتب...)', reason: 'الغرض منها (اختياري)' } },
  { id: 'reconsider', name: 'طلب إعادة النظر / تظلم', fields: ['org', 'position', 'reference', 'reason'], merge: true, labels: { org: 'الجهة', position: 'القرار أو الوضعية المعنية', reference: 'مرجع القرار (رقم وتاريخ)', reason: 'أسباب الطلب' } },
];
GROUPS.forEach(([, to, list], g) => list.split(';').forEach(name => TYPES.push({ id: `x:${name}`, name, group: g, fields: ['org', 'position', 'reference', 'reason'], merge: true, to, labels: { org: 'الجهة المرسل إليها (بلدية، وكالة، مديرية…)', position: 'تكملة الموضوع (ما بعد عنوان الطلب)' } })));
TYPES.forEach(t => { if (t.group !== undefined) TYPE_TXT.fr[t.id] = { name: FR_NAME[t.id].replace('…', '').trim(), to: GROUPS_FR[t.group][1], labels: { org: 'Organisme destinataire (commune, agence, direction…)', position: 'Complément de l’objet' } }; });
export const TALAB_TYPES: [string, string][] = TYPES.map(t => [t.id, t.name]);
/** Name / field labels of a request type in the language of the interface or of the document. */
export const typeName = (t: TalabType, l: DLang) => (l === 'ar' ? t.name : TYPE_TXT[l][t.id]?.name ?? t.name);
export const typeLabels = (t: TalabType, l: DLang) => (l === 'ar' ? t.labels : TYPE_TXT[l][t.id]?.labels);
export const militaryOptions = (l: DLang): [string, string][] => (l === 'ar' ? MILITARY : MILITARY_L[l]);
export const typeOf = (id: string | undefined): TalabType => TYPES.find(t => t.id === id) ?? TYPES[0];
export const isJobType = (id: string | undefined) => typeOf(id).fields.includes('certs');

const open_ = /(بخصوص|تصحيح|تسوية|إلى|من|في|عن|بعد|بسبب|مقابلة|قبول|مبلغ|وثائق|ضد|^طلب)$/;
const full = (v: Record<string, string>) => { const n = v.type.slice(2), p = v.position?.trim(); return p ? `${n} ${p}` : open_.test(n) ? `${n} ${DOTS}` : n; };

/** Ready-made suggestions per request type (used by suggest.ts). */
const LIFE = ['ظروف شخصية', 'ظروف عائلية', 'ظروف صحية'];
export const HINTS: Record<string, Partial<Record<'position' | 'reason' | 'recipient' | 'target', string[]>>> = {
  resign: { reason: [...LIFE, 'الانتقال إلى منصب آخر', 'مواصلة الدراسة', 'الانتقال إلى ولاية أخرى'], recipient: ['السيد مدير المؤسسة', 'السيد المدير العام', 'السيد مدير الموارد البشرية'] },
  transfer: { reason: ['التقرب من مقر السكن', 'لم الشمل العائلي', ...LIFE], target: ['مؤسسة أخرى بنفس البلدية', 'ولاية ....', 'بلدية ....', 'مديرية ....'], recipient: ['السيد مدير المؤسسة', 'السيد مدير التربية لولاية ....', 'السيد المدير العام'] },
  leave: { position: ['سنوية', 'مرضية', 'بدون أجر', 'استثنائية', 'أمومة'], reason: [...LIFE, 'أداء مناسك العمرة', 'حضور مناسبة عائلية'] },
  booklet: { position: ['دفتر الصكوك البريدية', 'دفتر الصكوك البنكية', 'الدفتر العائلي', 'دفتر التوفير'], reason: ['انتهاء الدفتر السابق', 'ضياع الدفتر السابق', 'فتح حساب جديد'], recipient: ['السيد رئيس مركز البريد', 'السيد مدير الوكالة البنكية', 'السيد رئيس المجلس الشعبي البلدي'] },
  closepost: { reason: ['عدم الحاجة إلى الحساب', 'فتح حساب في مؤسسة أخرى', 'تغيير مكان الإقامة'], recipient: ['السيد رئيس مركز البريد', 'السيد مدير بريد الجزائر'] },
  closebank: { reason: ['عدم الحاجة إلى الحساب', 'فتح حساب في بنك آخر', 'تغيير مكان الإقامة'], recipient: ['السيد مدير الوكالة البنكية', 'السيد مدير البنك'] },
  reinstate: { position: ['السنة الأولى ليسانس', 'السنة الثانية ليسانس', 'السنة الثالثة ليسانس', 'السنة الأولى ماستر', 'السنة الثانية ماستر'], reason: [...LIFE, 'ظروف مادية', 'ظروف قاهرة'], recipient: ['السيد عميد كلية ....', 'السيد رئيس الجامعة', 'السيد مدير المعهد'] },
  enroll: { position: ['السنة الأولى', 'تكوين مهني', 'دورة تكوينية', 'التكوين عن بعد'], recipient: ['السيد مدير المؤسسة', 'السيد مدير مركز التكوين المهني'] },
  unsub: { position: ['الإنترنت', 'الهاتف الثابت', 'الهاتف النقال', 'الكهرباء والغاز', 'الماء', 'التلفزيون عبر الأقمار الصناعية'], reason: ['عدم الحاجة إلى الخدمة', 'الانتقال إلى مقر آخر', 'تغيير مقدم الخدمة', 'ظروف مادية'], recipient: ['السيد مدير الوكالة التجارية', 'السيد المدير الجهوي'] },
  prosecutor: { position: ['شكوى تقدمت بها', 'متابعة ملف قضية', 'تسوية وضعية قضائية', 'قضية تخصني'], recipient: ['السيد وكيل الجمهورية لدى محكمة ....'] },
  approval: { position: ['تغيير التخصص', 'مواصلة الدراسة', 'إجراء تربص ميداني', 'فتح نشاط تجاري'], reason: LIFE },
  renewdoc: { position: ['بطاقة التعريف الوطنية', 'جواز السفر', 'رخصة السياقة', 'بطاقة الإقامة', 'عقد الإيجار', 'بطاقة الشفاء', 'السجل التجاري'], reason: ['انتهاء الصلاحية', 'ضياع الوثيقة', 'تلف الوثيقة'] },
  document: { position: ['شهادة عمل', 'كشف الراتب', 'شهادة ميلاد', 'شهادة إقامة', 'شهادة مدرسية', 'كشف النقاط'], reason: ['ملف إداري', 'ملف تقاعد', 'طلب قرض', 'ملف سفر'] },
  reconsider: { position: ['القرار الصادر في حقي', 'نتيجة المسابقة', 'قرار الرفض', 'وضعيتي الإدارية'], reason: ['عدم أخذ وثائقي بعين الاعتبار', 'خطأ في الإجراءات', 'ظروف قاهرة', 'ظروف صحية'] },
};

/* ---------- certificates ---------- */
/** A qualification in the request. Stored as JSON in talab.certs so each one keeps its own details. */
export type Cert = { d: string; s: string; i: string; y: string; on: boolean };
const s = (v: unknown) => (typeof v === 'string' ? v : '');
export const emptyCert = (): Cert => ({ d: '', s: '', i: '', y: '', on: true });
export function parseCerts(raw: string | undefined): Cert[] {
  try {
    const a = JSON.parse(raw || '[]');
    return Array.isArray(a) ? a.filter(x => x && typeof x === 'object').map(x => ({ d: s(x.d), s: s(x.s), i: s(x.i), y: s(x.y), on: x.on !== false })) : [];
  } catch { return []; }
}
export const saveCerts = (k: Record<string, string>, certs: Cert[]) => { k.certs = JSON.stringify(certs); };

/* ---------- per-field formatting ---------- */
/** Formattable parts of the letter. Stored as fb_<key> ('1'/'0'), fu_<key> ('1') and fs_<key> (px). */
export const FMT_BOLD_DEFAULT = ['state', 'recipient', 'org', 'sign'];
/** Field titles (الاسم واللقب، تاريخ ومكان الميلاد، العنوان...) are formatted with l_<key>: bold / underline / size like any field.
 *  The applicant lines are plain by default; the subject, reference and attachments titles are bold and underlined as in the usual model. */
export const LABEL_KEYS = ['name', 'born', 'address', 'phone', 'email', 'subject', 'reference', 'attach'] as const;
const LABEL_STRONG = ['l_subject', 'l_reference', 'l_attach'];
export const FMT_SIZES = [10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 32];
/** Which parts are bold / underlined when nothing was chosen (the honour declaration has its own set). */
export type FmtDef = { b: string[]; u: string[] };
export const FMT_DEFAULT: FmtDef = { b: [...FMT_BOLD_DEFAULT, ...LABEL_STRONG], u: LABEL_STRONG };
/** Empty lines after the official header (0–10), chosen per document. */
export const headerLines = (k: Record<string, string> | undefined) => Math.max(0, Math.min(10, Math.round(Number(k?.hlines) || 0)));
/** Keys whose unset parts follow another field: the name inside the identity sentence follows the applicant name until it gets its own format. */
/** Titles of a model's own fields (mt_ Arabic, mtf_ French, mte_ English) are bold until switched off. */
const isTitleKey = (key: string) => /^mt[fe]?_/.test(key);
const FMT_INHERIT: Record<string, string> = { idName: 'name' };
export function fmtOf(k: Record<string, string>, key: string, def: FmtDef = FMT_DEFAULT): { b: boolean; u: boolean; size: number; font: string } {
  const b = k['fb_' + key], u = k['fu_' + key], size = Number(k['fs_' + key]);
  const ff = k['ff_' + key], from = FMT_INHERIT[key];
  if (from) {
    const p = fmtOf(k, from, def);
    return { b: b === '1' ? true : b === '0' ? false : p.b, u: u === '1' ? true : u === '0' ? false : p.u, size: size >= 8 && size <= 60 ? size : p.size, font: FONTS.some(x => x[0] === ff) ? ff : p.font };
  }
  return { b: b === '1' ? true : b === '0' ? false : def.b.includes(key) || isTitleKey(key), u: u === '1' ? true : u === '0' ? false : def.u.includes(key), size: size >= 8 && size <= 60 ? size : 0, font: FONTS.some(x => x[0] === ff) ? ff : '' };
}
export function toggleFmt(k: Record<string, string>, key: string, kind: 'b' | 'u', fdef: FmtDef = FMT_DEFAULT) {
  const next = !fmtOf(k, key, fdef)[kind], name = `f${kind}_${key}`, def = fdef[kind].includes(key) || (kind === 'b' && isTitleKey(key));
  if (next === def && !FMT_INHERIT[key]) delete k[name]; else k[name] = next ? '1' : '0';
}

/** What the letter prints: the talab field, else the CV value when it is usable in an Arabic letter, else nothing. */
export function talabValues(cv: CV) {
  const k = cv.talab, p = cv.personal, dl = docLang(k);
  // The CV's own values are reused only when they are written in the language of the request.
  const ar = (x: string | undefined) => (dl === 'ar' ? (x && isArabic(x) ? x : '') : x && !isArabic(x) ? x : '');
  const type = typeOf(k.type);
  // A field that the chosen type does not use is ignored, so switching type never prints stale text.
  const gated = Object.fromEntries(['org', 'position', 'reference', 'experience', 'military', 'target', 'reason', 'acct', 'eff', 'eff2'].map(f => [f, type.fields.includes(f) ? k[f] ?? '' : '']));
  return {
    ...k,
    ...gated,
    type: type.id,
    lang: dl,
    // nf_<key> = the field was cleared on purpose: the CV's data is not put back until something is typed.
    name: k.name || (k.nf_name ? '' : ar(fullName(cv))),
    birthDate: k.birthDate || (k.nf_birthDate ? '' : p.birthDate || ''),
    birthPlace: k.birthPlace || (k.nf_birthPlace ? '' : ar(p.birthPlace)),
    address: k.address || (k.nf_address ? '' : ar([p.address, p.city].filter(Boolean).join(dl === 'ar' ? '، ' : ', '))),
    phone: k.phone || (k.nf_phone ? '' : p.phone || ''),
    email: k.email || (k.nf_email ? '' : p.email || ''),
    city: k.city || (k.nf_city ? '' : ar(p.city)),
    female: isFemale(cv, k.gender),
  } as unknown as Record<string, string> & { female: boolean };
}
const DOTS = '..............................';
const SHORT = '....................';
const or = (v: string | undefined, d = DOTS) => v?.trim() || d;
/** Dates in the written request read year first: 1998/07/17. */
export const ymd = (iso: string) => iso.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$1/$2/$3');
const NODATE = '..../../....';

const SUBJECTS: Record<string, (v: Record<string, string>) => string> = {
  job: v => `طلب توظيف في منصب ${or(v.position)}`,
  contest: v => `طلب المشاركة في مسابقة التوظيف للالتحاق برتبة ${or(v.position)}`,
  substitute: v => `طلب توظيف بصفة أستاذ${v.female ? 'ة مستخلفة' : ' مستخلف'} في مادة ${or(v.position)}`,
  worker: v => `طلب عمل بصفة ${or(v.position)}`,
  internship: v => `طلب إجراء تربص في مجال ${or(v.position)}`,
  renew: () => 'طلب تجديد عقد العمل',
  resign: () => 'طلب استقالة',
  transfer: v => `طلب تحويل${v.target ? ` إلى ${v.target}` : ''}`,
  leave: v => `طلب عطلة ${or(v.position)}`,
  booklet: v => `طلب الاستفادة من ${or(v.position, 'دفتر ...............')}`,
  closepost: () => 'طلب إغلاق الحساب البريدي الجاري',
  closebank: () => 'طلب إغلاق الحساب البنكي الجاري',
  reinstate: () => 'طلب إعادة الإدماج الجامعي',
  enroll: v => `طلب تسجيل في ${or(v.position)}`,
  unsub: v => `طلب إلغاء الاشتراك في خدمة ${or(v.position)}`,
  prosecutor: () => 'طلب مقابلة السيد وكيل الجمهورية',
  approval: v => `طلب الموافقة على ${or(v.position)}`,
  renewdoc: v => `طلب تجديد ${or(v.position)}`,
  document: v => `طلب تسليم ${or(v.position)}`,
  reconsider: v => `طلب إعادة النظر في ${or(v.position)}`,
};
export function talabSubject(cv: CV): string {
  const v = talabValues(cv);
  const dl = docLang(cv.talab);
  return v.subject || (dl === 'ar' ? (SUBJECTS[v.type]?.(v) ?? full(v)) : (SUBJECTS_L[dl][v.type]?.(v) ?? (dl === 'fr' && FR_NAME[v.type] ? fullFr(v) : full(v))));
}

/* ---------- gender of the recipient ---------- */
const AR = '\\u0621-\\u064A';
const AR_PAIRS: [string, string][] = [['السيد', 'السيدة'], ['مدير', 'مديرة'], ['المدير', 'المديرة'], ['رئيس', 'رئيسة'], ['الرئيس', 'الرئيسة'], ['عميد', 'عميدة'], ['العميد', 'العميدة'], ['وكيل', 'وكيلة'], ['الوكيل', 'الوكيلة'], ['مسؤول', 'مسؤولة'], ['المسؤول', 'المسؤولة'], ['أمين', 'أمينة'], ['الأمين', 'الأمينة'], ['رئيس', 'رئيسة'], ['مفتش', 'مفتشة'], ['المفتش', 'المفتشة'], ['قائد', 'قائدة'], ['القائد', 'القائدة'], ['منسق', 'منسقة'], ['المنسق', 'المنسقة']];
const FR_PAIRS: [string, string][] = [['Monsieur', 'Madame'], ['Directeur', 'Directrice'], ['Président', 'Présidente'], ['Doyen', 'Doyenne'], ['Recteur', 'Rectrice'], ['Procureur', 'Procureure'], ['Responsable', 'Responsable'], ['Inspecteur', 'Inspectrice'], ['Chef', 'Cheffe']];
/** Turns the titles of a recipient into the feminine (or back to the masculine): السيد مدير → السيدة مديرة, Monsieur le Directeur → Madame la Directrice. */
export function genderRecipient(text: string, l: DLang, female: boolean): string {
  const pairs = l === 'ar' ? AR_PAIRS : l === 'fr' ? FR_PAIRS : [];
  let out = text;
  for (const [m, f] of pairs) {
    const [from, to] = female ? [m, f] : [f, m];
    out = l === 'ar' ? out.replace(new RegExp(`(?<![${AR}])${from}(?![${AR}])`, 'g'), to) : out.replace(new RegExp(`\\b${from}\\b`, 'g'), to);
  }
  return out;
}
/** Chosen with the male / female chips of the recipient; until then it follows the wording typed in the recipient. */
export const recipientGender = (k: Record<string, string> | undefined): '' | 'm' | 'f' => (k?.rg === 'f' || k?.rg === 'm' ? k.rg : '');
export function isMadam(cv: CV): boolean {
  const g = recipientGender(cv.talab);
  if (g) return g === 'f';
  const dl = docLang(cv.talab);
  return dl === 'ar' ? /السيدة/.test(cv.talab.recipient ?? '') : WORDS[dl].madam.test(talabRecipient(cv));
}

/** The recipient as typed (several lines allowed) or the default for the type. */
export function talabRecipient(cv: CV): string {
  const g = recipientGender(cv.talab), dl = docLang(cv.talab);
  const raw = rawRecipient(cv);
  return g ? genderRecipient(raw, dl, g === 'f') : raw;
}
function rawRecipient(cv: CV): string {
  const v = talabValues(cv), t = typeOf(v.type);
  if (v.recipient?.trim()) return v.recipient;
  const dl = docLang(cv.talab);
  if (dl !== 'ar') {
    const to = TYPE_TXT[dl][t.id]?.to ?? WORDS[dl].defaultTo;
    return t.merge && v.org?.trim() ? `${to}\n${v.org.trim()}` : `${to} ${DOTS}`;
  }
  const base = t.to ?? 'السيد مدير';
  return t.merge && v.org?.trim() ? `${base} ${v.org.trim()}` : `${base} ${DOTS}`;
}

/** Each typed part of a qualification (certificate, specialty, issuer, year) has its own format key: cert_d / cert_s / cert_i / cert_y. */
export const CERT_FMT_KEYS = ['cert_d', 'cert_s', 'cert_i', 'cert_y'] as const;
type Seg = { t: string; k?: string };
/** The qualification line cut into its typed parts (same wording as certText / certTextL), so each part can carry its own format. */
export function certSegs(dl: DLang, c: Cert): Seg[] {
  const g = (t: string, k?: string): Seg[] => (t ? [{ t, k }] : []);
  const w = dl === 'fr' ? [', spécialité ', ', délivré par ', ' en ', ''] : dl === 'en' ? [' in ', ' from ', ' (', ')'] : [' تخصص ', ' من ', ' سنة ', ''];
  return [...g(or(c.d), 'cert_d'), ...(c.s ? [...g(w[0]), ...g(c.s, 'cert_s')] : []), ...(c.i ? [...g(w[1]), ...g(c.i, 'cert_i')] : []), ...(c.y ? [...g(w[2]), ...g(c.y, 'cert_y'), ...g(dl === 'en' ? w[3] : '')] : [])];
}
const certText = (c: Cert) => `${or(c.d)}${c.s ? ` تخصص ${c.s}` : ''}${c.i ? ` من ${c.i}` : ''}${c.y ? ` سنة ${c.y}` : ''}`;

/** Paragraphs for the new (non-job) types: [what is asked, optional reason, optional extras]. */
function otherAsk(v: Record<string, string> & { female: boolean }): { ask: string; why?: string; more?: string } {
  const pos = or(v.position), at = v.org?.trim() ? ` على مستوى ${v.org.trim()}` : '';
  const eff = v.eff ? ymd(v.eff) : '', eff2 = v.eff2 ? ymd(v.eff2) : '';
  const reason = v.reason?.trim(), acct = v.acct?.trim();
  const because = reason ? `وذلك بسبب ${reason}.` : undefined;
  switch (v.type) {
    case 'resign': return { ask: `قبول استقالتي من منصبي ${pos}${at}${eff ? ` ابتداء من تاريخ ${eff}` : ''}`, why: reason ? `وذلك بسبب ${reason}.` : 'وذلك لظروف شخصية خاصة.', more: 'وإني على استعداد لتسليم ما بحوزتي من مهام ووثائق وفق الإجراءات المعمول بها، وأشكركم على ما أتيح لي من فرصة للعمل لديكم.' };
    case 'transfer': return { ask: `تحويلي من منصبي ${pos}${at} إلى ${or(v.target)}`, why: reason ? `وذلك بسبب ${reason}.` : 'وذلك لظروف شخصية وعائلية.', more: 'وأرجو من سيادتكم التكرم بالموافقة على طلبي هذا، مع استعدادي لتقديم كل الوثائق التي تثبت ذلك.' };
    case 'leave': return { ask: `منحي عطلة ${pos}${eff && eff2 ? ` للفترة الممتدة من ${eff} إلى ${eff2}` : eff ? ` ابتداء من ${eff}` : eff2 ? ` إلى غاية ${eff2}` : ''}`, why: because, more: 'وأتعهد باستئناف عملي فور انتهاء مدة العطلة.' };
    case 'booklet': return { ask: `الاستفادة من ${or(v.position, 'دفتر ...............')}${at}`, why: reason ? `وذلك بسبب ${reason}.` : 'وذلك لحاجتي إليه.' };
    case 'closepost': return { ask: `إغلاق حسابي البريدي الجاري رقم ${or(acct)}${v.org ? ` المفتوح لدى ${v.org.trim()}` : ''}`, why: reason ? `وذلك بسبب ${reason}.` : 'وذلك بناء على رغبتي الشخصية.', more: 'وأرجو منكم تسليمي الرصيد المتبقي في الحساب (إن وجد) وتسوية كل ما يترتب على ذلك وفق الإجراءات المعمول بها.' };
    case 'closebank': return { ask: `إغلاق حسابي البنكي الجاري رقم ${or(acct)}${v.org ? ` المفتوح لدى ${v.org.trim()}` : ''}`, why: reason ? `وذلك بسبب ${reason}.` : 'وذلك بناء على رغبتي الشخصية.', more: 'وأتعهد بإرجاع دفتر الصكوك وبطاقة السحب الخاصين بالحساب، وأرجو تسليمي الرصيد المتبقي (إن وجد) وشهادة تثبت إغلاق الحساب.' };
    case 'reinstate': return { ask: `إعادة إدماجي بالجامعة لمواصلة دراستي في ${or(v.position, 'المستوى والتخصص ..........')}${at}`, why: `وقد انقطعت عن الدراسة ${reason ? `بسبب ${reason}` : 'لظروف خاصة'}.`, more: 'وإني أرغب في مواصلة مساري الدراسي واستكمال تكويني الجامعي، مع التزامي باحترام النظام الداخلي للمؤسسة.' };
    case 'enroll': return { ask: `تسجيلي في ${pos}${at}`, why: because };
    case 'unsub': return { ask: `إلغاء اشتراكي في خدمة ${pos}${v.org ? ` لدى ${v.org.trim()}` : ''}${acct ? ` (رقم الاشتراك: ${acct})` : ''}${eff ? ` ابتداء من تاريخ ${eff}` : ''}`, why: reason ? `وذلك بسبب ${reason}.` : 'وذلك بناء على رغبتي الشخصية.', more: 'وأرجو منكم إيقاف الخدمة وكل ما يترتب عنها من فوترة أو اقتطاعات، وإفادتي بما يثبت ذلك.' };
    case 'prosecutor': return { ask: `تمكيني من مقابلة سيادتكم قصد عرض موضوع ${pos}`, why: v.reference ? 'وذلك بخصوص القضية أو الشكوى المذكورة في المرجع.' : undefined, more: 'وإني على استعداد للحضور في الوقت الذي تحددونه لي، وأشكركم على حسن تفهمكم.' };
    case 'approval': return { ask: `الموافقة على ${pos}${at}`, why: because, more: 'وأرجو منكم النظر في طلبي هذا بعين الاعتبار.' };
    case 'renewdoc': return { ask: `تجديد ${pos}${acct ? ` رقم ${acct}` : ''}${eff ? `، الذي تنتهي صلاحيته بتاريخ ${eff}` : ''}${at}`, why: because };
    case 'document': return { ask: `تسليمي ${pos}${at}`, why: reason ? `وذلك من أجل ${reason}.` : 'وذلك لحاجتي إلى ذلك.' };
    default: if (/^[xu]:/.test(v.type)) { const t = full(v); return { ask: t.startsWith('طلب ') ? t.slice(4) : `${t.startsWith('تصريح') ? '' : 'تقديم '}${t}`, why: because, more: 'وأرجو منكم التفضل بدراسة ملفي والرد عليه في أقرب الآجال.' }; }
      return { ask: `إعادة النظر في ${pos}${at}${v.reference ? '، موضوع القرار المذكور في المرجع' : ''}`, why: because, more: 'وأرجو منكم دراسة طلبي دراسة معمقة والنظر في إنصافي.' };
  }
}

/** The request text; lines of the model's own information placed "in the text" go just before the closing line. */
export function talabBody(cv: CV): string {
  const base = talabBodyBase(cv), t = typeOf(cv.talab.type), dl = docLang(cv.talab), vals = mfValues(cv.talab, t.id, t.name, dl);
  const intro = bodyLines(vals, dl, 'intro').map(x => x.text), extra = bodyLines(vals, dl, 'body').map(x => x.text);
  if (!intro.length && !extra.length) return base;
  const ls = base.split('\n'), last = ls.pop()!, head = ls.splice(0, 1);
  return [...head, ...intro, ...ls, ...extra, last].join('\n');
}
function talabBodyBase(cv: CV): string {
  const v = talabValues(cv), f = v.female, dl = docLang(cv.talab);
  if (dl !== 'ar') return talabBodyL(cv, dl);
  const madam = isMadam(cv), model = modelOf(cv.talab), mt = model ? MODEL_TXT.ar[model] : undefined;
  const closing = mt ? mt.closing(madam, f) : `وفي انتظار ردكم الذي أرجو أن يكون إيجابيا، تقبلوا ${madam ? 'سيدتي' : 'سيدي'} فائق عبارات التقدير والاحترام.`;
  if (!isJobType(v.type)) {
    const { ask, why, more } = otherAsk(v);
    const hasAttach = (v.attach ?? '').split('\n').some(x => x.trim());
    return [mt ? mt.open(ask) : `يشرفني أن أتقدم إلى سيادتكم المحترمة بطلبي هذا، والمتمثل في ${ask}.`, why, mt ? mt.extra : more, hasAttach ? 'وأرفقت بطلبي الوثائق المبينة أدناه.' : '', closing].filter(Boolean).join('\n');
  }
  const pos = or(v.position), org = or(v.org, 'مؤسستكم المحترمة');
  const ask = ({
    job: `توظيفي في منصب ${pos} على مستوى ${org}`,
    contest: `قبول ملف ترشحي للمشاركة في مسابقة التوظيف للالتحاق برتبة ${pos}${v.reference ? '، موضوع الإعلان المذكور في المرجع' : ''}`,
    substitute: `توظيفي بصفة أستاذ${f ? 'ة مستخلفة' : ' مستخلف'} في مادة ${pos} على مستوى ${org}`,
    worker: `تشغيلي بصفة ${pos} على مستوى ${org}`,
    internship: `قبولي لإجراء تربص تطبيقي في مجال ${pos} على مستوى ${org}`,
    renew: `تجديد عقد عملي في منصب ${pos} على مستوى ${org}`,
  } as Record<string, string>)[v.type];
  const paragraphs = [mt ? mt.open(ask) : `يشرفني أن أتقدم إلى سيادتكم المحترمة بطلبي هذا، والمتمثل في ${ask}.`];
  const certs = parseCerts(v.certs).filter(c => c.on && (c.d || c.s || c.i || c.y));
  const needCert = v.type === 'contest' || v.type === 'substitute';
  const facts: string[] = [];
  if (certs.length === 1 || (!certs.length && needCert)) facts.push(`متحصل${f ? 'ة' : ''} على ${certs.length ? certText(certs[0]) : DOTS}`);
  if (v.experience) { const x = v.experience.replace(/\.+$/, ''); facts.push(x.startsWith('خبرة') ? `ولدي ${x}` : `ولدي خبرة مهنية: ${x}`); }
  if (!f && v.military === 'done') facts.push('وقد أديت التزاماتي تجاه الخدمة الوطنية');
  if (!f && v.military === 'exempt') facts.push('وأنا معفى من التزامات الخدمة الوطنية');
  if (!f && v.military === 'deferred') facts.push('ووضعيتي تجاه الخدمة الوطنية: مؤجل');
  // Several qualifications: one line each, so their details never run together.
  if (certs.length > 1) {
    paragraphs.push(`وأحيط سيادتكم علما أنني متحصل${f ? 'ة' : ''} على الشهادات التالية:`);
    certs.forEach(c => paragraphs.push(`- ${certText(c)}`));
    if (facts.length) paragraphs.push(`كما أحيط سيادتكم علما أنني ${facts.join('، ').replace(/^و/, '')}.`);
  } else if (facts.length) paragraphs.push(`وأحيط سيادتكم علما أنني ${facts.join('، ').replace(/^و/, '')}.`);
  const ready = v.type === 'renew' ? 'وقد حرصت طيلة مدة عملي على أداء مهامي بجدية وانضباط، وأرغب في مواصلة العمل لديكم.'
    : v.type === 'internship' ? 'وذلك قصد تطبيق معارفي النظرية واكتساب خبرة ميدانية، مع التزامي باحترام النظام الداخلي.'
    : `وإني على استعداد تام لأداء المهام الموكلة إلي بكل جدية وانضباط.`;
  const last = mt ? mt.extra : ready; if (last) paragraphs.push(last);
  paragraphs.push(closing);
  return paragraphs.join('\n');
}

/** French / English body: the same structure as the Arabic one, written in that language. */
function talabBodyL(cv: CV, l: 'fr' | 'en'): string {
  const v = talabValues(cv), madam = isMadam(cv), model = modelOf(cv.talab), mt = model ? MODEL_TXT[l][model] : undefined;
  if (!isJobType(v.type)) {
    const { ask, why, more } = l === 'fr' && FR_NAME[v.type] ? askFr(v) : otherAskL(l, v, v.eff ? fmtDate(v.eff, l) : '', v.eff2 ? fmtDate(v.eff2, l) : '');
    const hasAttach = (v.attach ?? '').split('\n').some(x => x.trim());
    return [mt ? mt.open(ask) : OPEN_L[l](ask), why, mt ? mt.extra : more, hasAttach ? WORDS[l].attachIntro : '', mt ? mt.closing(madam, !!v.female) : CLOSING_L[l](madam)].filter(Boolean).join('\n');
  }
  const certs = parseCerts(v.certs).filter(c => c.on && (c.d || c.s || c.i || c.y)).map(c => certTextL(l, c));
  return jobBodyL(l, v, certs, v.type === 'contest' || v.type === 'substitute', madam, model).join('\n');
}

/* ---------- identity paragraph (أنا السيد ... الحامل لبطاقة التعريف ...) ---------- */
export const ID_TYPES: Record<DLang, string[]> = {
  ar: ['بطاقة التعريف الوطنية', 'جواز السفر', 'رخصة السياقة', 'بطاقة الإقامة', 'بطاقة الشفاء'],
  fr: ['Carte nationale d’identité', 'Passeport', 'Permis de conduire', 'Carte de résidence'],
  en: ['National ID card', 'Passport', 'Driving licence', 'Residence card'],
};
const lamAr = (w: string) => (w.startsWith('ال') ? `لل${w.slice(2)}` : `ل${w}`);
export const identityOn = (k: Record<string, string> | undefined) => k?.idon === '1';
/** One sentence presenting the applicant with the identity document (dates year first in Arabic).
 *  `mk(key, text)` wraps each typed value with its own format (the default leaves the text as it is). */
export function talabIdentity(cv: CV, mk: (key: string, text: string) => string = (_k, t) => t): string {
  const k = cv.talab, v = talabValues(cv), dl = docLang(k), f = v.female, dash = (x: string | undefined, d = SHORT) => x?.trim() || d;
  const type = k.idType?.trim() || ID_TYPES[dl][0], date = k.idDate ? (dl === 'ar' ? ymd(k.idDate) : fmtDate(k.idDate, dl)) : NODATE;
  const birth = k.idBirth === '1', addr = k.idAddr === '1';
  const name = mk('name', dash(v.name, DOTS)), no = mk('idNo', dash(k.idNo)), place = mk('idPlace', dash(k.idPlace)), ty = mk('idType', type), dt = mk('idDate', date);
  const bd = mk('birthDate', v.birthDate ? fmtDate(v.birthDate, dl) : NODATE), bp = mk('birthPlace', dash(v.birthPlace)), ad = mk('address', dash(v.address, DOTS));
  if (dl === 'fr') {
    const masc = /^(passeport|permis|livret)/i.test(type);
    return `Je soussigné${f ? 'e' : ''} ${f ? 'Madame' : 'Monsieur'} ${name}${birth ? `, né${f ? 'e' : ''} le ${bd} à ${bp}` : ''}, titulaire de la pièce d’identité : ${ty} n° ${no}, délivré${masc ? '' : 'e'} le ${dt} à ${place}${addr ? `, demeurant à ${ad}` : ''}.`;
  }
  if (dl === 'en') return `I, ${f ? 'Ms.' : 'Mr.'} ${name}${birth ? `, born on ${bd} in ${bp}` : ''}, holder of ${ty} no. ${no}, issued on ${dt} by ${place}${addr ? `, residing at ${ad}` : ''}.`;
  const masc = /^(جواز|دفتر)/.test(type), lamTy = mk('idType', lamAr(type));
  return `أنا الموقع أدناه ${f ? 'السيدة' : 'السيد'} ${name}${birth ? `، ${f ? 'المولودة' : 'المولود'} بتاريخ ${bd} بـ${bp}` : ''}، ${f ? 'الحاملة' : 'الحامل'} ${lamTy} رقم ${no}، ${masc ? 'الصادر' : 'الصادرة'} بتاريخ ${dt} عن ${place}${addr ? `، ${f ? 'الساكنة' : 'الساكن'} بـ${ad}` : ''}.`;
}

/** Plain block layout (a table for the two top corners) so the same HTML serves preview, print and Word. */
/** Page designs of the written request, all in black ink like the usual Algerian models. 'classic' is the original layout. */
export type TDesign = 'classic' | 'frame';
export const TALAB_DESIGNS: Record<TDesign, [string, string, string]> = {
  classic: ['الأصلي', 'Original', 'Original'],
  frame: ['إطار صفحة بسيط', 'Cadre de page simple', 'Simple page border'],
};
export const TALAB_DESIGN_IDS = Object.keys(TALAB_DESIGNS) as TDesign[];
export const talabDesign = (k: Record<string, string>): TDesign => (k.design && k.design in TALAB_DESIGNS ? (k.design as TDesign) : 'classic');
/** Where the official header sits: right, centre (default) or left; same key (hpos) in every tab. */
export const headerAlign = (k: Record<string, string> | undefined, def = 'center') => (k?.hpos === 'right' || k?.hpos === 'left' || k?.hpos === 'center' ? k.hpos : def);

export function renderTalab(cv: CV, word = false): string {
  const v = talabValues(cv), k = cv.talab, dl = docLang(k), ltr = dl !== 'ar', W = ltr ? WORDS[dl as 'fr' | 'en'] : undefined;
  const e = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  /** Wraps already-escaped HTML with the bold / underline / size chosen for that field. */
  const F = (key: string, html: string) => {
    const f = fmtOf(k, key);
    let out = html;
    if (f.b) out = `<b>${out}</b>`;
    if (f.u) out = `<u>${out}</u>`;
    return fontSpan(f, out);
  };
  /** Wraps the HTML with the size and the font chosen for that field (nothing when both are automatic). */
  const fontSpan = (f: { size: number; font: string }, html: string) => {
    const css = [f.size ? `font-size:${f.size}px` : '', f.font ? `font-family:${fontStack(f.font).replace(/"/g, "'")}` : ''].filter(Boolean).join(';');
    return css ? `<span style="${css}">${html}</span>` : html;
  };
  /** A field title with its own format: the text is bold / underlined / sized, the trailing colon follows the bold and size but is never underlined. */
  const LB = (key: string, label: string, after = '') => {
    const f = fmtOf(k, 'l_' + key), m = label.match(/^(.*?)([\s:：]*)$/s)!, text = e(m[1]), sep = m[2] ? e(m[2]) : '';
    let out = (f.u ? `<u>${text}</u>` : text) + sep;
    if (f.b) out = `<b>${out}</b>`;
    return fontSpan(f, out) + after;
  };
  const size = Number(v.size) || 15, line = Number(v.line) || 1.8, margin = Number(v.margin) || 18;
  const stack = fontStack(v.font || (ltr ? 'times' : 'naskh')).replace(/"/g, "'");
  const date = (iso: string | undefined) => `<span dir="ltr">${e(or(fmtDate(iso, dl), NODATE))}</span>`;
  const bornAt = dl === 'fr' ? 'à' : dl === 'en' ? 'in' : 'بـ';
  const born = v.birthDate || v.birthPlace ? `${F('birthDate', date(v.birthDate))} ${bornAt} ${F('birthPlace', e(or(v.birthPlace, SHORT)))}` : F('birthDate', e(DOTS));
  // The recipient may span several lines; everything below simply flows down with the same spacing.
  const lines = talabRecipient(cv).split('\n').map(x => x.trim());
  while (lines.length && !lines[0]) lines.shift();
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  if (lines.length) lines[0] = lines[0].replace(/^(إلى|À|To:?)\s+/, '');
  const org = v.org?.trim(), showOrg = org && !typeOf(v.type).merge && !lines.join(' ').includes(org);
  const attach = (v.attach ?? '').split('\n').map(x => x.replace(/^[-•]\s*/, '').trim()).filter(Boolean);
  const madam = isMadam(cv);
  const out: string[] = [];
  let ul: string[] = [];
  const closeList = () => { if (ul.length) { out.push(`<ul>${ul.join('')}</ul>`); ul = []; } };
  // Each qualification typed in the form keeps its own font / size / bold / underline per part, wherever its text appears in the body.
  setBlockFields(blockIds(typeOf(v.type).id, typeOf(v.type).name));
  const mf = mfValues(k, typeOf(v.type).id, typeOf(v.type).name, dl);
  // A line of the model's own information keeps the font / size / bold chosen for its field, wherever it sits in the text.
  const mfKey = new Map([...bodyLines(mf, dl, 'intro'), ...bodyLines(mf, dl, 'body')].map(x => [x.text.replace(/^\s*[-•]\s+/, '').trim(), x] as const));
  const certPairs = parseCerts(k.certs).filter(c => c.on && (c.d || c.s || c.i || c.y)).map(c => [e(certSegs(dl, c).map(x => x.t).join('')), certSegs(dl, c).map(x => (x.k ? F(x.k, e(x.t)) : e(x.t))).join('')] as const);
  const fc = (esc: string) => {
    certPairs.forEach(([plain], n) => { if (plain) esc = esc.split(plain).join(`\u0000${n}\u0000`); });
    return esc.replace(/\u0000(\d+)\u0000/g, (_m, n) => certPairs[+n][1]);
  };
  const ff = (t: string) => {
    const x = mfKey.get(t.trim()); if (!x) return fc(e(t));
    // The title and the value of a line keep their own formats.
    return x.head && t.trim().startsWith(x.head.text) ? F(x.head.key, e(x.head.text)) + F(x.key, e(t.trim().slice(x.head.text.length))) : F(x.key, e(t));
  };
  for (const l of (v.body || talabBody(cv)).split('\n').filter(x => x.trim())) {
    const m = l.match(/^\s*[-•]\s+(.*)$/);
    if (m) ul.push(`<li>${F('body', ff(m[1]))}</li>`);
    else { closeList(); out.push(`<p class=\"tl-p\" align=\"justify\">${F('body', ff(l))}</p>`); }
  }
  closeList();
  const colon = dl === 'fr' ? ' :' : ':';
  const lab = {
    name: W ? W.name : 'الاسم واللقب: ', born: W ? W.born : 'تاريخ ومكان الميلاد: ', address: W ? W.address : 'العنوان: ', phone: W ? W.phone : 'الهاتف: ', email: W ? W.email : 'البريد الإلكتروني: ',
    subject: W ? W.subject : 'الموضوع', reference: W ? W.reference : 'المرجع', attach: W ? W.attach : 'المرفقات',
  };
  const state = W ? W.state : 'الجمهورية الجزائرية الديمقراطية الشعبية';
  const place = F('city', e(or(v.city, SHORT)));
  const dateCell = W ? W.at(place, F('date', date(v.date))) : `${place} في: ${F('date', date(v.date))}`;
  const to = `${W ? W.to : 'إلى '}${lines.map(e).join('<br>')}`;
  const hello = W ? W.hello(madam) : `${madam ? 'سيدتي المحترمة' : 'سيدي المحترم'}،`;
  const sign = W ? W.sign(v.female) : `إمضاء المعني${v.female ? 'ة' : ''}`;
  // Each line of the applicant block can be hidden, and its label alone can be hidden (the value then stands by itself).
  const line1 = (key: string, label: string, html: string) => (k['hide_' + key] === '1' ? '' : `${k['nolabel_' + key] === '1' ? '' : LB(key, label)}${html}`);
  const rows: Record<string, () => string> = {
    name: () => line1('name', lab.name, F('name', e(or(v.name)))),
    born: () => line1('born', lab.born, born),
    address: () => line1('address', lab.address, F('address', e(or(v.address)))),
    phone: () => line1('phone', lab.phone, `<span dir="ltr">${F('phone', e(or(v.phone, SHORT)))}</span>`),
    email: () => line1('email', lab.email, `<span dir="ltr">${F('email', e(or(v.email, DOTS)))}</span>`),
  };
  const extra = (id: string) => line1(id, k['xt_' + id]?.trim() ? k['xt_' + id].trim() + colon + ' ' : '', F('xv_' + id, `<span dir="auto">${e(or(k['xv_' + id]))}</span>`));
  const mfLine = blockMap(mf, dl, e, F);
  const own = (id: string) => { const x = mfLine.get(id); return !x || k['hide_' + id] === '1' ? '' : `${k['nolabel_' + id] === '1' ? '' : x.t + ' '}${x.v}`; };
  const block = lineOrder(k).map(id => (isExtra(id) ? extra(id) : isMf(id) ? own(id) : rows[id]())).filter(Boolean).join('<br>');
  const dir = ltr ? 'ltr' : 'rtl', start = ltr ? 'left' : 'right', end = ltr ? 'right' : 'left';
  const design = talabDesign(k), ha = headerAlign(k);
  const blanks = '<p style="margin:0">&nbsp;</p>'.repeat(v.header === '1' ? headerLines(k) : 0);
  /** Optional blank lines, each one on its own: before / after the recipient (tobf, toaf) and before / after the subject (sbbf, sbaf). */
  const BLK = '<p class="tl-gap" style="margin:0">&nbsp;</p>';
  const gapTo = (h: string) => (k?.tobf === '1' ? BLK : '') + h + (k?.toaf === '1' ? BLK : '');
  /** Where the recipient block sits on the sheet: right, centre (default) or left. */
  const tp = k?.topos === 'left' || k?.topos === 'right' ? k.topos : 'center';
  const gapSub = (h: string) => (k?.sbbf === '1' ? BLK : '') + h + (k?.sbaf === '1' ? BLK : '');
  const stateP = (css = '') => (v.header === '1' ? `<p class="tl-state" align="${ha}" style="text-align:${ha};${v.hgap === '0' ? 'margin-bottom:1.4em;' : ''}${css}">${F('state', e(state))}</p>${blanks}` : '');
  const T = (css: string, rows: string) => `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;${css}">${rows}</table>`;
  const subjectP = (css = '') => gapSub(`<p style="${css}">${LB('subject', lab.subject + colon, ' ')}${F('subject', e(talabSubject(cv)))}${ltr ? '' : '.'}</p>`);
  const refP = (v.reference ? `<p>${LB('reference', lab.reference + colon, ' ')}${F('reference', e(v.reference))}${ltr ? '' : '.'}</p>` : '') + refHtml(mf, dl, e, F);
  const attachHtml = attach.length ? `<p>${LB('attach', lab.attach + colon)}</p><ul>${attach.map(a => `<li>${F('attach', e(a))}</li>`).join('')}</ul>` : '';
  const idHtml = identityOn(k) ? `<p class="tl-p tl-id" align="justify">${F('idp', `<span dir="${dir}">${talabIdentity(cv, (key, t) => F(key === 'name' ? 'idName' : key, e(t)))}</span>`)}</p>` : '';
  const bodyHtml = `<p class="tl-hello" style="margin-top:1em">${hello}</p>${idHtml}${out.join('')}${sectionHtml(mf, dl, e, F)}`;
  const toHtml = `${F('recipient', to)}${showOrg ? `<br>${F('org', e(org))}` : ''}`;
  const top = `<table class="tl-top" width="100%" dir="${dir}"><tr><td valign="top" align="${start}">${block}</td><td valign="top" align="${end}" style="text-align:${end}">${dateCell}</td></tr></table>`;
  const page = (inner: string, frame = '') => `<div class="cvpage talab" dir="${dir}" lang="${dl}" ${frame ? `data-frame="${frame}" style="--fc:#000;` : 'style="'}--mg:${margin}mm;--fs:${size}px;--lh:${line};--ff:${stack}${word ? '' : frame ? ';padding-top:max(0mm,calc(1em*var(--lh) - 4mm))' : ';padding-top:calc(var(--mg)*.5)'}">${inner}</div>`;
  const signP = `<p class="tl-sign" align="${end}" style="text-align:${end};margin-top:2.5em">${F('sign', e(sign))}</p>`;
  switch (design) {
    case 'frame': {
      const inner = stateP() + top + gapTo(`<p class="tl-to" align="${tp}" style="text-align:${tp};margin:1.8em 0 1.4em">${toHtml}</p>`) + subjectP() + refP + bodyHtml + attachHtml + signP;
      return word ? page(T('border:1px solid #000', `<tr><td valign="top" style="border:1px solid #000;padding:6mm 8mm">${inner}</td></tr>`)) : page(inner, 'single');
    }
    default:
      return page(stateP() + top + gapTo(`<p class="tl-to" align="${tp}" style="text-align:${tp}">${toHtml}</p>`) + subjectP() + refP + bodyHtml + attachHtml + signP);
  }
}

