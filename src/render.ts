import { CV, Item, KINDS, Lang, Section, fontStack, fullName } from './model';
import { t } from './i18n';

export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
// [name ar, fr, en, layout, colour]
export const TEMPLATES: [string, string, string, string, string][] = [
  ['كلاسيكي', 'Classique', 'Classic', 'plain', '#243a59'], ['عصري', 'Moderne', 'Modern', 'side', '#3457d5'], ['احترافي', 'Professionnel', 'Professional', 'banner', '#1f7a68'],
  ['بسيط', 'Minimaliste', 'Minimal', 'minimal', '#222831'], ['أوروبي', 'Européen', 'European', 'columns', '#1d5c99'], ['إداري', 'Administratif', 'Administrative', 'boxed', '#4d5a6b'],
  ['تقني', 'Informatique', 'IT', 'side', '#27303f'], ['هندسي', 'Ingénierie', 'Engineering', 'columns', '#1c6f7e'], ['طالب', 'Étudiant', 'Student', 'timeline', '#a8741f'],
  ['تنفيذي', 'Direction', 'Executive', 'banner', '#1b1b1f'], ['إبداعي', 'Créatif', 'Creative', 'side', '#8a3fa8'], ['سهل', 'Simple', 'Simple', 'plain', '#666b73'],
  ['أكاديمي', 'Académique', 'Academic', 'minimal', '#3f6b50'], ['أنيق', 'Élégant', 'Elegant', 'timeline', '#96604a'], ['ملائم ATS', 'ATS', 'ATS', 'ats', '#111111'],
  ['جدولي', 'Tableau', 'Table', 'official', '#16181d'], ['جدولي بخطوط', 'Tableau ligné', 'Ruled table', 'official ruled', '#1f4e8c'],
  ['شريط جانبي معاكس', 'Colonne inversée', 'Reverse sidebar', 'side rev', '#0f766e'], ['شريط داكن', 'Colonne foncée', 'Dark sidebar', 'side dark', '#1e293b'],
  ['متمركز', 'Centré', 'Centred', 'centered', '#7a2e3a'], ['مكثف', 'Compact', 'Compact', 'compact', '#334155'], ['بطاقات', 'Cartes', 'Cards', 'cards', '#4f46e5'],
];
const MONTHS: Record<Lang, string[]> = {
  fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  ar: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
export const monthName = (i: number, l: Lang) => MONTHS[l][i];
export function range(i: Item, cv: CV, l: Lang): string {
  const one = (m: string, y: string) => !y ? '' : cv.design.dates === 'y' || !+m ? y : cv.design.dates === 'num' ? `${m.padStart(2, '0')}/${y}` : `${MONTHS[l][+m - 1]} ${y}`;
  const a = one(i.fm, i.fy), b = i.current ? t('current', l) : one(i.tm, i.ty);
  return a && b && a !== b ? `${a} – ${b}` : a || b;
}
const date = (iso: string) => iso.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3/$2/$1');
export const heading = (s: Section, l: Lang) => s.title || t(s.type, l);
/** Default weight of a bold key for the current layout; an override in cv.bold wins. */
export function boldDef(cv: CV, key: string): boolean {
  const official = TEMPLATES[cv.design.template][3].startsWith('official');
  const [kind, id = ''] = [key.slice(0, key.indexOf('.')), key.slice(key.indexOf('.') + 1)];
  if (kind === 'l') return official;
  if (kind === 'v') return !official && (id === 'name' || id === 'job');
  if (kind === 'd') return official;
  if (kind === 't') return KINDS[cv.sections.find(s => s.id === id)?.type ?? ''] === 'entries';
  if (kind === 'h' || kind === 'c') return true;
  return false;
}
export const isBold = (cv: CV, key: string) => cv.bold[key] ?? boldDef(cv, key);
/** Inline style only when the user overrode the default, so untouched CVs render exactly as before. */
const fw = (cv: CV, key: string) => (key in cv.bold ? ` style="font-weight:${cv.bold[key] ? 700 : 400}"` : '');
const filled = (s: Section) => (KINDS[s.type] === 'text' ? !!s.text.trim() : s.items.some(i => i.title || i.org || i.desc));
/** Display order in the picker: the table layouts come first. Stored indexes never change. */
export const ORDER = [15, 16, ...Array.from({ length: 15 }, (_, i) => i), 17, 18, 19, 20, 21];
const LEVELS: Record<Lang, string[]> = { ar: ['مبتدئ', 'مقبول', 'جيد', 'جيد جدا', 'بطلاقة'], fr: ['Notions', 'Moyen', 'Bien', 'Très bien', 'Courant'], en: ['Basic', 'Fair', 'Good', 'Very good', 'Fluent'] };
export const levelName = (n: number, l: Lang) => LEVELS[l][n - 1] ?? '';
const longDate = (iso: string, l: Lang) => { const m = iso.match(/^(\d{4})-(\d\d)-(\d\d)$/); const full: Record<Lang, string[]> = { fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], ar: MONTHS.ar, en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] }; return m ? `${+m[3]} ${full[l][+m[2] - 1]} ${m[1]}` : iso; };
/** Label/value rows of the table layouts. */
export function officialRows(cv: CV, l: Lang): [string, string, string][] {
  const p = cv.personal;
  const address = [p.address, [p.postal, p.city].filter(Boolean).join(' ')].filter(Boolean).join(l === 'ar' ? '، ' : ', ');
  const rows: [string, string, string][] = [[t('nameLabel', l), fullName(cv), 'name'], [t('job', l), p.job, 'job'], [t('email', l), p.email, 'email'], [t('phone', l), p.phone, 'phone'], [t('address', l), address, 'address'], [t('birthDate', l), longDate(p.birthDate || '', l), 'birthDate'],
    ...['birthPlace', 'license', 'sex', 'nationality', 'marital', 'military', 'website', 'linkedin'].map(k => [t(k, l), p[k], k] as [string, string, string])];
  return rows.filter(r => r[1]);
}
export const docTitle = (cv: CV, l: Lang) => cv.cvTitle || (cv.titleFromJob && cv.personal.job ? cv.personal.job : l === 'ar' ? 'السيرة الذاتية' : l === 'fr' ? 'Curriculum vitae' : 'Curriculum Vitae');
function officialSection(s: Section, cv: CV, l: Lang): string {
  const kind = KINDS[s.type];
  let body = '';
  if (kind === 'text') body = `<p class="pre"${fw(cv, 'x.' + s.id)}>${esc(s.text)}</p>`;
  else if (kind === 'entries') body = s.items.filter(i => i.title || i.org || i.desc).map(i => `<div class="o-row cv-item"><div class="o-key" dir="auto"${fw(cv, 'd.' + s.id)}>${esc(range(i, cv, l))}</div><div><b${fw(cv, 't.' + s.id)}>${esc(i.title)}</b><div${fw(cv, 'o.' + s.id)}>${esc([i.org, i.city].filter(Boolean).join(l === 'ar' ? '، ' : ', '))}</div>${i.desc ? `<p class="pre"${fw(cv, 'x.' + s.id)}>${esc(i.desc)}</p>` : ''}</div></div>`).join('');
  else if (kind === 'levels') body = `<div class="o-levels">${s.items.filter(i => i.title).map(i => `<span${fw(cv, 't.' + s.id)}>${esc(i.title)}</span><span>${esc(levelName(i.level, l))}</span>`).join('')}</div>`;
  else body = `<ul class="o-tags">${s.items.filter(i => i.title).map(i => `<li${fw(cv, 't.' + s.id)}>${esc(i.title)}</li>`).join('')}</ul>`;
  return `<section class="cv-sec"><h4${fw(cv, 'h.' + s.id)}>${esc(heading(s, l))}</h4>${body}</section>`;
}
const CONTACT = ['email', 'phone', 'address', 'postal', 'birthDate', 'birthPlace', 'license', 'sex', 'nationality', 'marital', 'military', 'website', 'linkedin'];

