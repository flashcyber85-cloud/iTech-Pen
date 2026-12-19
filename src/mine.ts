// Suggestions the user wrote and saved, kept per field and per resume language.
const KEY = 'itech-pen-suggestions', OLD_KEY = 'itech-cv-suggestions';
export type Mine = Record<string, string[]>;
const clean = (raw: unknown): Mine => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw as object : {})
  .map(([k, v]) => [k, Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []]));
export const all = (): Mine => { try { return clean(JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}')); } catch { return {}; } };
const write = (m: Mine) => localStorage.setItem(KEY, JSON.stringify(m));
export const get = (field: string): string[] => all()[field] ?? [];
export function add(field: string, value: string) { const m = all(), v = value.trim(); if (v) { m[field] = [v, ...(m[field] ?? []).filter(x => x !== v)]; write(m); } }
export function remove(field: string, value: string) { const m = all(); m[field] = (m[field] ?? []).filter(x => x !== value); write(m); }
/** Merge saved suggestions from a backup without losing the ones already here. */
export function merge(raw: unknown) { const m = all(); for (const [k, v] of Object.entries(clean(raw))) m[k] = [...new Set([...(m[k] ?? []), ...v])]; write(m); }
