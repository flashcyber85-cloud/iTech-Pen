export type Lang = 'en' | 'fr' | 'ar';
export type Resume = { id: string; name: string; role: string; updated: string; language: Lang; content: Record<string, unknown> };
export type Item = { title: string; org: string; city: string; fm: string; fy: string; tm: string; ty: string; current: boolean; desc: string; level: number };
export type Kind = 'text' | 'entries' | 'levels' | 'tags';
export type Section = { id: string; type: string; title: string; text: string; items: Item[]; open: boolean };
export type Letter = { company: string; recipient: string; position: string; city: string; date: string; subject: string; body: string };
export type JobApp = { company: string; position: string; date: string; status: string; note: string };
export type Design = { template: number; color: string; font: string; size: number; spacing: number; line: number; margin: number; shape: string; dates: string; photoW: number; photoH: number; tone: number; color2: string };
/** Bold overrides: key -> forced on/off. Keys: l.<field> label, v.<field> value, h./t./o./d./x.<sectionId> heading/title/org/dates/text, c.title. */
export type CV = { v: 2; personal: Record<string, string>; titleFromJob: boolean; cvTitle: string; sections: Section[]; design: Design; letter: Letter; apps: JobApp[]; bold: Record<string, boolean>; talab: Record<string, string>; honor: Record<string, string>; sale: Record<string, string>; pay: Record<string, string>; admin: Record<string, string>; inv: Record<string, string>; /** paper size key (see PAPERS) */ paper: string; /** page numbers: '' = only when there are several pages, 'on', 'off' */ pagenum: string; /** vertical space (mm) at the top of later pages and the bottom of every page; '' = automatic */ pgpad?: string; pinned?: boolean; docTitle?: string; draft?: boolean; tags?: string[]; /** signature / stamp / outgoing number / attached client files of this document (see extras.ts) */ x?: Record<string, string> };

