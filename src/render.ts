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
  ['كحلي وذهبي', 'Marine et or', 'Navy and gold', 'side dark navy', '#061a3a'],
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
export const ORDER = [15, 16, ...Array.from({ length: 15 }, (_, i) => i), 17, 18, 19, 20, 21, 22];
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
export const GOLD = '#fdb83e';
export const gold = (cv: CV) => cv.design.color2 || GOLD;
export const accent = (cv: CV) => cv.design.color || TEMPLATES[cv.design.template][4];
const pageAttrs = (cv: CV, l: Lang, layout: string) => `class="cvpage ${layout.split(' ').map(x => 'l-' + x).join(' ')} f-${cv.design.font} s-${cv.design.shape === 'round' && cv.design.photoW !== cv.design.photoH ? 'soft' : cv.design.shape}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" lang="${l}" style="--accent:${accent(cv)};--tn:${cv.design.tone};--ac-on:${onColor(accent(cv))}${cv.design.tone >= 0.5 ? `;--on:${onColor(accent(cv), 1 - (0.125 + 0.875 * cv.design.tone))}` : ''};--ff:${fontStack(cv.design.font).replace(/"/g, "'")};--fs:${cv.design.size}px;--sp:${cv.design.spacing};--lh:${cv.design.line};--mg:${cv.design.margin}mm${cv.design.photoW ? `;--pw:${cv.design.photoW}mm;--ph:${cv.design.photoH}mm` : ''}${layout.includes('navy') ? `;--gold:${gold(cv)};--gd-on:${lum(rgb(accent(cv))) < 0.215 ? accent(cv) : onColor(gold(cv))}` : ''}"`;


/* ---------- navy & gold layout ---------- */
const NV_ICON: Record<string, string> = {
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
  bag: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  heart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  dot: '<circle cx="12" cy="12" r="3"/>',
};
const nvSvg = (k: string) => `<svg class="nv-i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${NV_ICON[k] ?? NV_ICON.doc}</svg>`;
const NV_SEC: Record<string, string> = { profile: 'person', education: 'cap', experience: 'bag', internships: 'bag', volunteering: 'bag', skills: 'star', languages: 'chat', interests: 'heart', qualities: 'star', achievements: 'star' };
const NV_ROW: Record<string, string> = { email: 'mail', phone: 'phone', address: 'pin', postal: 'pin', website: 'globe', linkedin: 'globe' };
function navySection(s: Section, cv: CV, l: Lang, side: boolean): string {
  const kind = KINDS[s.type];
  let body = '';
  if (kind === 'text') body = `<p class="pre"${fw(cv, 'x.' + s.id)}>${esc(s.text)}</p>`;
  else if (kind === 'entries') body = s.items.filter(i => i.title || i.org || i.desc).map(i => { const org = [i.org, i.city].filter(Boolean).join(l === 'ar' ? '، ' : ', '), d = range(i, cv, l); return `<div class="cv-item"><b class="nv-t"${fw(cv, 't.' + s.id)}>${esc(i.title)}</b>${d || org ? `<div class="cv-meta">${d ? `<span class="cv-date"${fw(cv, 'd.' + s.id)}>${esc(d)}</span>` : ''}${org ? `<span class="cv-org"${fw(cv, 'o.' + s.id)}>${esc(org)}</span>` : ''}</div>` : ''}${i.desc ? `<p class="pre"${fw(cv, 'x.' + s.id)}>${esc(i.desc)}</p>` : ''}</div>`; }).join('');
  else if (kind === 'levels') body = `<div class="cv-levels">${s.items.filter(i => i.title).map(i => `<div class="cv-level"><span${fw(cv, 't.' + s.id)}>${esc(i.title)}</span>${i.level ? `<span class="nv-bar" aria-label="${i.level}/5"><i style="width:${i.level * 20}%"></i></span>` : ''}</div>`).join('')}</div>`;
  else body = `<ul class="cv-tags">${s.items.filter(i => i.title).map(i => `<li${fw(cv, 't.' + s.id)}>${esc(i.title)}</li>`).join('')}</ul>`;
  const ic = nvSvg(NV_SEC[s.type] ?? 'doc');
  return `<section class="cv-sec"><h4${fw(cv, 'h.' + s.id)}>${side ? `${ic}<span>${esc(heading(s, l))}</span>` : `<span class="nv-ic">${ic}</span><span>${esc(heading(s, l))}</span>`}</h4>${body}</section>`;
}
function renderNavy(cv: CV, l: Lang, layout: string, secs: Section[]): string {
  const p = cv.personal;
  const aside = secs.filter(s => ['levels', 'tags'].includes(KINDS[s.type]));
  const NV_ORDER = ['address', 'postal', 'phone', 'email'], rank = (k: string) => (NV_ORDER.includes(k) ? NV_ORDER.indexOf(k) : NV_ORDER.length);
  const rows = contactRows(cv, l).filter(r => r[2] !== 'birthDate' && r[2] !== 'birthPlace').sort((a, b) => rank(a[2]) - rank(b[2]));
  const contact = `<section class="cv-sec nv-contact"><h4${fw(cv, 'c.contact')}>${nvSvg('person')}<span>${esc(t('coords', l))}</span></h4>${rows.map(([k, v, key]) => NV_ROW[key] ? `<div class="nv-row">${nvSvg(NV_ROW[key])}<span dir="auto"${fw(cv, 'v.' + key)}>${esc(v)}</span></div>` : `<div class="nv-row">${nvSvg('dot')}<span dir="auto"><span${fw(cv, 'l.' + key)}>${esc(k)}</span> : <span${fw(cv, 'v.' + key)}>${esc(v)}</span></span></div>`).join('')}</section>`;
  const long = Math.max(p.first.length, p.last.length), nameEm = long <= 8 ? 5 : long <= 11 ? 4.2 : long <= 14 ? 3.4 : 2.8;
  const bio = [p.birthDate ? date(p.birthDate) : '', p.birthPlace].filter(Boolean);
  const head = `<header class="cv-head"><div><h1 style="font-size:${nameEm}em">${p.first ? `<span class="fn"${fw(cv, 'v.name')}>${esc(p.first)}</span>` : ''}${p.last ? `<span class="ln">${esc(p.last)}</span>` : ''}</h1>${p.job ? `<h3${fw(cv, 'v.job')}>${esc(p.job)}</h3>` : ''}${bio.length ? `<div class="nv-bio">${bio.map((v, i) => `<span dir="auto"${fw(cv, 'v.' + (i === 0 && p.birthDate ? 'birthDate' : 'birthPlace'))}>${esc(v)}</span>`).join('')}</div>` : ''}</div></header>`;
  return `<div ${pageAttrs(cv, l, layout)}><aside class="cv-aside"><i class="nv-deco d1"></i>${p.photo ? '<i class="nv-deco d2"></i>' : ''}${p.photo ? `<img class="cv-photo" src="${esc(p.photo)}" alt="">` : ''}${contact}${aside.map(s => navySection(s, cv, l, true)).join('')}</aside><div class="cv-main"><i class="nv-deco d3"></i>${head}${secs.filter(s => !aside.includes(s)).map(s => navySection(s, cv, l, false)).join('')}</div></div>`;
}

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
  if (layout.includes('navy')) return renderNavy(cv, l, layout, secs);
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
