/** Online account (Supabase, free plan): e-mail + password sign-in and a copy of the documents and lists on the server,
 *  so the same files open on every device. Plain fetch calls — no library. Every device keeps a full local copy and works offline;
 *  the newest edit wins (documents by their `updated` time, settings by the time they were last changed on a device). */
import * as store from './store';
import type { Resume } from './model';

const DEF_URL = 'https://uwnqbyvmxuzcfxrvighp.supabase.co';
const DEF_KEY = 'sb_publishable_lE5Xz7H0toEvzURy5f6McA_0XadaQEM';
export const serverUrl = () => (localStorage.getItem('cloud-url') || DEF_URL).trim().replace(/\/+$/, '');
export const serverKey = () => (localStorage.getItem('cloud-key') || DEF_KEY).trim();
export const setServer = (u: string, k: string) => {
  if (u.trim() && u.trim().replace(/\/+$/, '') !== DEF_URL) localStorage.setItem('cloud-url', u.trim()); else localStorage.removeItem('cloud-url');
  if (k.trim() && k.trim() !== DEF_KEY) localStorage.setItem('cloud-key', k.trim()); else localStorage.removeItem('cloud-key');
};

export type CloudCode = 'invalid' | 'exists' | 'weak' | 'badEmail' | 'network' | 'rate' | 'expired' | 'nosession' | 'http' | 'disabled' | 'enckey';
export class CloudError extends Error { constructor(msg: string, public code: CloudCode, public status = 0) { super(msg); } }

/* ---------- session ---------- */
interface Session { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string } }
const SKEY = 'cloud-session';
const rawGet = Storage.prototype.getItem, rawSet = Storage.prototype.setItem, rawDel = Storage.prototype.removeItem;
export const session = (): Session | null => { try { const s = JSON.parse(rawGet.call(localStorage, SKEY) ?? 'null'); return s?.access_token && s?.user?.id ? s : null; } catch { return null; } };
const putSession = (s: Session | null) => { if (s) rawSet.call(localStorage, SKEY, JSON.stringify(s)); else rawDel.call(localStorage, SKEY); };
export const email = () => session()?.user.email ?? '';
export const signedIn = () => !!session();

const toSession = (b: any): Session => ({
  access_token: b.access_token, refresh_token: b.refresh_token,
  expires_at: Number(b.expires_at) || Math.floor(Date.now() / 1000) + (Number(b.expires_in) || 3600),
  user: { id: b.user?.id, email: b.user?.email ?? '' },
});
const authCode = (status: number, b: any): CloudCode => {
  const c = String(b?.error_code ?? b?.code ?? b?.error ?? ''), m = String(b?.msg ?? b?.message ?? b?.error_description ?? '').toLowerCase();
  if (/invalid_credentials|invalid login/.test(c + m)) return 'invalid';
  if (/already|exists/.test(c + m)) return 'exists';
  if (/weak_password|password/.test(c) || /password should|weak/.test(m)) return 'weak';
  if (/email_address_invalid|invalid.*email|unable to validate email/.test(c + m)) return 'badEmail';
  if (/signup_disabled/.test(c)) return 'disabled';
  if (status === 429 || /rate/.test(c + m)) return 'rate';
  return 'http';
};
async function auth(path: string, body: unknown, method = 'POST', bearer = ''): Promise<any> {
  let r: Response;
  try { r = await fetch(`${serverUrl()}/auth/v1/${path}`, { method, headers: { apikey: serverKey(), 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) }, body: JSON.stringify(body) }); }
  catch { throw new CloudError('offline', 'network'); }
  let b: any = null; try { b = await r.json(); } catch { /* empty */ }
  if (!r.ok) throw new CloudError(String(b?.msg ?? b?.message ?? b?.error_description ?? r.statusText), authCode(r.status, b), r.status);
  return b;
}
export async function signIn(mail: string, password: string): Promise<void> {
  putSession(toSession(await auth('token?grant_type=password', { email: mail.trim(), password })));
}
/** 'ok' = signed in; 'confirm' = the server wants the e-mail confirmed first. */
export async function signUp(mail: string, password: string): Promise<'ok' | 'confirm'> {
  const b = await auth('signup', { email: mail.trim(), password });
  if (b?.access_token) { putSession(toSession(b)); return 'ok'; }
  return 'confirm';
}
export async function changePassword(password: string): Promise<void> {
  const tk = await token(); await auth('user', { password }, 'PUT', tk);
}
let refreshing: Promise<void> | null = null;
function refresh(): Promise<void> {
  return (refreshing ??= (async () => {
    const s = session(); if (!s) throw new CloudError('no session', 'nosession');
    try { putSession(toSession(await auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token }))); }
    catch (e) { if (e instanceof CloudError && e.code !== 'network') { putSession(null); throw new CloudError('expired', 'expired'); } throw e; }
  })().finally(() => { refreshing = null; }));
}
async function token(): Promise<string> {
  let s = session(); if (!s) throw new CloudError('no session', 'nosession');
  if (s.expires_at - Date.now() / 1000 < 90) { await refresh(); s = session(); if (!s) throw new CloudError('expired', 'expired'); }
  return s.access_token;
}