export function contactRows(cv: CV, l: Lang): [string, string, string][] {
  const p = cv.personal;
  return CONTACT.flatMap((k): [string, string, string][] => {
    if (k === 'postal') { const v = [p.postal, p.city].filter(Boolean).join(' '); return v ? [[t('city', l), v, k]] : []; }
    return p[k] ? [[t(k, l), k === 'birthDate' ? date(p[k]) : p[k], k]] : [];
  });
}
function sectionHtml(s: Section, cv: CV, l: Lang): string {
  let body = '';
  const kind = KINDS[s.type];
  if (kind === 'text') body = `<p class="pre"${fw(cv, 'x.' + s.id)}>${esc(s.text)}</p>`;
  else if (kind === 'entries') body = s.items.filter(i => i.title || i.org || i.desc).map(i => `<div class="cv-item"><div class="cv-line"><b${fw(cv, 't.' + s.id)}>${esc(i.title)}</b><span class="cv-date"${fw(cv, 'd.' + s.id)}>${esc(range(i, cv, l))}</span></div>${i.org || i.city ? `<div class="cv-org"${fw(cv, 'o.' + s.id)}>${esc([i.org, i.city].filter(Boolean).join(l === 'ar' ? '، ' : ', '))}</div>` : ''}${i.desc ? `<p class="pre"${fw(cv, 'x.' + s.id)}>${esc(i.desc)}</p>` : ''}</div>`).join('');
  else if (kind === 'levels') body = `<div class="cv-levels">${s.items.filter(i => i.title).map(i => `<div class="cv-level"><span${fw(cv, 't.' + s.id)}>${esc(i.title)}</span>${i.level ? `<span class="dots" aria-label="${i.level}/5">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= i.level ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>`).join('')}</div>`;
  else body = `<ul class="cv-tags">${s.items.filter(i => i.title).map(i => `<li${fw(cv, 't.' + s.id)}>${esc(i.title)}</li>`).join('')}</ul>`;
  return `<section class="cv-sec"><h4${fw(cv, 'h.' + s.id)}>${esc(heading(s, l))}</h4>${body}</section>`;
}
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) || 0);
const lum = ([r, g, b]: number[]) => { const f = (c: number) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
/** Readable text colour (white or near-black) on `hex` mixed with `white` (0..1) of white. */
export const onColor = (hex: string, white = 0) => (lum(rgb(hex).map(v => v * (1 - white) + 255 * white)) > 0.215 ? '#1b2330' : '#ffffff');
export const accent = (cv: CV) => cv.design.color || TEMPLATES[cv.design.template][4];
const pageAttrs = (cv: CV, l: Lang, layout: string) => `class="cvpage ${layout.split(' ').map(x => 'l-' + x).join(' ')} f-${cv.design.font} s-${cv.design.shape === 'round' && cv.design.photoW !== cv.design.photoH ? 'soft' : cv.design.shape}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" lang="${l}" style="--accent:${accent(cv)};--tn:${cv.design.tone};--ac-on:${onColor(accent(cv))}${cv.design.tone >= 0.5 ? `;--on:${onColor(accent(cv), 1 - (0.125 + 0.875 * cv.design.tone))}` : ''};--ff:${fontStack(cv.design.font).replace(/"/g, "'")};--fs:${cv.design.size}px;--sp:${cv.design.spacing};--lh:${cv.design.line};--mg:${cv.design.margin}mm${cv.design.photoW ? `;--pw:${cv.design.photoW}mm;--ph:${cv.design.photoH}mm` : ''}"`;

