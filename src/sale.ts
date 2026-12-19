// "تصريح بالبيع" (sale declaration): Arabic (default), French or English, chosen per document (sale.lang).
// Layout follows the attached Word model: official header and administrative block, framed title, seller, framed
// declaration, characteristics, buyer, certification, two signature boxes, place and date, municipal legalisation.
import { isFemale } from './gender';
import { CV, fontStack, fullName } from './model';
import { DLang, docLang, fmtDate } from './doclang';
import { FmtDef, fmtOf, headerAlign, headerLines, isArabic } from './talab';

export const SALE_FMT: FmtDef = { b: ['state', 'admin', 'title', 'lead', 'decl', 'certify', 'sign', 'legal'], u: ['state', 'legal'] };
export const SALE_PARTS = ['state', 'admin', 'title', 'lead', 'intro', 'decl', 'specs', 'certify', 'sign', 'date', 'legal'] as const;
export const SALE_DEFAULTS = { size: 18, line: 1.6, margin: 22 };

/** The part of the page a field belongs to; a field starts with that part's bold / underline until it is changed. */
const partOf = (key: string) => (['wilaya', 'daira', 'commune', 'number'].includes(key) ? 'admin' : /^[ab][A-Z]/.test(key) ? 'intro'
  : ['make', 'category', 'chassis', 'engine', 'power', 'extra'].includes(key) ? 'specs' : key === 'cityF' || key === 'dateF' ? 'date' : '');
export function saleDef(k: Record<string, string>, key: string): FmtDef {
  const part = partOf(key);
  if (!part) return SALE_FMT;
  const p = fmtOf(k, part, SALE_FMT);
  return { b: p.b ? [key] : [], u: p.u ? [key] : [] };
}

type Words = {
  state: string; wilaya: string; daira: string; commune: string; number: string; title: string; seller: (f: boolean) => string; buyer: (f: boolean) => string;
  declare: string; certify: string; specs: [string, string, string, string, string, string]; docType: string; area: [string, string, string];
  sellerSign: (f: boolean) => string; buyerSign: (f: boolean) => string; mark: string; at: (city: string, date: string) => string; legal: string;
};
export const SALE_WORDS: Record<DLang, Words> = {
  ar: {
    state: 'الجمهورية الجزائرية الديمقراطية الشعبية', wilaya: 'ولاية', daira: 'دائرة', commune: 'بلدية', number: 'الرقم:', title: 'تـصـريـــح بالـبـيــــع',
    seller: f => (f ? 'أنا الممضية أسفله السيدة:' : 'أنا الممضي أسفله السيد:'), buyer: f => (f ? 'إلى السيدة:' : 'إلى السيد:'),
    declare: 'أصرح ببيع دراجتي النارية ذات المواصفات التالية:', certify: 'كما أشهد أن هذه الدراجة مطابقة للمواصفات المذكورة أعلاه.',
    specs: ['النوع', 'الصنف', 'الهيكل', 'المحرك', 'الطاقة', 'مواصفات أخرى'], docType: 'بطاقة التعريف الوطنية', area: ['تلمسان', 'الغزوات', 'الغزوات'],
    sellerSign: f => (f ? 'البائعة:' : 'البـائـع:'), buyerSign: f => (f ? 'الشارية:' : 'الشاري:'), mark: '( التوقيع + البصمة )',
    at: (c, d) => `حرر بـ${c} يوم ${d}`, legal: 'مصادقة الـبـلديــة على الإمضاء',
  },
  fr: {
    state: 'République Algérienne Démocratique et Populaire', wilaya: 'Wilaya de', daira: 'Daïra de', commune: 'Commune de', number: 'N° :', title: 'DÉCLARATION DE VENTE',
    seller: f => (f ? 'Je soussignée, Madame :' : 'Je soussigné, Monsieur :'), buyer: f => (f ? 'À Madame :' : 'À Monsieur :'),
    declare: 'Déclare vendre ma motocyclette ayant les caractéristiques suivantes :', certify: 'J’atteste que ce véhicule est conforme aux caractéristiques mentionnées ci-dessus.',
    specs: ['Marque', 'Type', 'N° de châssis', 'N° du moteur', 'Puissance', 'Autres caractéristiques'], docType: 'Carte nationale d’identité', area: ['Tlemcen', 'Ghazaouet', 'Ghazaouet'],
    sellerSign: f => (f ? 'La venderesse :' : 'Le vendeur :'), buyerSign: f => (f ? 'L’acheteuse :' : 'L’acheteur :'), mark: '(signature + empreinte)',
    at: (c, d) => `Fait à ${c}, le ${d}`, legal: 'Légalisation de la signature par la commune',
  },
  en: {
    state: 'People’s Democratic Republic of Algeria', wilaya: 'Province of', daira: 'District of', commune: 'Municipality of', number: 'No.:', title: 'DECLARATION OF SALE',
    seller: f => (f ? 'I, the undersigned, Mrs:' : 'I, the undersigned, Mr:'), buyer: f => (f ? 'To Mrs:' : 'To Mr:'),
    declare: 'Declare that I am selling my motorcycle with the following characteristics:', certify: 'I also certify that this vehicle matches the characteristics stated above.',
    specs: ['Make', 'Type', 'Chassis no.', 'Engine no.', 'Power', 'Other characteristics'], docType: 'National identity card', area: ['Tlemcen', 'Ghazaouet', 'Ghazaouet'],
    sellerSign: () => 'Seller:', buyerSign: () => 'Buyer:', mark: '(signature + fingerprint)',
    at: (c, d) => `Done at ${c}, on ${d}`, legal: 'Municipal legalisation of signature',
  },
};

