// "تصريح شرفي" (honour declaration): Arabic (default), French or English, chosen per document (honor.lang), independent of the CV language.
// Layout follows the attached model: official header, title, identity paragraph, "I declare on my honour that:",
// the declaration (dotted line when empty), closing sentence, place and date, signature, optional page frame.
import { genderText, isFemale } from './gender';
import { CV, fontStack, fullName } from './model';
import { HONOR_CLOSINGS_L, HONOR_LINES_L, HONOR_WORDS, docLang, fmtDate } from './doclang';
import { FmtDef, fmtOf, headerAlign, headerLines, isArabic } from './talab';

/** Bold / underline defaults of the model (header and signature underlined, almost everything bold). */
export const HONOR_FMT: FmtDef = {
  b: ['state', 'title', 'lead', 'name', 'birthDate', 'birthPlace', 'idNo', 'idDate', 'idPlace', 'decl', 'closing', 'city', 'date', 'sign'],
  u: ['state', 'sign'],
};
/** Parts of the page that have their own bold / underline / size buttons, in page order. */
export const HONOR_PARTS = ['state', 'title', 'lead', 'intro', 'decl', 'closing', 'sign'] as const;
export const DEFAULT_CLOSING = 'أمضي هذا التصريح للإدلاء به عند الحاجة القانونية.';
export const HONOR_CLOSINGS = [DEFAULT_CLOSING, 'وأتحمل كامل المسؤولية القانونية عن صحة ما ورد في هذا التصريح.', 'وقد حررت هذا التصريح لاستعماله فيما يسمح به القانون.'];
/** Ready-made declarations (what follows "أصرح بشرفي أنني:"). */
export const HONOR_LINES = [
  'لست موظفا في أي مؤسسة أو إدارة عمومية أو خاصة.',
  'لا أمارس أي نشاط مهني ولا أتقاضى أي أجر أو منحة.',
  'عاطل عن العمل وبدون أي دخل قار.',
  'لا أستفيد من منحة البطالة ولا من أي مساعدة اجتماعية أخرى.',
  'لم يسبق أن صدر في حقي أي حكم قضائي يتعارض مع الوظيفة المطلوبة.',
  'أتمتع بكامل حقوقي المدنية.',
  'أقيم بالعنوان المذكور في ملفي.',
  'جميع المعلومات والوثائق الواردة في ملفي صحيحة ومطابقة للأصل.',
  'لم أترشح لنفس المنصب في أي مؤسسة أخرى.',
  'لست متقاعدا ولا أتقاضى أي منحة تقاعد.',
  'لست متزوجا / لست متزوجة.',
  'غير مستفيد من سكن اجتماعي ولا من أي دعم عمومي للسكن.',
  'ضاعت مني الوثيقة المذكورة ولم أعثر عليها.',
];

const DOTS = '..............................';
const SHORT = '....................';
const NODATE = '..../../....';
const or = (v: string | undefined, d = DOTS) => v?.trim() || d;
/** Closing sentences and ready-made declarations in the language of the document. */
export const honorClosings = (l: 'ar' | 'fr' | 'en') => (l === 'ar' ? HONOR_CLOSINGS : HONOR_CLOSINGS_L[l]);
export const honorLines = (l: 'ar' | 'fr' | 'en') => (l === 'ar' ? HONOR_LINES : HONOR_LINES_L[l]);

/** What the declaration prints: its own field, else the written-request field, else the CV value when it is Arabic. */
export function honorValues(cv: CV) {
  const k = cv.honor, t = cv.talab, p = cv.personal, dl = docLang(k);
  const ar = (x: string | undefined) => (dl === 'ar' ? (x && isArabic(x) ? x : '') : x && !isArabic(x) ? x : '');
  return {
    ...k,
    name: k.name || t.name || ar(fullName(cv)),
    birthDate: k.birthDate || t.birthDate || p.birthDate || '',
    birthPlace: k.birthPlace || t.birthPlace || ar(p.birthPlace),
    city: k.city || t.city || ar(p.city),
    lang: dl,
    female: isFemale(cv, k.gender, t.gender),
  } as unknown as Record<string, string> & { female: boolean };
}

export const honorBorderOn = (cv: CV) => cv.honor.border !== '0';
export const honorHeaderOn = (cv: CV) => cv.honor.header !== '0';
const clamp = (n: number, min: number, max: number, def: number) => (Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : def);
export const HONOR_DEFAULTS = { size: 21, line: 2, margin: 25, dots: 1 };