/* ---------- REST helper ---------- */
async function rest(path: string, init: RequestInit & { headers?: Record<string, string> } = {}): Promise<Response> {
  const go = (t: string) => fetch(`${serverUrl()}/rest/v1/${path}`, { ...init, headers: { apikey: serverKey(), Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } });
  let r: Response;
  try {
    r = await go(await token());
    if (r.status === 401) { await refresh(); r = await go((await token())); }
  } catch (e) { if (e instanceof CloudError) throw e; throw new CloudError('offline', 'network'); }
  if (!r.ok) { let t = ''; try { t = await r.text(); } catch { /* empty */ } throw new CloudError(t.slice(0, 300) || r.statusText, 'http', r.status); }
  return r;
}
const iso = (ms: number) => new Date(ms).toISOString();
const ms = (s: unknown) => { const n = Date.parse(String(s ?? '')); return Number.isFinite(n) ? n : 0; };
async function pages<T>(table: string, select: string): Promise<T[]> {
  const out: T[] = [];
  for (let off = 0; ; off += 1000) {
    const rows: T[] = await (await rest(`${table}?select=${select}&order=updated_at.asc&limit=1000&offset=${off}`)).json();
    out.push(...rows); if (rows.length < 1000) break;
  }
  return out;
}

/* ---------- status ---------- */
export type CloudState = 'off' | 'idle' | 'syncing' | 'offline' | 'error';
let state: CloudState = signedIn() ? 'idle' : 'off', lastError = '', lastSync = Number(rawGet.call(localStorage, 'cloud-last') ?? 0) || 0;
const listeners = new Set<() => void>();
export const onStatus = (f: () => void) => { listeners.add(f); };
const setState = (s: CloudState, err = '') => { state = s; lastError = err; listeners.forEach(f => { try { f(); } catch { /* ui only */ } }); };
/** Whole days since the last successful sync with the server (null when signed out or never synced). */
export const idleDays = (): number | null => (signedIn() && lastSync ? Math.floor((Date.now() - lastSync) / 86400000) : null);
export const status = () => ({ state: signedIn() ? state : ('off' as CloudState), lastSync, lastError });

/* ---------- which local settings go to the account ---------- */
const SYNC_KEYS = new Set(['contacts', 'priceList', 'customModels', 'hiddenModels', 'modelFields', 'ownWordings', 'chkDesigns', 'chkDesignPrices', 'chkDesignsSeed',
  'companyProfile', 'companyProfiles', 'roleFiles', 'templates', 'adminLogo', 'autoDefaults', 'sgOff', 'itech-pen-suggestions', 'itech-bags']);