/** Ready-made sentences for other goods; the first of each list is the model's motorcycle. */
export const SALE_GOODS: Record<DLang, { declare: string[]; certify: string[]; docType: string[]; make: string[]; category: string[] }> = {
  ar: {
    declare: [SALE_WORDS.ar.declare, 'أصرح ببيع سيارتي ذات المواصفات التالية:', 'أصرح ببيع شاحنتي ذات المواصفات التالية:', 'أصرح ببيع جراري الفلاحي ذي المواصفات التالية:', 'أصرح ببيع العتاد ذي المواصفات التالية:'],
    certify: [SALE_WORDS.ar.certify, 'كما أشهد أن هذه السيارة مطابقة للمواصفات المذكورة أعلاه.', 'كما أشهد أن هذه الشاحنة مطابقة للمواصفات المذكورة أعلاه.', 'كما أشهد أن هذا الجرار مطابق للمواصفات المذكورة أعلاه.', 'كما أشهد أن هذا العتاد مطابق للمواصفات المذكورة أعلاه.'],
    docType: ['بطاقة التعريف الوطنية', 'رخصة السياقة', 'جواز السفر'], make: ['VMS', 'SYM', 'Yamaha', 'Honda', 'Peugeot', 'Cuxi', 'Vespa'], category: ['دراجة نارية', 'دراجة نارية صغيرة', 'دراجة ثلاثية العجلات'],
  },
  fr: {
    declare: [SALE_WORDS.fr.declare, 'Déclare vendre ma voiture ayant les caractéristiques suivantes :', 'Déclare vendre le matériel ayant les caractéristiques suivantes :'],
    certify: [SALE_WORDS.fr.certify, 'J’atteste que ce matériel est conforme aux caractéristiques mentionnées ci-dessus.'],
    docType: ['Carte nationale d’identité', 'Permis de conduire', 'Passeport'], make: ['VMS', 'SYM', 'Yamaha', 'Honda', 'Peugeot', 'Vespa'], category: ['Motocyclette', 'Cyclomoteur', 'Tricycle'],
  },
  en: {
    declare: [SALE_WORDS.en.declare, 'Declare that I am selling my car with the following characteristics:', 'Declare that I am selling the equipment with the following characteristics:'],
    certify: [SALE_WORDS.en.certify, 'I also certify that this equipment matches the characteristics stated above.'],
    docType: ['National identity card', 'Driving licence', 'Passport'], make: ['VMS', 'SYM', 'Yamaha', 'Honda', 'Peugeot', 'Vespa'], category: ['Motorcycle', 'Moped', 'Tricycle'],
  },
};

const DOTS = '....................';
const NODATE = '..../../....';
const or = (v: string | undefined, d = DOTS) => v?.trim() || d;

/** Seller fields fall back to the same document's declaration / request / CV when written in the right script. */
export function saleValues(cv: CV) {
  const k = cv.sale, p = cv.personal, h = cv.honor, t = cv.talab, dl = docLang(k), W = SALE_WORDS[dl];
  const fits = (x: string | undefined) => (x && (dl === 'ar') === isArabic(x) ? x : '');
  const female = isFemale(cv, h.gender, t.gender);
  return {
    ...k,
    // An untouched field shows the model's area; once edited (even emptied) the user's text wins.
    wilaya: k.wilaya ?? W.area[0], daira: k.daira ?? W.area[1], commune: k.commune ?? W.area[2],
    number: k.number ?? `....../${new Date().getFullYear()}`,
    aName: k.aName || fits(h.name) || fits(t.name) || fits(fullName(cv)),
    aBirthDate: k.aBirthDate || h.birthDate || t.birthDate || p.birthDate || '',
    aBirthPlace: k.aBirthPlace || fits(h.birthPlace) || fits(t.birthPlace) || fits(p.birthPlace),
    aAddress: k.aAddress || fits(t.address) || fits(p.address),
    aFemale: k.aGender ? k.aGender === 'f' : female,
    bFemale: k.bGender === 'f',
  } as unknown as Record<string, string> & { aFemale: boolean; bFemale: boolean };
}

