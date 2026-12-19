// "فاتورة شاقوري / Facture Chakouri": an invoice whose lines hang under delivery notes (N° B/L et date), and these
// under purchase orders (N° B/C et date). Stored in the invoice record as JSON under `grp`.
export type ChkRow = { d: string; q: string; p: string };
export type ChkBl = { n: string; d: string; rows: ChkRow[] };
export type ChkBc = { n: string; d: string; bls: ChkBl[] };
const s = (x: unknown) => (typeof x === 'string' ? x : '');
export const newRow = (): ChkRow => ({ d: '', q: '1', p: '' });
export const newBl = (): ChkBl => ({ n: '', d: '', rows: [newRow()] });
export const newBc = (): ChkBc => ({ n: '', d: '', bls: [newBl()] });
/** Always at least one B/C, one B/L in each and one line in each, so the table never collapses. */
export function chkGroups(k: Record<string, string>): ChkBc[] {
  let a: unknown;
  try { a = JSON.parse(k.grp ?? ''); } catch { a = null; }
  const list = (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object').map((b: any): ChkBc => ({
    n: s(b.n), d: s(b.d),
    bls: (Array.isArray(b.bls) ? b.bls : []).filter((x: unknown) => x && typeof x === 'object').map((l: any): ChkBl => ({
      n: s(l.n), d: s(l.d),
      rows: (Array.isArray(l.rows) ? l.rows : []).filter((x: unknown) => x && typeof x === 'object').map((r: any): ChkRow => ({ d: s(r.d), q: s(r.q), p: s(r.p) })),
    })),
  }));
  for (const b of list) { if (!b.bls.length) b.bls.push(newBl()); for (const l of b.bls) if (!l.rows.length) l.rows.push(newRow()); }
  return list.length ? list : [newBc()];
}
export const saveChk = (k: Record<string, string>, g: ChkBc[]) => { k.grp = JSON.stringify(g); };
/** All lines in print order (the totals work on this list). */
export const chkFlat = (k: Record<string, string>): ChkRow[] => chkGroups(k).flatMap(b => b.bls.flatMap(l => l.rows));
/** Lines typed one per row: "designation ⇥ qty ⇥ unit price" (tab, ; or |). */
export function parseChkLines(text: string): ChkRow[] {
  return text.split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(line => {
    const c = line.split(/\t|;|\|/).map(x => x.trim());
    return { d: c[0] ?? '', q: c.length > 2 ? c[1] : c.length === 2 ? '1' : '1', p: c.length > 2 ? c[2] : c.length === 2 ? c[1] : '' };
  });
}