export const isSynced = (k: string) => SYNC_KEYS.has(k);
const STAMPS = 'cloud-stamps';
const stamps = (): Record<string, number> => { try { const o = JSON.parse(rawGet.call(localStorage, STAMPS) ?? '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
const putStamps = (o: Record<string, number>) => { try { rawSet.call(localStorage, STAMPS, JSON.stringify(o)); } catch { /* quota */ } };
let applying = false;
let prefTimer: ReturnType<typeof setTimeout> | undefined;
// Every write of a synced setting, by any part of the app, stamps the time it changed on this device.
Storage.prototype.setItem = function (k: string, v: string) {
  rawSet.call(this, k, v);
  if (this === localStorage && !applying && SYNC_KEYS.has(k)) { const o = stamps(); o[k] = Date.now(); putStamps(o); if (signedIn()) { clearTimeout(prefTimer); prefTimer = setTimeout(() => { void syncNow(); }, 3000); } }
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** First meeting of a list on a new device: keep what both sides have. */
export function mergeValues(local: string, remote: string): string {
  try {
    const a = JSON.parse(local), b = JSON.parse(remote);
    if (Array.isArray(a) && Array.isArray(b)) return JSON.stringify([...b, ...a.filter(x => !b.some(y => same(x, y)))]);
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) return JSON.stringify({ ...a, ...b });
  } catch { /* plain text: the server copy wins */ }
  return remote;
}

/* ---------- optional end-to-end encryption ----------
 * When switched on, documents and lists are encrypted on the device (AES-GCM, key from a passphrase through PBKDF2) before they are sent,
 * so the server only stores unreadable envelopes. The passphrase itself is never stored or sent; the derived key stays on each device
 * and is removed when signing out. A marker row in `prefs` (key `__enc`) tells new devices that a passphrase is needed. */
const EKEY = 'cloud-ekey', EON = 'cloud-encon', MARK = '__enc';
const enc8 = new TextEncoder(), dec8 = new TextDecoder();
const toB64 = (u: Uint8Array) => { let s = ''; u.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
const fromB64 = (t: string) => Uint8Array.from(atob(t), c => c.charCodeAt(0));
let keyCache: { raw: string; key: CryptoKey } | null = null;
async function deriveRaw(pass: string, uid: string): Promise<string> {
  const salt = new Uint8Array(await crypto.subtle.digest('SHA-256', enc8.encode('itech-pen:' + uid)));
  const base = await crypto.subtle.importKey('raw', enc8.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return toB64(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 250000 }, base, 256)));
}
async function getKey(): Promise<CryptoKey | null> {
  try {
    const o = JSON.parse(rawGet.call(localStorage, EKEY) ?? 'null'), s = session();
    if (!o || !s || o.uid !== s.user.id) return null;
    const kc = keyCache as { raw: string; key: CryptoKey } | null; if (kc && kc.raw === o.k) return kc.key;
    const key = await crypto.subtle.importKey('raw', fromB64(o.k), 'AES-GCM', false, ['encrypt', 'decrypt']);
    keyCache = { raw: o.k, key }; return key;
  } catch { return null; }
}
const dropKey = () => { rawDel.call(localStorage, EKEY); keyCache = null; };
async function seal(text: string, key: CryptoKey): Promise<{ __enc: 1; iv: string; ct: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { __enc: 1, iv: toB64(iv), ct: toB64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc8.encode(text)))) };
}
async function unseal(env: any, key: CryptoKey | null): Promise<string> {
  if (!key) throw new CloudError('passphrase needed', 'enckey');
  try { return dec8.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(env.iv) }, key, fromB64(env.ct))); }
  catch { throw new CloudError('wrong passphrase', 'enckey'); }
}
const isEnv = (v: unknown): v is { __enc: 1; iv: string; ct: string } => !!v && typeof v === 'object' && (v as any).__enc === 1 && typeof (v as any).ct === 'string';
/** Does the account use encryption? Also keeps the local key honest (removed when the server no longer asks for one). */
async function encState(): Promise<boolean> {
  const rows: { value: any }[] = await (await rest(`prefs?select=value&key=eq.${MARK}`)).json();
  const on = rows.length > 0;
  if (on) {
    rawSet.call(localStorage, EON, '1');
    const k = await getKey();
    if (k) { try { await unseal(rows[0].value?.check, k); } catch { dropKey(); } }
  } else { rawDel.call(localStorage, EON); dropKey(); }
  return on;
}
/** True when the account is encrypted and this device does not have the passphrase yet. */
export async function locked(): Promise<boolean> { return (await encState()) && !(await getKey()); }
export const encrypted = () => rawGet.call(localStorage, EON) === '1' && !!rawGet.call(localStorage, EKEY);
/** Enter the passphrase on this device (throws 'enckey' when it is wrong). */
export async function unlock(pass: string): Promise<void> {
  const s = session(); if (!s) throw new CloudError('no session', 'nosession');
  const rows: { value: any }[] = await (await rest(`prefs?select=value&key=eq.${MARK}`)).json();
  if (!rows.length) { dropKey(); return; }
  const raw = await deriveRaw(pass, s.user.id), key = await crypto.subtle.importKey('raw', fromB64(raw), 'AES-GCM', false, ['encrypt', 'decrypt']);
  await unseal(rows[0].value?.check, key);
  rawSet.call(localStorage, EKEY, JSON.stringify({ uid: s.user.id, k: raw })); rawSet.call(localStorage, EON, '1'); keyCache = null;
}
/** Out of the box the stored files are re-sent in the new form (encrypted or plain). */
async function resendAll() {
  const key = await getKey(), docs = await store.listResumes();
  await upsert('docs', await Promise.all(docs.map(r => rowOf(r, key))), 'user_id,id');
  const rows: object[] = [], st = stamps();
  for (const k of SYNC_KEYS) { const v: string | null = rawGet.call(localStorage, k); if (v !== null) rows.push({ user_id: session()!.user.id, key: k, value: key ? await seal(v, key) : v, updated_at: iso(st[k] ?? Date.now()) }); }
  await upsert('prefs', rows, 'user_id,key');
}
export async function enableEncryption(pass: string): Promise<void> {
  const s = session(); if (!s) throw new CloudError('no session', 'nosession');
  if (pass.length < 8) throw new CloudError('short', 'weak');
  await syncNow();
  const raw = await deriveRaw(pass, s.user.id);
  rawSet.call(localStorage, EKEY, JSON.stringify({ uid: s.user.id, k: raw })); keyCache = null;
  const key = (await getKey())!;
  await upsert('prefs', [{ user_id: s.user.id, key: MARK, value: { v: 1, check: await seal('ok', key) }, updated_at: iso(Date.now()) }], 'user_id,key');
  rawSet.call(localStorage, EON, '1');
  await resendAll(); setState('idle');
}
export async function disableEncryption(): Promise<void> {
  if (!(await getKey())) throw new CloudError('passphrase needed', 'enckey');
  await rest(`prefs?key=eq.${MARK}`, { method: 'DELETE' });
  dropKey(); rawDel.call(localStorage, EON);
  await resendAll(); setState('idle');
}

