/** معلومات خاصة بنموذج الطلب الخطي: تعريف الحقول يُحفظ مع النموذج، وقيمها تُحفظ في الوثيقة (talab.mf_<id>). */
import { fmtDate, type DLang } from './doclang';

export type MKind = 'text' | 'date' | 'list' | 'table';
/** block: ضمن بيانات صاحب الطلب، ref: تحت «المرجع»، intro: بعد جملة الافتتاح (يشرفني أن...) وقبل بقية النص، body: في آخر النص قبل عبارة الختام، section: كتلة مستقلة بعد النص. A field can print in several places at once. */
export type MPlace = 'block' | 'ref' | 'intro' | 'body' | 'section';
export type MField = { id: string; ar: string; fr: string; en: string; kind: MKind; places: MPlace[]; cols: string; colsFr: string; colsEn: string };
type K = Record<string, string>;

export const KINDS: MKind[] = ['text', 'date', 'list', 'table'];
export const PLACES: MPlace[] = ['block', 'ref', 'intro', 'body', 'section'];
/** A table only makes sense as a block of its own or inside the text. */
export const placesFor = (kind: MKind): MPlace[] => (kind === 'table' ? ['intro', 'body', 'section'] : PLACES);

const mk = (id: string, ar: string, fr: string, en: string, kind: MKind, place: MPlace | MPlace[], cols = '', colsFr = '', colsEn = ''): MField => ({ id, ar, fr, en, kind, places: Array.isArray(place) ? place : [place], cols, colsFr, colsEn });

/** Ready fields for the models that usually need them (matched on the model's name). The user can edit, delete or add on any model. */
const PRESETS: [RegExp, MField[]][] = [
  [/^تصريح بضياع وثائق/, [
    mk('lostdocs', 'الوثائق الضائعة', 'Documents perdus', 'Lost documents', 'table', 'section', 'الوثيقة|رقمها|تاريخ ومكان صدورها', 'Document|Numéro|Date et lieu de délivrance', 'Document|Number|Date and place of issue'),
    mk('lostwhen', 'تاريخ ومكان الضياع', 'Date et lieu de la perte', 'Date and place of loss', 'text', 'body'),
  ]],
  [/استرجاع مركبة محجوزة/, [
    mk('veh', 'بيانات المركبة', 'Données du véhicule', 'Vehicle details', 'table', 'section', 'النوع والعلامة|رقم التسجيل (الترقيم)|رقم الهيكل|اللون', 'Type et marque|Immatriculation|N° de châssis|Couleur', 'Make and model|Registration number|Chassis number|Colour'),
    mk('seizedate', 'تاريخ الحجز', 'Date de la saisie', 'Date of seizure', 'date', 'body'),
    mk('seizeplace', 'مكان الحجز (المحشر، الحظيرة...)', 'Lieu de mise en fourrière', 'Place held (pound, yard…)', 'text', 'body'),
  ]],
  [/استرجاع رخصة السياقة/, [
    mk('licno', 'رقم رخصة السياقة', 'N° du permis de conduire', 'Driving licence number', 'text', 'ref'),
    mk('withdate', 'تاريخ سحب الرخصة', 'Date du retrait', 'Date of withdrawal', 'date', 'body'),
  ]],
  [/^طعن بخصوص توقيف منحة البطالة|إعادة تفعيل منحة البطالة/, [
    mk('seeker', 'رقم تسجيل طالب العمل', 'N° d’inscription du demandeur d’emploi', 'Job-seeker registration number', 'text', 'ref'),
    mk('stopdate', 'تاريخ توقيف المنحة', 'Date de suspension de l’allocation', 'Date the allowance was stopped', 'date', 'body'),
  ]],
  [/منحة البطالة/, [
    mk('seeker', 'رقم تسجيل طالب العمل', 'N° d’inscription du demandeur d’emploi', 'Job-seeker registration number', 'text', 'ref'),
  ]],
  [/طرد أو رسالة ضائعة/, [
    mk('track', 'رقم الإرسال (التتبع)', 'N° d’envoi (suivi)', 'Tracking number', 'text', 'ref'),
    mk('sentdate', 'تاريخ الإرسال', 'Date d’envoi', 'Date sent', 'date', 'body'),
  ]],
  [/شهادة حادث مرور/, [
    mk('prno', 'رقم المحضر', 'N° du procès-verbal', 'Report number', 'text', 'ref'),
    mk('accwhen', 'تاريخ ومكان الحادث', 'Date et lieu de l’accident', 'Date and place of the accident', 'text', 'body'),
  ]],
  [/نسخة من محضر الشرطة/, [
    mk('prno', 'رقم المحضر وتاريخه', 'N° et date du procès-verbal', 'Report number and date', 'text', 'ref'),
  ]],
];

