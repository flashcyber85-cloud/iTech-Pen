/* Earlier versions of a document: a snapshot is kept at most every 10 minutes while editing (and when a document is opened),
   the last 15 per document, in their own IndexedDB so the main store is untouched. Everything stays on the device. */
export type Snap = { key: string; docId: string; ts: number; content: Record<string, unknown> };
const DB = 'itech-pen-history', ST = 'snaps', KEEP = 15, EVERY = 10 * 60 * 1000;
let dbp: Promise<IDBDatabase | null> | null = null;
const open = (): Promise<IDBDatabase | null> => (dbp ??= new Promise(ok => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(ST, { keyPath: 'key' }); s.createIndex('doc', 'docId'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch { ok(null); }
}));
const wait = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function listSnaps(docId: string): Promise<Snap[]> {
  const db = await open(); if (!db) return [];
  try { return (await wait(db.transaction(ST).objectStore(ST).index('doc').getAll(docId)) as Snap[]).sort((a, b) => b.ts - a.ts); } catch { return []; }
}
export async function addSnap(docId: string, content: Record<string, unknown>, force = false): Promise<void> {
  const db = await open(); if (!db) return;
  try {
    const list = await listSnaps(docId);
    if (!force && list[0] && Date.now() - list[0].ts < EVERY) return;
    const tx = db.transaction(ST, 'readwrite'), s = tx.objectStore(ST);
    s.put({ key: `${docId}|${Date.now()}`, docId, ts: Date.now(), content: structuredClone(content) } as Snap);
    for (const old of list.slice(KEEP - 1)) s.delete(old.key);
  } catch { /* history is optional */ }
}