/* ---------- documents ---------- */
let skipIds: () => string[] = () => [];
export const keepOpen = (f: () => string[]) => { skipIds = f; };
/* Moving to the bin, pinning, renaming… do not change Resume.updated, so each device also remembers when it last touched a document. */
const dst = (): Record<string, number> => { try { return JSON.parse(rawGet.call(localStorage, 'cloud-dstamps') || '{}'); } catch { return {}; } };
const setDst = (id: string, t: number) => { const d = dst(); d[id] = t; rawSet.call(localStorage, 'cloud-dstamps', JSON.stringify(d)); };
const lt = (r: Resume, d = dst()) => Math.max(ms(r.updated) || 0, d[r.id] || 0);
const rowOf = async (r: Resume, key: CryptoKey | null) => ({ user_id: session()!.user.id, id: r.id, content: key ? await seal(JSON.stringify(r), key) : r, deleted: false, updated_at: iso(lt(r) || Date.now()) });
async function upsert(table: 'docs' | 'prefs', rows: object[], conflict: string) {
  for (let i = 0; i < rows.length; i += 4) await rest(`${table}?on_conflict=${conflict}`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 4)) });
}
async function syncDocs(key: CryptoKey | null): Promise<{ pulled: number; pushed: number; removed: number }> {
  const local = await store.listResumes(), ds = dst(), lm = new Map(local.map(r => [r.id, r]));
  const remote = await pages<{ id: string; updated_at: string; deleted: boolean }>('docs', 'id,updated_at,deleted'), rm = new Set(remote.map(r => r.id));
  const stampOf = new Map(remote.map(r => [r.id, r.updated_at])), pull: string[] = [], push: Resume[] = [], drop: string[] = [], open = new Set(skipIds());
  for (const r of remote) {
    const l = lm.get(r.id), rt = ms(r.updated_at);
    if (r.deleted) { if (l) { if (lt(l, ds) > rt + 1) push.push(l); else if (!open.has(l.id)) drop.push(l.id); } continue; }
    if (!l) pull.push(r.id);
    else if (rt > lt(l, ds) + 1) { if (!open.has(r.id)) pull.push(r.id); }
    else if (lt(l, ds) > rt + 1) push.push(l);
  }
  for (const l of local) if (!rm.has(l.id)) push.push(l);
  let pulled = 0;
  applying = true;
  try {
    for (let i = 0; i < pull.length; i += 6) {
      const ids = pull.slice(i, i + 6).map(x => `"${x.replace(/"/g, '')}"`).join(',');
      const rows: { id: string; content: Resume; deleted: boolean }[] = await (await rest(`docs?select=id,content,deleted&id=in.(${ids})`)).json();
      for (const row of rows) {
        if (row.deleted || !row.content || typeof row.content !== 'object') continue;
        const c: Resume = isEnv(row.content) ? JSON.parse(await unseal(row.content, key)) : row.content;
        if (typeof c.id === 'string') { await store.saveResume(c); setDst(c.id, ms(stampOf.get(row.id) || '') || Date.now()); pulled++; }
      }
    }
    for (const id of drop) await store.deleteResume(id);
  } finally { applying = false; }
  if (push.length) await upsert('docs', await Promise.all(push.map(r => rowOf(r, key))), 'user_id,id');
  return { pulled, pushed: push.length, removed: drop.length };
}

