/** Pictures attached to a client (identity card, certificates…), kept in their own IndexedDB on the device. */
export type CFile = { id: string; cid: string; name: string; data: string; at: number };
const DB = 'itech-pen-files', ST = 'files';
let dbp: Promise<IDBDatabase | null> | null = null;
const open = (): Promise<IDBDatabase | null> => (dbp ??= new Promise(ok => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(ST, { keyPath: 'id' }); s.createIndex('cid', 'cid'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch { ok(null); }
}));
const wait = <T,>(r: IDBRequest<T>): Promise<T> => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const txDone = (tx: IDBTransaction): Promise<void> => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error ?? new Error('aborted')); });

export async function listFiles(cid: string): Promise<CFile[]> {
  const db = await open(); if (!db) return [];
  try { return ((await wait(db.transaction(ST).objectStore(ST).index('cid').getAll(cid))) as CFile[]).sort((a, b) => a.at - b.at); } catch { return []; }
}
export async function getFiles(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>(), db = await open(); if (!db || !ids.length) return out;
  try { const s = db.transaction(ST).objectStore(ST); for (const id of ids) { const f = (await wait(s.get(id))) as CFile | undefined; if (f) out.set(id, f.data); } } catch { /* unreadable */ }
  return out;
}
/** Returns false when the picture could not be stored (no IndexedDB, or the device is full). */
export async function addFile(f: CFile): Promise<boolean> {
  const db = await open(); if (!db) return false;
  try { const tx = db.transaction(ST, 'readwrite'); tx.objectStore(ST).put(f); await txDone(tx); return true; } catch { return false; }
}
export async function removeFile(id: string): Promise<void> {
  const db = await open(); if (!db) return;
  try { const tx = db.transaction(ST, 'readwrite'); tx.objectStore(ST).delete(id); await txDone(tx); } catch { /* ignore */ }
}
export async function removeAllFiles(cid: string): Promise<void> { for (const f of await listFiles(cid)) await removeFile(f.id); }
