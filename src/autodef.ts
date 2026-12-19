// "Save as automatic": formatting (bold / underline / size of a field) and design settings of a document type are
// remembered on this computer and copied into every NEW document of that type. Saved documents are never changed.
// A "slot" is the document type: 'pay', 'honor', 'talab'… and, for the "other documents" family, one slot per kind ('admin/workcert', 'admin/nowork'…).
import type { CV } from './model';

export type AutoScope = 'talab' | 'honor' | 'sale' | 'admin' | 'pay' | 'inv';
type Defs = Record<string, Record<string, string>>;
export const baseOf = (slot: string) => slot.split('/')[0] as AutoScope;
const KEY = 'autoDefaults';
/** Design settings (besides the per-field formatting fb_ / fu_ / fs_) saved by "save this design as automatic". */
const DESIGN: Record<AutoScope, string[]> = {
  talab: ['idon', 'idBirth', 'idAddr', 'idType', 'size', 'line', 'margin', 'font', 'header', 'hgap', 'hlines', 'hpos', 'design', 'topos', 'tobf', 'toaf', 'sbbf', 'sbaf'],
  honor: ['size', 'line', 'margin', 'font', 'header', 'border', 'hgap'],
  sale: ['size', 'line', 'margin', 'font', 'header', 'admin', 'legal', 'hgap'],
  admin: ['size', 'line', 'margin', 'font', 'header', 'legal', 'hgap', 'witgap'],
  pay: ['size', 'font', 'color', 'header', 'hgap', 'words', 'signs', 'foot', 'sign2'],
  inv: ['size', 'font', 'color', 'numfmt', 'signclient'],
};
/** Per-field formatting (fb_ fu_ fs_, field titles included as fb_l_name…) and the shown / hidden fields and titles. */
const FMT = /^(f[busf]_|hide_|nolabel_)/;

function load(): Defs {
  try { const x = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return x && typeof x === 'object' ? x : {}; } catch { return {}; }
}
function save(d: Defs) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* preference only */ } }

/** Saves the bold / underline / size of one field as the automatic choice (what is not set goes back to the built-in one). */
export function saveFmtAuto(scope: string, key: string, k: Record<string, string>) {
  const d = load(), mine = { ...(d[scope] ?? {}) };
  for (const n of [`fb_${key}`, `fu_${key}`, `fs_${key}`, `ff_${key}`]) { if (k[n] !== undefined && k[n] !== '') mine[n] = k[n]; else delete mine[n]; }
  d[scope] = mine; save(d);
}
export function fmtAutoSaved(scope: string, key: string, k: Record<string, string>) {
  const mine = load()[scope] ?? {};
  return [`fb_${key}`, `fu_${key}`, `fs_${key}`, `ff_${key}`].every(n => (mine[n] ?? '') === (k[n] ?? '')) && [`fb_${key}`, `fu_${key}`, `fs_${key}`, `ff_${key}`].some(n => mine[n] !== undefined);
}
/** Saves the whole design of the document type (settings + the formatting of every field) as automatic. */
export function saveDesignAuto(scope: string, k: Record<string, string>) {
  const d = load(), mine: Record<string, string> = {};
  for (const n of Object.keys(k)) if ((DESIGN[baseOf(scope)].includes(n) || FMT.test(n)) && typeof k[n] === 'string') mine[n] = k[n];
  d[scope] = mine; save(d);
  return Object.keys(mine).length;
}
/** Is anything saved as automatic for this document type? */
export const hasAuto = (scope: string) => Object.keys(load()[scope] ?? {}).length > 0;
export function clearAuto(scope: string) { const d = load(); delete d[scope]; save(d); }
/** The font chosen for one document type (the select of its design tab); '' = the built-in font. */
export const autoFont = (slot: string) => load()[slot]?.font ?? '';
export function setAutoFont(slot: string, font: string) {
  const d = load(), mine = { ...(d[slot] ?? {}) };
  if (font) mine.font = font; else delete mine.font;
  if (Object.keys(mine).length) d[slot] = mine; else delete d[slot];
  save(d);
}
const fill = (target: Record<string, string> | undefined, mine: Record<string, string> | undefined) => {
  if (!target) return;
  for (const [n, v] of Object.entries(mine ?? {})) if (typeof v === 'string' && target[n] === undefined) target[n] = v;
};
/** New document: the automatic choices fill what the document has not set itself (the "other documents" family uses its own kind's slot). */
export function applyAutoDefaults(cv: CV) {
  const d = load();
  for (const slot of Object.keys(d)) if (!slot.includes('/') && slot !== 'admin') fill(cv[slot as AutoScope] as Record<string, string> | undefined, d[slot]);
  fill(cv.admin, d[`admin/${cv.admin.type || 'proxy'}`]);
}
/** The kind of an "other documents" file changes: what the old kind's automatic design gave goes, the new kind's comes. */
export function switchAutoType(k: Record<string, string>, from: string, to: string) {
  const d = load(), old = d[`admin/${from || 'proxy'}`] ?? {};
  for (const [n, v] of Object.entries(old)) if (k[n] === v) delete k[n];
  fill(k, d[`admin/${to || 'proxy'}`]);
}