/* ---------- settings ---------- */
async function syncPrefs(key: CryptoKey | null): Promise<{ pulled: number; pushed: number }> {
  const remote = await pages<{ key: string; value: unknown; updated_at: string }>('prefs', 'key,value,updated_at');
  for (const r of remote) if (r.key !== MARK && isEnv(r.value)) r.value = await unseal(r.value, key);
  const rm = new Map(remote.map(r => [r.key, r]));
  const st = stamps(), push: { key: string; value: string; at: number }[] = [];
  let pulled = 0;
  const apply = (k: string, v: string, at: number) => { applying = true; try { rawSet.call(localStorage, k, v); } finally { applying = false; } st[k] = at; pulled++; };
  for (const k of new Set([...rm.keys(), ...Array.from(SYNC_KEYS).filter(x => rawGet.call(localStorage, x) !== null)])) {
    if (!SYNC_KEYS.has(k)) continue;
    const lv: string | null = rawGet.call(localStorage, k), r = rm.get(k), rv = typeof r?.value === 'string' ? r.value : r ? JSON.stringify(r.value) : null;
    if (r && rv !== null && lv === null) { apply(k, rv, ms(r.updated_at)); continue; }
    if (r && rv !== null && lv !== null) {
      const rt = ms(r.updated_at);
      if (rv === lv) { st[k] = rt; continue; }
      const ls = st[k] ?? 0;
      if (!ls) { const m = mergeValues(lv, rv); if (m !== lv) apply(k, m, Date.now()); else st[k] = Date.now(); if (m !== rv) push.push({ key: k, value: m, at: st[k] }); }
      else if (rt > ls) apply(k, rv, rt);
      else if (ls > rt) push.push({ key: k, value: lv, at: ls });
      continue;
    }
    if (lv !== null) { const at = st[k] ?? Date.now(); st[k] = at; push.push({ key: k, value: lv, at }); }
  }
  putStamps(st);
  if (push.length) await upsert('prefs', await Promise.all(push.map(async p => ({ user_id: session()!.user.id, key: p.key, value: key ? await seal(p.value, key) : p.value, updated_at: iso(p.at) }))), 'user_id,key');
  return { pulled, pushed: push.length };
}