export function renderCv(cv: CV, l: Lang): string {
  const layout = TEMPLATES[cv.design.template][3];
  const p = cv.personal;
  const title = cv.titleFromJob && p.job ? p.job : '';
  const head = `<header class="cv-head">${p.photo && layout !== 'ats' ? `<img class="cv-photo" src="${esc(p.photo)}" alt="">` : ''}<div><h1${fw(cv, 'v.name')}>${esc(fullName(cv))}</h1>${p.job ? `<h3${fw(cv, 'v.job')}>${esc(title || p.job)}</h3>` : ''}</div></header>`;
  const contact = `<div class="cv-contact">${contactRows(cv, l).map(([k, v, key]) => `<div><small${fw(cv, 'l.' + key)}>${esc(k)}</small><span dir="auto"${fw(cv, 'v.' + key)}>${esc(v)}</span></div>`).join('')}</div>`;
  const secs = cv.sections.filter(filled);
  if (layout.startsWith('official')) {
    // The photo sits beside the rows inside the personal block (not floated), so every row keeps the same width and the heading rule runs above it.
    const rows = officialRows(cv, l).map(([k, v, key]) => `<div class="o-row"><div class="o-key"${fw(cv, 'l.' + key)}>${esc(k)}</div><div dir="auto"${fw(cv, 'v.' + key)}>${esc(v)}</div></div>`).join('');
    return `<div ${pageAttrs(cv, l, layout)}><h1 class="o-title"${fw(cv, 'c.title')}>${esc(docTitle(cv, l))}</h1><section class="cv-sec"><h4>${esc(t('personal', l))}</h4><div class="o-pbody"><div class="o-rows">${rows}</div>${p.photo ? `<img class="cv-photo o-photo" src="${esc(p.photo)}" alt="">` : ''}</div></section>${secs.map(s => officialSection(s, cv, l)).join('')}</div>`;
  }
  if (layout.startsWith('side')) {
    const aside = secs.filter(s => ['levels', 'tags'].includes(KINDS[s.type]));
    return `<div ${pageAttrs(cv, l, layout)}><aside class="cv-aside">${p.photo ? `<img class="cv-photo" src="${esc(p.photo)}" alt="">` : ''}${contact}${aside.map(s => sectionHtml(s, cv, l)).join('')}</aside><div class="cv-main"><header class="cv-head"><div><h1${fw(cv, 'v.name')}>${esc(fullName(cv))}</h1>${p.job ? `<h3${fw(cv, 'v.job')}>${esc(p.job)}</h3>` : ''}</div></header>${secs.filter(s => !aside.includes(s)).map(s => sectionHtml(s, cv, l)).join('')}</div></div>`;
  }
  return `<div ${pageAttrs(cv, l, layout)}>${head}${contact}<div class="cv-body">${secs.map(s => sectionHtml(s, cv, l)).join('')}</div></div>`;
}

export function renderLetter(cv: CV, l: Lang): string {
  const p = cv.personal, x = cv.letter;
  return `<div ${pageAttrs(cv, l, 'letter')}><header class="cv-head"><div><h1>${esc(fullName(cv))}</h1>${p.job ? `<h3>${esc(p.job)}</h3>` : ''}</div></header><div class="cv-contact">${[p.address, [p.postal, p.city].filter(Boolean).join(' '), p.phone, p.email].filter(Boolean).map(v => `<div><span dir="auto">${esc(v)}</span></div>`).join('')}</div><div class="letter-to">${[x.recipient, x.company].filter(Boolean).map(v => `<div>${esc(v)}</div>`).join('')}</div><div class="letter-date">${esc([x.city, date(x.date)].filter(Boolean).join(l === 'ar' ? '، ' : ', '))}</div>${x.subject ? `<p class="letter-subject"><b>${esc(t('subject', l))}: ${esc(x.subject)}</b></p>` : ''}<p class="pre">${esc(x.body)}</p></div>`;
}