/** [id, label, CSS font stack, group]. Offline app: fonts come from the device, each stack ends with safe fallbacks. */
export const FONTS: [string, string, string, 'sans' | 'serif' | 'arabic' | 'other'][] = [
  ['sans', 'Segoe UI / Arial', '\"Segoe UI\",Arial,Tahoma,sans-serif', 'sans'],
  ['modern', 'Calibri', 'Calibri,Verdana,Tahoma,sans-serif', 'sans'],
  ['arial', 'Arial', 'Arial,Helvetica,Tahoma,sans-serif', 'sans'],
  ['tahoma', 'Tahoma', 'Tahoma,\"Segoe UI\",Arial,sans-serif', 'sans'],
  ['verdana', 'Verdana', 'Verdana,Tahoma,sans-serif', 'sans'],
  ['trebuchet', 'Trebuchet MS', '\"Trebuchet MS\",Tahoma,Arial,sans-serif', 'sans'],
  ['candara', 'Candara', 'Candara,Calibri,Tahoma,sans-serif', 'sans'],
  ['corbel', 'Corbel', 'Corbel,Calibri,Tahoma,sans-serif', 'sans'],
  ['century', 'Century Gothic', '\"Century Gothic\",Futura,\"Segoe UI\",Tahoma,sans-serif', 'sans'],
  ['roboto', 'Roboto', 'Roboto,\"Segoe UI\",Arial,Tahoma,sans-serif', 'sans'],
  ['narrow', 'Arial Narrow', '\"Arial Narrow\",\"Roboto Condensed\",Arial,Tahoma,sans-serif', 'sans'],
  ['serif', 'Georgia', 'Georgia,\"Times New Roman\",serif', 'serif'],
  ['times', 'Times New Roman', '\"Times New Roman\",Times,\"Traditional Arabic\",serif', 'serif'],
  ['cambria', 'Cambria', 'Cambria,Caladea,Georgia,\"Times New Roman\",serif', 'serif'],
  ['garamond', 'Garamond', 'Garamond,\"EB Garamond\",\"Times New Roman\",serif', 'serif'],
  ['palatino', 'Palatino', '\"Palatino Linotype\",Palatino,\"Book Antiqua\",Georgia,serif', 'serif'],
  ['constantia', 'Constantia', 'Constantia,Georgia,\"Times New Roman\",serif', 'serif'],
  ['naskh', 'Traditional Arabic / Naskh', '\"Traditional Arabic\",\"Simplified Arabic\",\"Noto Naskh Arabic\",Amiri,\"Times New Roman\",serif', 'arabic'],
  ['majalla', 'Sakkal Majalla', '\"Sakkal Majalla\",\"Segoe UI\",Tahoma,sans-serif', 'arabic'],
  ['notoar', 'Noto Sans Arabic', '\"Noto Sans Arabic\",\"Segoe UI\",Tahoma,Arial,sans-serif', 'arabic'],
  ['dubai', 'Dubai', 'Dubai,\"Segoe UI\",Tahoma,sans-serif', 'arabic'],
  ['kaalnaskh', 'KA Al-Naskh (النسخ)', '\"KA Al-Naskh\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['kaalnaskhpro', 'KA Al-Naskh Pro (النسخ برو)', '\"KA Al-Naskh Pro\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['kabooksnaskh', 'KA Books Naskh (نسخ الكتب)', '\"KA Books Naskh\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['kabookssimple', 'KA Books Simple Naskh (نسخ الكتب المبسّط)', '\"KA Books Simple Naskh\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['kaclassicnaskh', 'KA Classic Naskh (النسخ الكلاسيكي)', '\"KA Classic Naskh\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['katraditionalnaskh', 'KA Traditional Naskh (النسخ التقليدي)', '\"KA Traditional Naskh\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['katypicalnaskh', 'KA Typical Naskh v2.0 (النسخ المعتاد)', '\"KA Typical Naskh v2.0\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['ahmed', 'Ahmed (أحمد)', '\"Ahmed\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['alqalam', 'Al Qalam Quran Majeed Web (القلم - مصحف)', '\"Al Qalam Quran Majeed Web\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['amoshref', 'AMoshref-NaskhV2 (مشرف نسخ)', '\"AMoshref-NaskhV2\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['decotypenaskh', 'DecoType Naskh Extensions (ديكوتايب نسخ)', '\"DecoType Naskh Extensions\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['decotypenaskhpro', 'DeCoTyPe NaSKh PRO', '\"DeCoTyPe NaSKh PRO\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['kafnabi', 'KAF NABI (نبي)', '\"KAF NABI\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['panoramalong', 'PanoramaNaskh (بانوراما نسخ طويل)', '\"PanoramaNaskh\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['panorama', 'NT Panorama Naskh (بانوراما نسخ)', '\"NT Panorama Naskh\",\"Traditional Arabic\",\"Times New Roman\",serif', 'arabic'],
  ['mono', 'Consolas / Courier New', 'Consolas,\"Courier New\",monospace', 'other'],
];
export const fontStack = (id: string) => (FONTS.find(f => f[0] === id) ?? FONTS[0])[2];

/** Paper sizes in mm [width, height]. The whole app (preview, print, Word) follows the one chosen for the document. */
export const PAPERS: Record<string, { name: string; w: number; h: number }> = {
  a3: { name: 'A3', w: 297, h: 420 }, a4: { name: 'A4', w: 210, h: 297 }, a5: { name: 'A5', w: 148, h: 210 }, a6: { name: 'A6', w: 105, h: 148 },
  b5: { name: 'B5', w: 176, h: 250 }, letter: { name: 'Letter', w: 215.9, h: 279.4 }, legal: { name: 'Legal', w: 215.9, h: 355.6 },
};
export const paperOf = (cv: { paper?: string }) => PAPERS[cv.paper ?? ''] ?? PAPERS.a4;

export const KINDS: Record<string, Kind> = {
  profile: 'text', education: 'entries', experience: 'entries', skills: 'levels', languages: 'levels', interests: 'tags', qualities: 'tags',
  courses: 'entries', internships: 'entries', volunteering: 'entries', certificates: 'entries', achievements: 'tags', references: 'entries', custom: 'entries',
};
export const DEFAULT_SECTIONS = ['profile', 'education', 'experience', 'skills', 'languages', 'interests', 'qualities'];
export const PERSONAL_MAIN = ['first', 'last', 'job', 'email', 'phone', 'address', 'postal', 'city'];
export const PERSONAL_EXTRA = ['birthDate', 'birthPlace', 'license', 'sex', 'nationality', 'marital', 'military', 'website', 'linkedin'];

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
export const newItem = (p: Partial<Item> = {}): Item => ({ title: '', org: '', city: '', fm: '', fy: '', tm: '', ty: '', current: false, desc: '', level: 0, ...p });
export const newSection = (type: string): Section => ({ id: uid(), type, title: '', text: '', items: [], open: false });

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const num = (v: unknown, min: number, max: number, def: number) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const obj = (v: unknown): Record<string, any> => (v && typeof v === 'object' ? (v as Record<string, any>) : {});
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const pick = <K extends string>(v: unknown, keys: K[]) => Object.fromEntries(keys.map(k => [k, str(obj(v)[k])])) as Record<K, string>;

/** Accepts anything stored on disk (including 0.2.0 flat text content) and returns a safe CV. */
export function normalize(raw: unknown): CV {
  const c = obj(raw);
  const old = c.v !== 2;
  const personal: Record<string, string> = pick(old ? {} : c.personal, [...PERSONAL_MAIN, ...PERSONAL_EXTRA, 'photo', 'photoOrig']);
  if (!personal.photo.startsWith('data:image/')) personal.photo = '';
  if (!personal.photoOrig.startsWith('data:image/')) personal.photoOrig = '';
  const d = obj(c.design);
  const design: Design = {
    template: Math.round(num(old ? c.template : d.template, 0, 22, 1)),
    color: /^#[0-9a-f]{6}$/i.test(str(d.color)) ? d.color : '',
    // Second colour (the gold of the navy template); '' = the template's own.
    color2: /^#[0-9a-f]{6}$/i.test(str(d.color2)) ? d.color2 : '',
    font: FONTS.some(f => f[0] === d.font) ? d.font : 'sans',
    size: num(d.size, 8, 16, 10),
    spacing: num(d.spacing, 0.3, 2.5, 1),
    line: num(d.line, 1.1, 2.2, 1.55),
    margin: num(d.margin, 4, 28, 15),
    shape: ['round', 'square', 'soft'].includes(d.shape) ? d.shape : 'round',
    dates: ['my', 'num', 'y'].includes(d.dates) ? d.dates : 'my',
    // How strongly the chosen colour fills backgrounds and rules (0 = the pale default tints, 1 = the colour itself).
    tone: num(d.tone, 0, 1, 0),
    // Photo size in mm; 0 = the layout's default size.
    photoW: num(d.photoW, 0, 70, 0) >= 10 ? num(d.photoW, 10, 70, 0) : 0,
    photoH: num(d.photoH, 0, 90, 0) >= 10 ? num(d.photoH, 10, 90, 0) : 0,
  };
  if (!design.photoW || !design.photoH) design.photoW = design.photoH = 0;
  const bold: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(obj(c.bold))) if (/^[a-zA-Z]+\.[\w-]+$/.test(k) && typeof v === 'boolean') bold[k] = v;
  let sections: Section[];
  if (old) {
    const [first = '', ...rest] = str(c.name).trim().split(/\s+/);
    Object.assign(personal, { first, last: rest.join(' '), job: str(c.role), email: str(c.email), phone: str(c.phone), address: str(c.address) });
    sections = DEFAULT_SECTIONS.map(newSection);
    for (const s of sections) {
      const text = str(c[s.type === 'profile' ? 'summary' : s.type]).trim();
      if (!text) continue;
      if (s.type === 'profile') s.text = text;
      else if (KINDS[s.type] === 'entries') s.items = text.split(/\n\s*\n/).map(block => {
        const [head, ...body] = block.split('\n');
        const [title = '', org = '', dates = ''] = head.split('|').map(x => x.trim());
        return newItem({ title, org, desc: [dates, ...body].filter(Boolean).join('\n') });
      });
      else s.items = text.split(/[,;،؛\n]+/).map(x => x.trim()).filter(Boolean).map(title => newItem({ title }));
    }
  } else {
    sections = arr(c.sections).filter(s => Object.prototype.hasOwnProperty.call(KINDS, obj(s).type)).map(s => ({
      id: /^[\w-]+$/.test(str(s.id)) ? s.id : uid(), type: s.type, title: str(s.title), text: str(s.text), open: false,
      items: arr(s.items).map(i => newItem({ ...pick(i, ['title', 'org', 'city', 'fm', 'fy', 'tm', 'ty', 'desc']), current: !!obj(i).current, level: Math.round(num(obj(i).level, 0, 5, 0)) })),
    }));
  }
  // Keys: plain names plus fb_/fu_/fs_ formatting keys. The single diploma of older versions becomes the first certificate.
  const talab = Object.fromEntries(Object.entries(obj(c.talab)).filter(([k, v]) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) && typeof v === 'string')) as Record<string, string>;
  const legacy = ['diploma', 'specialty', 'issuer', 'year'];
  if (talab.certs === undefined && legacy.some(x => talab[x])) talab.certs = JSON.stringify([{ d: talab.diploma ?? '', s: talab.specialty ?? '', i: talab.issuer ?? '', y: talab.year ?? '', on: true }]);
  for (const x of legacy) delete talab[x];
  // Honour declaration (تصريح شرفي): plain string fields plus fb_/fu_/fs_ formatting keys.
  const honor = Object.fromEntries(Object.entries(obj(c.honor)).filter(([k, v]) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) && typeof v === 'string')) as Record<string, string>;
  const sale = Object.fromEntries(Object.entries(obj(c.sale)).filter(([k, v]) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) && typeof v === 'string')) as Record<string, string>;
  const admin = Object.fromEntries(Object.entries(obj(c.admin)).filter(([k, v]) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) && typeof v === 'string')) as Record<string, string>;
  // Invoice / proforma / quote (فاتورة): plain string fields; the lines and client extras are JSON strings; logo and seal are image data URLs.
  const inv = Object.fromEntries(Object.entries(obj(c.inv)).filter(([k, v]) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) && typeof v === 'string')) as Record<string, string>;
  for (const x of ['logo', 'seal']) if (inv[x] && !inv[x].startsWith('data:image/')) delete inv[x];
  const pay = Object.fromEntries(Object.entries(obj(c.pay)).filter(([k, v]) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) && typeof v === 'string')) as Record<string, string>;
  return {
    v: 2, pay, inv, paper: PAPERS[str(c.paper)] ? str(c.paper) : 'a4', pagenum: c.pagenum === 'on' || c.pagenum === 'off' ? c.pagenum : '', pgpad: (typeof c.pgpad === 'string' || typeof c.pgpad === 'number') && String(c.pgpad).trim() !== '' && Number.isFinite(Number(c.pgpad)) ? String(Math.min(30, Math.max(0, Number(c.pgpad)))) : '', pinned: c.pinned === true, docTitle: typeof c.docTitle === 'string' ? c.docTitle.trim().slice(0, 160) : '', draft: c.draft === true, x: Object.fromEntries(Object.entries(obj(c.x)).filter(([k, v]) => /^[a-zA-Z][a-zA-Z0-9]*$/.test(k) && typeof v === 'string' && v.length <= 4000)) as Record<string, string>, tags: Array.isArray(c.tags) ? [...new Set((c.tags as unknown[]).filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim()))].slice(0, 8) : [], sale, admin, talab, honor, personal, titleFromJob: !!c.titleFromJob, cvTitle: str(c.cvTitle), sections, design,
    letter: pick(c.letter, ['company', 'recipient', 'position', 'city', 'date', 'subject', 'body']),
    apps: arr(c.apps).map(a => pick(a, ['company', 'position', 'date', 'status', 'note'])), bold,
  };
}
export const fullName = (cv: CV) => [cv.personal.first, cv.personal.last].filter(Boolean).join(' ');
