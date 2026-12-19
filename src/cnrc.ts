// Search in the trade register nomenclature (CNRC): by code (101101, or only a part: 5021), by words of the Arabic or French
// name. The code only helps to find an activity; what is returned (and written in the document) is the name, in the language
// of the document.
import { CNRC_TSV } from './cnrc-data';

type Entry = { code: string; ar: string; fr: string; key: string };
let ENTRIES: Entry[] | undefined;
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064a').replace(/[’']/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const latinDigits = (s: string) => s.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[\u06f0-\u06f9]/g, d => String(d.charCodeAt(0) - 0x6f0));
const entries = (): Entry[] => ENTRIES ??= CNRC_TSV.split('\n').map(l => { const [code, ar, fr] = l.split('\t'); return { code, ar, fr, key: fold(`${ar} ${fr}`) }; });

/** All activities of the nomenclature, in the document language (no search text). */
export const cnrcAll = (l: 'ar' | 'fr'): string[] => entries().map(e => e[l]);

/** Activities matching what was typed: digits are looked up in the code, words in both names (every word must be found). */
export function cnrcSearch(typed: string, l: 'ar' | 'fr'): string[] {
  const q = latinDigits(typed).trim();
  if (!q) return [];
  const digits = /^\d+$/.test(q.replace(/\s/g, '')) ? q.replace(/\s/g, '') : '';
  let hits: Entry[];
  if (digits) hits = entries().filter(e => e.code.includes(digits)).sort((a, b) => Number(!a.code.startsWith(digits)) - Number(!b.code.startsWith(digits)) || a.code.localeCompare(b.code));
  else { const words = fold(q).split(' ').filter(Boolean); hits = words.length ? entries().filter(e => words.every(w => e.key.includes(w))) : []; }
  return [...new Set(hits.map(e => e[l]))];
}