/* ---------- running a sync ---------- */
export interface SyncResult { pulled: number; removed: number; prefs: number; pushed: number }
let running: Promise<SyncResult | null> | null = null;
/** Pull what is newer on the server, push what is newer here. Never throws: the state tells whether it worked. */
export function syncNow(): Promise<SyncResult | null> {
  if (!signedIn()) return Promise.resolve(null);
  return (running ??= (async () => {
    setState('syncing');
    try {
      const on = await encState(), key = await getKey();
      if (on && !key) throw new CloudError('passphrase needed', 'enckey');
      const d = await syncDocs(key), p = await syncPrefs(key);
      lastSync = Date.now(); rawSet.call(localStorage, 'cloud-last', String(lastSync));
      setState('idle');
      const res = { pulled: d.pulled, removed: d.removed, prefs: p.pulled, pushed: d.pushed + p.pushed };
      if (res.pulled || res.removed || res.prefs) afterPull();
      return res;
    } catch (e) {
      const c = e instanceof CloudError ? e : null;
      setState(!signedIn() ? 'off' : c?.code === 'network' ? 'offline' : 'error', c ? (c.code === 'http' ? c.message : c.code) : String(e));
      return null;
    } finally { running = null; }
  })());
}
let afterPull: () => void = () => {};
export const onPulled = (f: () => void) => { afterPull = f; };

/* ---------- changes made on this device go up quickly ---------- */
const queued = new Map<string, Resume | null>();
let docTimer: ReturnType<typeof setTimeout> | undefined;
function flushQueue() {
  docTimer = undefined;
  if (!signedIn() || !queued.size) { queued.clear(); return; }
  const items = Array.from(queued.entries()); queued.clear();
  void (async () => {
    try {
      const on = await encState(), key = await getKey();
      if (on && !key) throw new CloudError('passphrase needed', 'enckey');
      const live = await Promise.all(items.filter(([, r]) => r).map(([, r]) => rowOf(r as Resume, key))), gone = items.filter(([, r]) => !r).map(([id]) => ({ user_id: session()!.user.id, id, content: {}, deleted: true, updated_at: iso(Date.now()) }));
      if (live.length) await upsert('docs', live, 'user_id,id');
      if (gone.length) await upsert('docs', gone, 'user_id,id');
      if (state === 'offline' || state === 'error') setState('idle');
    } catch (e) { setState(e instanceof CloudError && e.code === 'network' ? 'offline' : 'error', e instanceof CloudError ? e.message : String(e)); }
  })();
}
const queue = (id: string, r: Resume | null) => { if (applying || !signedIn()) return; if (r) setDst(id, Date.now()); queued.set(id, r); clearTimeout(docTimer); docTimer = setTimeout(flushQueue, 1500); };
store.hooks.saved = r => queue(r.id, r);
store.hooks.deleted = id => queue(id, null);

let auto = false;
/** Keep in step: now, every two minutes, when the window comes back, and when the network returns. */
export function startAuto() {
  if (auto) return; auto = true;
  let last = 0;
  const go = () => { if (Date.now() - last > 20000) { last = Date.now(); void syncNow(); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
  window.addEventListener('online', go);
  setInterval(go, 120000);
  go();
}

/** Leave the account. `wipe` also clears this device's copy (documents and synced lists) without touching the server. */
export async function signOut(wipe: boolean): Promise<void> {
  const tk = session()?.access_token;
  if (tk) { try { await fetch(`${serverUrl()}/auth/v1/logout`, { method: 'POST', headers: { apikey: serverKey(), Authorization: `Bearer ${tk}` } }); } catch { /* offline: the local sign-out is what counts */ } }
  putSession(null); queued.clear(); clearTimeout(docTimer); clearTimeout(prefTimer); dropKey(); rawDel.call(localStorage, EON);
  if (wipe) {
    applying = true;
    try {
      for (const r of await store.listResumes()) await store.deleteResume(r.id);
      for (const k of SYNC_KEYS) rawDel.call(localStorage, k);
      rawDel.call(localStorage, STAMPS); rawDel.call(localStorage, 'cloud-last');
    } finally { applying = false; }
  }
  lastSync = wipe ? 0 : lastSync;
  setState('off');
}