const STORE = 'modelFields';
const readAll = (): Record<string, unknown> => { try { const o = JSON.parse(localStorage.getItem(STORE) ?? '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const writeAll = (o: Record<string, unknown>) => { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch { /* storage unavailable */ } };
const s = (v: unknown) => (typeof v === 'string' ? v : '');
/** Only the places that suit the kind, in a fixed order, and at least one. */
export const fixPlaces = (kind: MKind, list: unknown[]): MPlace[] => { const ok = PLACES.filter(p => placesFor(kind).includes(p) && list.includes(p)); return ok.length ? ok : [kind === 'table' ? 'section' : 'body']; };
function clean(x: any): MField | null {
  if (!x || typeof x !== 'object' || !/^[A-Za-z0-9]+$/.test(s(x.id))) return null;
  const kind: MKind = KINDS.includes(x.kind) ? x.kind : 'text';
  // Older saves keep a single `place`.
  const places = fixPlaces(kind, Array.isArray(x.places) ? x.places : x.place ? [x.place] : []);
  return { id: x.id, ar: s(x.ar), fr: s(x.fr), en: s(x.en), kind, places, cols: s(x.cols), colsFr: s(x.colsFr), colsEn: s(x.colsEn) };
}
export const presetFor = (name: string): MField[] => (PRESETS.find(([re]) => re.test(name))?.[1] ?? []).map(f => ({ ...f }));
/** The fields of one model: its saved list when the user changed it, otherwise the ready ones. */
export function fieldsOf(typeId: string, name: string): MField[] {
  const saved = readAll()[typeId];
  return Array.isArray(saved) ? saved.map(clean).filter((x): x is MField => !!x) : presetFor(name);
}
export const isCustomized = (typeId: string) => Array.isArray(readAll()[typeId]);
export function saveFields(typeId: string, list: MField[]) { const o = readAll(); o[typeId] = list; writeAll(o); }
export function resetFields(typeId: string) { const o = readAll(); delete o[typeId]; writeAll(o); }
export const newField = (): MField => ({ id: `f${Date.now().toString(36)}`, ar: '', fr: '', en: '', kind: 'text', places: ['body'], cols: '', colsFr: '', colsEn: '' });

/* ---------- values (stored in the document) ---------- */
export const mkey = (id: string) => `mf_${id}`;
/** Format key of a field's title (the value has mkey); titles are bold unless switched off. Each language of the title has its own format: Arabic mt_, French mtf_, English mte_. */
export const tkey = (id: string, l: DLang = 'ar') => `${l === 'fr' ? 'mtf_' : l === 'en' ? 'mte_' : 'mt_'}${id}`;
export const titleOf = (f: MField, l: DLang) => (l === 'fr' ? f.fr : l === 'en' ? f.en : '') || f.ar || f.fr || f.en || '';
const splitCols = (x: string) => x.split('|').map(c => c.trim()).filter(Boolean);
export const colsOf = (f: MField, l: DLang): string[] => {
  const own = splitCols(l === 'fr' ? f.colsFr : l === 'en' ? f.colsEn : f.cols), ar = splitCols(f.cols);
  const n = Math.max(ar.length, own.length);
  return Array.from({ length: n }, (_, i) => own[i] ?? ar[i] ?? '');
};
export function rowsOf(k: K, f: MField): string[][] {
  try { const a = JSON.parse(k[mkey(f.id)] ?? '[]'); return Array.isArray(a) ? a.map(r => (Array.isArray(r) ? r.map(x => s(x)) : [])) : []; } catch { return []; }
}
const saveRows = (k: K, f: MField, rows: string[][]) => { k[mkey(f.id)] = JSON.stringify(rows); };
export function setCell(k: K, f: MField, r: number, c: number, v: string) {
  const rows = rowsOf(k, f), n = Math.max(1, splitCols(f.cols).length);
  while (rows.length <= r) rows.push([]);
  while (rows[r].length < n) rows[r].push('');
  rows[r][c] = v; saveRows(k, f, rows);
}
export function addRow(k: K, f: MField) { const rows = rowsOf(k, f); if (!rows.length) rows.push([]); rows.push([]); saveRows(k, f, rows); }
export function delRow(k: K, f: MField, r: number) { const rows = rowsOf(k, f); rows.splice(r, 1); saveRows(k, f, rows); }
export function clearValue(k: K, id: string) { delete k[mkey(id)]; for (const p of ['fb_', 'fu_', 'fs_', 'ff_']) { delete k[p + mkey(id)]; for (const l of ['ar', 'fr', 'en'] as DLang[]) delete k[p + tkey(id, l)]; } }

export type Val = { f: MField; title: string; text: string; items: string[]; rows: string[][]; head: string[] };
/** Only the fields that have a value; each one ready to print in the language of the request. */
export function mfValues(k: K, typeId: string, name: string, dl: DLang): Val[] {
  return fieldsOf(typeId, name).map((f): Val => {
    const raw = k[mkey(f.id)] ?? '', head = colsOf(f, dl);
    const v: Val = { f, title: titleOf(f, dl), text: '', items: [], rows: [], head };
    if (f.kind === 'date') v.text = raw ? fmtDate(raw, dl) : '';
    else if (f.kind === 'text') v.text = raw.trim();
    else if (f.kind === 'list') v.items = raw.split('\n').map(x => x.replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean);
    else v.rows = rowsOf(k, f).map(r => head.map((_, i) => (r[i] ?? '').trim())).filter(r => r.some(Boolean));
    return v;
  }).filter(v => v.title && (v.text || v.items.length || v.rows.length));
}
const sepOf = (dl: DLang) => (dl === 'ar' ? '، ' : ', ');
const colon = (dl: DLang) => (dl === 'fr' ? ' :' : ':');
/** One line of text for a value that has to sit on a single line. */
const flat = (v: Val, dl: DLang) => v.text || v.items.join(sepOf(dl)) || v.rows.map(r => r.filter(Boolean).join(' - ')).join(sepOf(dl));
const rowLine = (v: Val, r: string[], dl: DLang) => r.map((c, i) => (c ? `${v.head[i] ? v.head[i] + colon(dl) + ' ' : ''}${c}` : '')).filter(Boolean).join(sepOf(dl));
const at = (vals: Val[], p: MPlace) => vals.filter(v => v.f.places.includes(p));

/** Lines added to the text of the request, with the key of the field they belong to (a list or a table becomes "- " lines, which the request turns into bullets). */
export type BodyLine = { text: string; key: string; /** the title part at the start of the line, formatted with the title's own key */ head?: { text: string; key: string } };
export function bodyLines(vals: Val[], dl: DLang, place: 'intro' | 'body'): BodyLine[] {
  const out: BodyLine[] = [];
  for (const v of at(vals, place)) {
    const head = `${v.title}${colon(dl)}`, vk = mkey(v.f.id), tk = tkey(v.f.id, dl);
    if (v.text) out.push({ text: `${head} ${v.text}.`, key: vk, head: { text: head, key: tk } });
    else { out.push({ text: head, key: tk }); if (v.items.length) v.items.forEach(i => out.push({ text: `- ${i}`, key: vk })); else v.rows.forEach(r => out.push({ text: `- ${rowLine(v, r, dl)}`, key: vk })); }
  }
  return out;
}
type Esc = (x: unknown) => string;
/** Wraps already-escaped HTML with the font / size / bold / underline chosen for the field (key = mf_<id>). */
type Wrap = (key: string, html: string) => string;
/** Ids (mf_<id>) of the fields that print in the applicant block, with or without a value: they take part in its order and show / hide list. */
export const blockIds = (typeId: string, name: string): string[] => fieldsOf(typeId, name).filter(f => f.places.includes('block')).map(f => mkey(f.id));
/** Title and value of each applicant-block field that has a value, by id (mf_<id>); the request places them in the block's own order. */
export function blockMap(vals: Val[], dl: DLang, e: Esc, W: Wrap): Map<string, { t: string; v: string }> {
  return new Map(at(vals, 'block').map(v => [mkey(v.f.id), { t: W(tkey(v.f.id, dl), e(v.title + colon(dl))), v: W(mkey(v.f.id), `<span dir="auto">${e(flat(v, dl))}</span>`) }] as const));
}
/** Paragraphs under the "reference" line. */
export const refHtml = (vals: Val[], dl: DLang, e: Esc, W: Wrap): string => at(vals, 'ref').map(v => `<p>${W(tkey(v.f.id, dl), e(v.title + colon(dl)))} ${W(mkey(v.f.id), `<span dir="auto">${e(flat(v, dl))}</span>${dl === 'ar' ? '.' : ''}`)}</p>`).join('');
/** Own blocks after the text: a paragraph, a bullet list or a ruled table. */
export function sectionHtml(vals: Val[], dl: DLang, e: Esc, W: Wrap): string {
  const dir = dl === 'ar' ? 'rtl' : 'ltr', cell = 'border:1px solid #000;padding:3px 8px;vertical-align:top';
  return at(vals, 'section').map(v => {
    const key = mkey(v.f.id);
    const head = `<p style="margin-bottom:.2em">${W(tkey(v.f.id, dl), e(v.title + colon(dl)))}${v.text ? ` ${W(key, `<span dir="auto">${e(v.text)}</span>`)}` : ''}</p>`;
    if (v.items.length) return `${head}<ul>${v.items.map(i => `<li>${W(key, e(i))}</li>`).join('')}</ul>`;
    if (!v.rows.length) return head;
    const th = v.head.some(Boolean) ? `<tr>${v.head.map(h => `<th style="${cell};text-align:center;font-weight:bold;background:#eeeeee">${W(tkey(v.f.id, dl), e(h))}</th>`).join('')}</tr>` : '';
    return `${head}<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;margin:.3em 0 .8em">${th}${v.rows.map(r => `<tr>${r.map(c => `<td style="${cell}" dir="auto">${W(key, e(c))}</td>`).join('')}</tr>`).join('')}</table>`;
  }).join('');
}