/** `word`: no outer padding (the Word page margin plays that role). */
export function renderHonor(cv: CV, word = false): string {
  const v = honorValues(cv), k = cv.honor, f = v.female, dl = docLang(k), ltr = dl !== 'ar', H = ltr ? HONOR_WORDS[dl as 'fr' | 'en'] : undefined;
  const e = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  /** Wraps already-escaped HTML with the bold / underline / size chosen for that part. */
  const F = (key: string, html: string) => {
    const x = fmtOf(k, key, HONOR_FMT);
    let out = html;
    if (x.b) out = `<b>${out}</b>`;
    if (x.u) out = `<u>${out}</u>`;
    return x.size ? `<span style="font-size:${x.size}px">${out}</span>` : out;
  };
  const size = clamp(Number(k.size), 12, 30, HONOR_DEFAULTS.size), line = clamp(Number(k.line), 1.2, 3, HONOR_DEFAULTS.line);
  const margin = clamp(Number(k.margin), 8, 40, HONOR_DEFAULTS.margin), dots = Math.round(clamp(Number(k.dots), 1, 8, HONOR_DEFAULTS.dots));
  const stack = fontStack(k.font || 'times').replace(/"/g, "'");
  const framed = honorBorderOn(cv);
  const frame = 8.5; // mm between the paper edge and the frame, as in the model
  const date = (iso: string | undefined) => `<span dir="ltr">${e(or(fmtDate(iso, dl), NODATE))}</span>`;
  const px = (n: number) => `${Math.round(n * 10) / 10}px`;
  // Every spacing is inline so the Word export (which has no stylesheet) looks the same as the preview.
  const P = (style: string, html: string, align = '') => `<p ${align ? `align="${align}" ` : ''}style="margin:0;line-height:${line};${style}">${html}</p>`;

  const intro = H ? `${f ? H.mrs : H.mr}${dl === 'fr' ? ' :' : ''} ${F('name', `"&nbsp;${e(or(v.name))}&nbsp;"`)}, ${H.born(f)} ${dl === 'fr' ? 'le' : 'on'} ${F('birthDate', date(v.birthDate))} ${H.place} ${F('birthPlace', e(or(v.birthPlace, SHORT)))}, `
    + `${H.holder(f)} ${dl === 'fr' ? 'de la carte d’identité nationale n°' : 'of national ID card no.'} ${F('idNo', `<span dir="ltr">${e(or(v.idNo, SHORT))}</span>`)} ${H.issued} ${F('idDate', date(k.idDate))} ${H.commune}${dl === 'fr' ? (/^[aeiouyhéèêâîô]/i.test(or(v.idPlace, SHORT)) ? ' d’' : ' de ') : ' '}${F('idPlace', e(or(v.idPlace, SHORT)))}.`
    : `${f ? 'السيدة' : 'السيد'}: ${F('name', `"&nbsp;${e(or(v.name))}&nbsp;"`)}، ${f ? 'المولودة' : 'المولود'} بتاريخ ${F('birthDate', date(v.birthDate))} ب${F('birthPlace', e(or(v.birthPlace, SHORT)))} `
    + `${f ? 'والحاملة' : 'والحامل'} لبطاقة التعريف رقم: ${F('idNo', `<span dir="ltr">${e(or(v.idNo, SHORT))}</span>`)} الصادرة يوم ${F('idDate', date(k.idDate))} عن بلدية ${F('idPlace', e(or(v.idPlace, SHORT)))}.`;

  const out: string[] = [];
  let ul: string[] = [];
  const closeList = () => { if (ul.length) { out.push(`<ul style="margin:0;padding-inline-start:${px(size * 2)};line-height:${line}">${ul.join('')}</ul>`); ul = []; } };
  const text = (v.body ?? '').split('\n').filter(x => x.trim());
  for (const l of text) {
    const m = l.match(/^\s*[-•]\s+(.*)$/);
    if (m) ul.push(`<li>${F('body', e(m[1]))}</li>`);
    else { closeList(); out.push(P('', F('body', e(l)), 'justify')); }
  }
  closeList();
  // Nothing typed: dotted lines to write by hand (a border, so they always span the full width).
  if (!out.length) for (let n = 0; n < dots; n++) out.push(`<p style="margin:0;line-height:${line};border-bottom:2px dotted #000;height:${px(size * line)}">&nbsp;</p>`);

  const parts = [
    honorHeaderOn(cv) ? P(`font-size:${px(size * 1.125)};margin-bottom:${px(cv.honor.hgap === '0' ? size * 1.6 : size * Math.max(1.6, line))}`, F('state', H ? e(H.state) : 'الجمهورية الجزائرية الديمقراطية الشعبية'), headerAlign(cv.honor)) + Array.from({ length: headerLines(cv.honor) }, () => P('', '&nbsp;')).join('') : '',
    P(`font-size:${px(size * 1.75)};margin-bottom:${px(size * 1.2)}`, F('title', H ? e(H.title) : 'تصريح شرفي'), 'center'),
    P('', F('lead', H ? e(genderText(H.lead, f, dl)) : `أنا ${f ? 'الممضية' : 'الممضي'} أسفله:`), ltr ? 'left' : 'right'),
    P('', F('intro', intro), 'justify'),
    P(`margin-top:${px(size * 0.8)}`, F('decl', H ? e(H.decl) : 'أصرّح بشرفي وتحت مسؤوليتي الكاملة أنني:'), 'center'),
    out.join(''),
    P(`margin-top:${px(size * 0.8)}`, F('closing', e(v.closing?.trim() || honorClosings(dl)[0])), 'center'),
    P(`margin-top:${px(size * 1.2)};margin-bottom:${px(size * 3)}`, H ? H.at(F('city', e(or(v.city, SHORT))), F('date', date(v.date))) : `حرر ب${F('city', e(or(v.city, SHORT)))} يوم ${F('date', date(v.date))}`, ltr ? 'right' : 'left'),
    P('', F('sign', H ? e(H.sign) : 'الإمــضــــــــــاء:'), 'center'),
  ].filter(Boolean).join('');

  // One-cell table for the frame: it prints, flows over pages and survives the Word export.
  const inner = Math.max(0, margin - frame);
  const box = `<table width="100%" cellpadding="0" cellspacing="0" dir="${ltr ? 'ltr' : 'rtl'}" style="border-collapse:collapse;${framed ? `border:1px solid #000;height:279mm` : ''}"><tr><td valign="top" style="padding:${inner}mm;${framed ? 'border:1px solid #000' : ''}">${parts}</td></tr></table>`;
  return `<div class="cvpage honor" dir="${ltr ? 'ltr' : 'rtl'}" lang="${dl}" style="--mg:${margin}mm;--fs:${size}px;--lh:${line};--ff:${stack};color:#000;font-family:${stack};font-size:${size}px;padding:${word ? '0' : `${frame}mm ${frame}mm 0`}">${box}</div>`;
}
