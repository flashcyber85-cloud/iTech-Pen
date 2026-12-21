import { invoke } from '@tauri-apps/api/core';
import type { Resume } from './model';
import * as mine from './mine';
// SQLite through Rust in the installed app; browser localStorage in the single-file web edition.
export const isTauri = !!(window as any).__TAURI_INTERNALS__;
const KEY = 'itech-pen-resumes', OLD_KEY = 'itech-cv-resumes', MIGRATED = 'itech-pen-idb-migrated';
const read = (): Resume[] => { const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY); return raw ? JSON.parse(raw) : []; };
const write = (r: Resume[]) => localStorage.setItem(KEY, JSON.stringify(r));

/* Web edition: documents live in IndexedDB (one record each, hundreds of MB) instead of one localStorage string (about 5 MB).
   An older localStorage store is copied over once, checked, and only then removed. If IndexedDB is not available, localStorage is used as before. */
const DB_NAME = 'itech-pen', STORE = 'resumes';
const FULL = 'التخزين ممتلئ: احذف وثائق أو حرّر مساحة في الجهاز / Stockage plein : supprimez des documents ou libérez de la place / Storage is full: delete documents or free up space';
const friendly = (e: unknown): Error => { const n = (e as DOMException)?.name; return n === 'QuotaExceededError' || /quota/i.test(String((e as Error)?.message)) ? new Error(FULL) : e instanceof Error ? e : new Error(String(e)); };
const req = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (tx: IDBTransaction): Promise<void> => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error ?? new Error('aborted')); });
let dbPromise: Promise<IDBDatabase | null> | null = null;
const openDb = (): Promise<IDBDatabase | null> => (dbPromise ??= (async () => {
  try {
    if (!('indexedDB' in window)) return null;
    const open = indexedDB.open(DB_NAME, 1);
    open.onupgradeneeded = () => { if (!open.result.objectStoreNames.contains(STORE)) open.result.createObjectStore(STORE, { keyPath: 'id' }); };
    const db = await req(open);
    // Ask the browser not to clear the data when space is short (it may refuse).
    try { void navigator.storage?.persist?.(); } catch { /* optional */ }
    // One-time move from localStorage.
    if (localStorage.getItem(MIGRATED) !== '1') {
      let old: Resume[] = []; try { old = read(); } catch { old = []; }
      if (old.length) {
        const tx = db.transaction(STORE, 'readwrite'); for (const r of old) tx.objectStore(STORE).put(r); await done(tx);
        const count = await req(db.transaction(STORE).objectStore(STORE).count());
        if (count < old.length) throw new Error('migration check failed');
      }
      localStorage.setItem(MIGRATED, '1');
      localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY);
    }
    return db;
  } catch { return null; }
})());
const allDb = async (db: IDBDatabase): Promise<Resume[]> => (await req(db.transaction(STORE).objectStore(STORE).getAll())).sort((a: Resume, b: Resume) => (b.updated ?? '').localeCompare(a.updated ?? ''));

/** Set by cloud.ts: told after a document is saved here or permanently deleted, so the online copy follows. */
export const hooks: { saved: (r: Resume) => void; deleted: (id: string) => void } = { saved: () => {}, deleted: () => {} };
export const listResumes = async (): Promise<Resume[]> => {
  if (isTauri) return invoke<Resume[]>('list_resumes');
  const db = await openDb(); return db ? allDb(db) : read();
};
export const saveResume = async (resume: Resume): Promise<void> => {
  await saveLocal(resume); try { hooks.saved(resume); } catch { /* sync only */ }
};
const saveLocal = async (resume: Resume): Promise<void> => {
  if (isTauri) { await invoke('save_resume', { resume }); return; }
  const db = await openDb();
  try {
    if (db) { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(resume); await done(tx); }
    else write([resume, ...read().filter(x => x.id !== resume.id)]);
  } catch (e) { throw friendly(e); }
};
export const deleteResume = async (id: string): Promise<void> => {
  await deleteLocal(id); try { hooks.deleted(id); } catch { /* sync only */ }
};
const deleteLocal = async (id: string): Promise<void> => {
  if (isTauri) { await invoke('delete_resume', { id }); return; }
  const db = await openDb();
  if (db) { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(id); await done(tx); }
  else write(read().filter(x => x.id !== id));
};
const rawBackup = async (): Promise<string> => {
  if (isTauri) return invoke<string>('export_backup');
  const db = await openDb();
  return JSON.stringify({ format: 'itech-pen-backup', version: 1, resumes: db ? await allDb(db) : read() }, null, 2);
};
export const exportBackup = async (): Promise<string> => JSON.stringify({ ...JSON.parse(await rawBackup()), suggestions: mine.all() }, null, 2);
export const restoreBackup = async (backup: string): Promise<void> => {
  await restoreResumes(backup);
  mine.merge(JSON.parse(backup).suggestions);
};
const restoreResumes = async (backup: string): Promise<void> => {
  if (isTauri) { await invoke('restore_backup', { backup }); return; }
  const parsed = JSON.parse(backup);
  const ok = ['itech-pen-backup', 'itech-cv-backup'].includes(parsed?.format) && parsed.version === 1 && Array.isArray(parsed.resumes)
    && parsed.resumes.every((r: any) => r && ['id', 'name', 'role', 'updated', 'language'].every(k => typeof r[k] === 'string') && typeof r.content === 'object');
  if (!ok) throw new Error('Unsupported iTech Pen backup format or version');
  const db = await openDb();
  if (!db) { try { write(parsed.resumes); } catch (e) { throw friendly(e); } return; }
  // One transaction: clear and fill, or nothing changes.
  try { const tx = db.transaction(STORE, 'readwrite'); const s = tx.objectStore(STORE); s.clear(); for (const r of parsed.resumes) s.put(r); await done(tx); } catch (e) { throw friendly(e); }
};

/** Open an address in the system browser (desktop app) or a new tab (web). */
export async function openUrl(url: string): Promise<void> {
  if (isTauri) { try { await invoke('open_url', { url }); return; } catch { /* fall through */ } }
  window.open(url, '_blank', 'noopener');
}