const clamp = (n: number, min: number, max: number, def: number) => (Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : def);

export function renderSale(cv: CV, word = false): string {
  const v = saleValues(cv), k = cv.sale, dl = docLang(k), W = SALE_WORDS[dl], ltr = dl !== 'ar';
  const dir = ltr ? 'ltr' : 'rtl', start = ltr ? 'left' : 'right', end = ltr ? 'right' : 'left';
  const e = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const size = clamp(Number(k.size), 12, 24, SALE_DEFAULTS.size), line = clamp(Number(k.line), 1.2, 2.4, SALE_DEFAULTS.line) * (word ? 0.7 : 1), margin = clamp(Number(k.margin), 8, 30, SALE_DEFAULTS.margin);
  const stack = fontStack(k.font || (ltr ? 'times' : 'arial')).replace(/"/g, "'");
  const px = (n: number) => `${Math.round(n * size * 10) / 10}px`;
  /** One field's own formatting, applied to its value inside the part it belongs to. */
  const V = (key: string, html: string) => {
    const x = fmtOf(k, key, saleDef(k, key)), part = fmtOf(k, partOf(key), SALE_FMT);
    let out = html;
    if (x.b && !part.b) out = `<b>${out}</b>`;
    if (!x.b && part.b) out = `<span style="font-weight:normal">${out}</span>`;
    if (x.u && !part.u) out = `<u>${out}</u>`;
    // A child cannot cancel an inherited underline unless it is a box of its own.
    if (!x.u && part.u) out = `<span style="display:inline-block;text-decoration:none">${out}</span>`;
    return x.size ? `<span style="font-size:${x.size}px">${out}</span>` : out;
  };
  const F = (key: string, html: string) => {
    const x = fmtOf(k, key, SALE_FMT);
    let out = html;
    if (x.b) out = `<b>${out}</b>`;
    if (x.u) out = `<u>${out}</u>`;
    return x.size ? `<span style="font-size:${x.size}px">${out}</span>` : out;
  };
  // Inline spacing so the Word export (no stylesheet) matches the preview.
  const P = (style: string, html: string, align = start) => `<p align="${align}" style="margin:0;line-height:${line};${style}">${html}</p>`;
  const date = (iso: string | undefined) => `<span dir="ltr">${e(or(fmtDate(iso, dl), NODATE))}</span>`;
  const num = (x: string | undefined) => `<span dir="ltr">${e(or(x))}</span>`;
  const val = (x: string | undefined) => e(or(x));

  const person = (s: 'a' | 'b') => {
    const f = s === 'a' ? v.aFemale : v.bFemale, g = (key: string) => v[s + key];
    const docType = or(g('DocType') ?? W.docType);
    const t = (key: string) => V(s + key, val(g(key))), n = (key: string) => V(s + key, num(g(key))), d = (key: string) => V(s + key, date(g(key)));
    const kind = V(s + 'DocType', e(docType));
    if (dl === 'fr') return `${t('Name')}, ${f ? 'fille' : 'fils'} de ${t('Father')} et de ${t('Mother')}, ${f ? 'née' : 'né'} le ${d('BirthDate')} à ${t('BirthPlace')}, titulaire de la pièce d’identité : ${kind} n° ${n('DocNo')}, délivrée le ${d('DocDate')} à ${t('DocPlace')}, demeurant à ${t('Address')}.`;
    if (dl === 'en') return `${t('Name')}, ${f ? 'daughter' : 'son'} of ${t('Father')} and ${t('Mother')}, born on ${d('BirthDate')} in ${t('BirthPlace')}, holder of ${kind} no. ${n('DocNo')}, issued on ${d('DocDate')} in ${t('DocPlace')}, residing at ${t('Address')}.`;
    const issued = docType.startsWith('جواز') ? 'الصادر' : 'الصادرة';
    return `${t('Name')} ${f ? 'ابنة' : 'ابن'} ${t('Father')} و ${t('Mother')}، ${f ? 'المولودة' : 'المولود'} بتاريخ ${d('BirthDate')} بـ${t('BirthPlace')}، ${f ? 'الحاملة' : 'الحامل'} لـ${kind} رقم ${n('DocNo')} ${issued} بتاريخ ${d('DocDate')} عن ${t('DocPlace')}، ${f ? 'الساكنة' : 'الساكن'} بـ${t('Address')}.`;
  };
  /** "أنا الممضي أسفله السيد:" followed by the rule of the model. */
  const lead = (text: string) => `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;margin-top:${px(.5)}"><tr><td width="${word ? '36%' : '1%'}" style="white-space:nowrap;padding:0;padding-inline-end:8px;line-height:${line}">${F('lead', e(text))}</td><td style="padding:0;vertical-align:middle"><div style="border-top:1px solid #000;height:0;font-size:1px">&nbsp;</div></td></tr></table>`;
  const framed = (style: string, html: string) => `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;margin:${px(.6)} 0"><tr><td align="center" style="border:1px solid #000;padding:2px 6px;text-align:center;line-height:1.35;${style}">${html}</td></tr></table>`;
  const [make, category, chassis, engine, power, other] = W.specs;
  const spec = (label: string, key: string) => `${label}${dl === 'fr' ? ' ' : ''}: ${V(key, val(v[key]))}`;
  const specs = [
    `${spec(make, 'make')} &nbsp;&nbsp;&nbsp; ${spec(category, 'category')}`,
    spec(chassis, 'chassis'),
    `${spec(engine, 'engine')} &nbsp;&nbsp;&nbsp; ${spec(power, 'power')}`,
    spec(other, 'extra'),
  ].map(x => P('', F('specs', x))).join('');
  const box = `<table width="150" cellpadding="0" cellspacing="0" align="center" style="border-collapse:collapse;margin:4px auto 0"><tr><td height="${word ? 60 : 85}" style="border:1px dotted #000;width:150px;height:${word ? 60 : 85}px">&nbsp;</td></tr></table>`;
  const signer = (text: string) => `<td width="40%" valign="top" align="center" style="text-align:center;padding:0;line-height:1.4">${F('sign', `${e(text)}<br>${e(W.mark)}`)}${box}</td>`;
  // Each line can be hidden, and its fixed word alone can be hidden (the value then stands by itself).
  const admin = ([['wilaya', W.wilaya, val(v.wilaya)], ['daira', W.daira, val(v.daira)], ['commune', W.commune, val(v.commune)], ['number', W.number, e(v.number)]] as const)
    .filter(([key]) => k['hide_' + key] !== '1')
    .map(([key, word, value]) => P('line-height:1.35', F('admin', `${k['nolabel_' + key] === '1' ? '' : `${word} `}${V(key, value)}`))).join('');

  const parts = [
    k.header === '0' ? '' : P(`font-size:${px(1.13)};margin-bottom:${px(k.hgap === '0' ? .4 : line)}`, F('state', e(W.state)), headerAlign(k)) + Array.from({ length: headerLines(k) }, () => P('', '&nbsp;')).join(''),
    k.admin === '0' ? '' : admin,
    framed(`font-size:${px(1.8)}`, F('title', e(W.title))),
    lead(W.seller(v.aFemale)),
    P('', F('intro', person('a')), 'justify'),
    framed(`font-size:${px(1.18)}`, F('decl', e(v.declare?.trim() || W.declare))),
    specs,
    lead(W.buyer(v.bFemale)),
    P('', F('intro', person('b')), 'justify'),
    P(`margin-top:${px(.9)};border-bottom:1px solid #000`, F('certify', e(v.certify?.trim() || W.certify)), 'center'),
    `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;margin-top:${px(.5)}"><tr>${signer(W.sellerSign(v.aFemale))}<td width="20%">&nbsp;</td>${signer(W.buyerSign(v.bFemale))}</tr></table>`,
    P(`margin-top:${px(.7)}`, F('date', W.at(V('cityF', val(v.city)), V('dateF', date(v.date)))), end),
    k.legal === '0' ? '' : P(`margin-top:${px(.6)}`, F('legal', e(W.legal)), 'center'),
  ].join('');
  return `<div class="cvpage sale" dir="${dir}" lang="${dl}" style="--mg:${margin}mm;--fs:${size}px;--lh:${line};--ff:${stack};color:#000;font-family:${stack};font-size:${size}px;padding:${word ? '0' : `12mm ${margin}mm 0`}">${parts}</div>`;
}
