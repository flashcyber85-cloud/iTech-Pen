/** App lock: a code of 4 to 8 digits asked when the app opens (and whenever the lock button is pressed). Only a salted hash of the code is kept on the device. */
type T = (ar: string, fr: string, en: string) => string;

const KEY = 'appLock', FAIL = 'appLockFail';
const MIN = 4, MAX = 8, TRIES = 5, WAIT_MS = 30_000;
type Saved = { salt: string; hash: string };

const read = (): Saved | null => { try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return o && typeof o.salt === 'string' && typeof o.hash === 'string' ? o : null; } catch { return null; } };
const write = (o: Saved | null) => { try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch { /* storage unavailable */ } };
export const hasLock = () => read() !== null;
export const validPin = (p: string) => new RegExp(`^\\d{${MIN},${MAX}}$`).test(p);

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map(x => x.toString(16).padStart(2, '0')).join('');
async function digest(pin: string, salt: string): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100_000 }, key, 256);
    return hex(bits);
  }
  // Very old webview without Web Crypto: a plain mixing loop (still never stores the code itself).
  let h = 2166136261 >>> 0;
  for (let r = 0; r < 20000; r++) for (const c of `${salt}:${pin}:${r}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16);
}
async function setPin(pin: string) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); write({ salt, hash: await digest(pin, salt) }); }
async function checkPin(pin: string): Promise<boolean> { const s = read(); return !!s && (await digest(pin, s.salt)) === s.hash; }

/* ---- too many wrong codes: wait 30 seconds (kept across reloads) ---- */
const failState = (): { n: number; until: number } => { try { const o = JSON.parse(localStorage.getItem(FAIL) ?? '{}'); return { n: Number(o.n) || 0, until: Number(o.until) || 0 }; } catch { return { n: 0, until: 0 }; } };
const saveFail = (n: number, until: number) => { try { if (n || until) localStorage.setItem(FAIL, JSON.stringify({ n, until })); else localStorage.removeItem(FAIL); } catch { /* ignore */ } };
const waitLeft = () => Math.max(0, Math.ceil((failState().until - Date.now()) / 1000));

function css() {
  if (document.getElementById('applock-css')) return;
  const s = document.head.appendChild(document.createElement('style')); s.id = 'applock-css';
  s.textContent = `#applock,.alk-back{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:16px;background:var(--bg,#0b1220)}
.alk-back{z-index:99990;background:rgba(0,0,0,.6);backdrop-filter:blur(3px)}
.alk-box{width:min(380px,100%);display:grid;gap:12px;padding:22px;border-radius:18px;background:var(--card,#141c2e);color:var(--text,#e8eefc);border:1px solid var(--line,#2a3550);box-shadow:0 20px 60px rgba(0,0,0,.45)}
.alk-box h2,.alk-box p{margin:0}.alk-box .alk-ico{font-size:2.2rem;text-align:center}.alk-box h2{text-align:center;font-size:1.15rem}
.alk-box input{width:100%;text-align:center;letter-spacing:.5em;font-size:1.4rem;padding:12px;border-radius:12px;border:1px solid var(--line,#2a3550);background:var(--field,#0f1626);color:inherit}
.alk-box label{display:grid;gap:6px;font-size:.85rem;color:var(--mut,#9fb0d0)}
.alk-msg{min-height:1.3em;text-align:center;font-size:.85rem;color:#ff8d8d}.alk-msg.ok{color:#7ee0a8}
.alk-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.alk-row button{flex:1 1 120px}
.alk-box.shake{animation:alkshake .35s}@keyframes alkshake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`;
}
const digitsOnly = (el: HTMLInputElement) => el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, '').slice(0, MAX); });
const mk = (cls: string, html: string, role = 'dialog') => { const d = document.body.appendChild(document.createElement('div')); d.className = cls; d.innerHTML = html; d.setAttribute('role', role); d.setAttribute('aria-modal', 'true'); return d; };

let lockEl: HTMLElement | null = null;
/** Shows the lock screen and resolves once the right code is typed. Nothing under it is reachable until then. */
export function lockNow(U: T): Promise<void> {
  if (!hasLock()) return Promise.resolve();
  if (lockEl) return new Promise(() => { /* already locked */ });
  css();
  return new Promise<void>(done => {
    const el = lockEl = mk('', '', 'dialog'); el.id = 'applock';
    el.innerHTML = `<div class="alk-box"><div class="alk-ico" aria-hidden="true">🔒</div><h2>${U('التطبيق مقفل', 'Application verrouillée', 'App locked')}</h2>`
      + `<label>${U('أدخل رمز القفل', 'Saisissez le code', 'Enter the code')}<input type="password" inputmode="numeric" autocomplete="off" maxlength="${MAX}" dir="ltr" aria-label="${U('رمز القفل', 'Code', 'Code')}"></label>`
      + `<p class="alk-msg" aria-live="polite"></p><button type="button" class="primary">${U('فتح', 'Déverrouiller', 'Unlock')}</button></div>`;
    const box = el.firstElementChild as HTMLElement, inp = el.querySelector('input')!, msg = el.querySelector<HTMLElement>('.alk-msg')!, btn = el.querySelector('button')!;
    digitsOnly(inp); setTimeout(() => inp.focus(), 30);
    let tick = 0;
    const showWait = () => {
      clearInterval(tick); const left = waitLeft();
      btn.disabled = inp.disabled = left > 0;
      if (left > 0) { msg.textContent = U(`محاولات كثيرة خاطئة. انتظر ${left} ثانية.`, `Trop d’essais. Attendez ${left} s.`, `Too many wrong tries. Wait ${left} s.`); tick = window.setInterval(showWait, 1000); }
      else { if (msg.dataset.w) msg.textContent = ''; inp.focus(); }
      msg.dataset.w = left > 0 ? '1' : '';
    };
    const submit = async () => {
      if (waitLeft() > 0 || !inp.value) return;
      btn.disabled = true;
      const ok = await checkPin(inp.value);
      if (ok) { saveFail(0, 0); clearInterval(tick); el.remove(); lockEl = null; done(); return; }
      const n = failState().n + 1;
      saveFail(n >= TRIES ? 0 : n, n >= TRIES ? Date.now() + WAIT_MS : 0);
      inp.value = ''; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      btn.disabled = false;
      if (n >= TRIES) showWait(); else { msg.textContent = U('الرمز غير صحيح.', 'Code incorrect.', 'Wrong code.'); inp.focus(); }
    };
    btn.addEventListener('click', submit);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); });
    showWait();
  });
}

/** Window to set, change, lock now or remove the code. */
export function lockDialog(U: T, toast: (m: string) => void, refresh: () => void) {
  css();
  const back = mk('alk-back', '');
  const close = () => { back.remove(); refresh(); };
  const on = hasLock();
  const field = (id: string, label: string) => `<label>${label}<input id="${id}" type="password" inputmode="numeric" autocomplete="off" maxlength="${MAX}" dir="ltr"></label>`;
  const setForm = (title: string) => `<h2>${title}</h2><p class="muted">${U(`رمز من ${MIN} إلى ${MAX} أرقام. يُطلب عند فتح التطبيق وعند الضغط على زر القفل.`, `Code de ${MIN} à ${MAX} chiffres, demandé à l’ouverture et avec le bouton de verrouillage.`, `A ${MIN}–${MAX} digit code, asked when the app opens and when you press the lock button.`)}</p>`
    + (on ? field('alk-old', U('الرمز الحالي', 'Code actuel', 'Current code')) : '') + field('alk-new', U('الرمز الجديد', 'Nouveau code', 'New code')) + field('alk-new2', U('أعد كتابة الرمز', 'Répétez le code', 'Repeat the code'))
    + `<p class="alk-msg" aria-live="polite"></p><div class="alk-row"><button type="button" class="primary" data-a="save">${U('حفظ', 'Enregistrer', 'Save')}</button><button type="button" class="outline" data-a="cancel">${U('إلغاء', 'Annuler', 'Cancel')}</button></div>`;
  const home = () => `<div class="alk-ico" aria-hidden="true">${on ? '🔒' : '🔓'}</div><h2>${U('قفل التطبيق', 'Verrouillage de l’application', 'App lock')}</h2>`
    + `<p class="muted" style="text-align:center">${on ? U('القفل مفعّل.', 'Le verrouillage est activé.', 'The lock is on.') : U('القفل غير مفعّل.', 'Le verrouillage est désactivé.', 'The lock is off.')}</p>`
    + `<div class="alk-row">${on ? `<button type="button" class="primary" data-a="lock">${U('قفل الآن', 'Verrouiller', 'Lock now')}</button><button type="button" class="outline" data-a="change">${U('تغيير الرمز', 'Changer le code', 'Change code')}</button><button type="button" class="outline" data-a="remove">${U('إزالة القفل', 'Retirer', 'Remove lock')}</button>` : `<button type="button" class="primary" data-a="change">${U('تفعيل القفل', 'Activer', 'Turn on')}</button>`}<button type="button" class="outline" data-a="cancel">${U('إغلاق', 'Fermer', 'Close')}</button></div>`
    + `<p class="muted" style="font-size:.8rem">${U('القفل يمنع فتح التطبيق دون الرمز، لكنه لا يشفّر ملفات النسخ الاحتياطي. إن نسيتَ الرمز فلا يمكن استرجاعه.', 'Le code bloque l’accès à l’application mais ne chiffre pas les sauvegardes. Un code oublié ne peut pas être récupéré.', 'The code blocks opening the app but does not encrypt backup files. A forgotten code cannot be recovered.')}</p>`;
  const removeForm = () => `<h2>${U('إزالة القفل', 'Retirer le verrouillage', 'Remove the lock')}</h2>${field('alk-old', U('الرمز الحالي', 'Code actuel', 'Current code'))}<p class="alk-msg" aria-live="polite"></p><div class="alk-row"><button type="button" class="primary" data-a="doremove">${U('إزالة', 'Retirer', 'Remove')}</button><button type="button" class="outline" data-a="cancel">${U('إلغاء', 'Annuler', 'Cancel')}</button></div>`;
  const show = (html: string) => { back.innerHTML = `<div class="alk-box">${html}</div>`; back.querySelectorAll<HTMLInputElement>('input').forEach(digitsOnly); back.querySelector('input')?.focus(); };
  const say = (t: string, ok = false) => { const m = back.querySelector<HTMLElement>('.alk-msg'); if (m) { m.textContent = t; m.classList.toggle('ok', ok); } };
  show(home());
  back.addEventListener('click', async e => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a; if (e.target === back) { close(); return; } if (!a) return;
    const val = (id: string) => back.querySelector<HTMLInputElement>('#' + id)?.value ?? '';
    if (a === 'cancel') close();
    else if (a === 'lock') { back.remove(); refresh(); await lockNow(U); }
    else if (a === 'change') show(setForm(on ? U('تغيير الرمز', 'Changer le code', 'Change code') : U('تفعيل القفل', 'Activer le verrouillage', 'Turn on the lock')));
    else if (a === 'remove') show(removeForm());
    else if (a === 'doremove') { if (!(await checkPin(val('alk-old')))) { say(U('الرمز الحالي غير صحيح.', 'Code actuel incorrect.', 'Current code is wrong.')); return; } write(null); saveFail(0, 0); toast(U('أُزيل القفل', 'Verrouillage retiré', 'Lock removed')); close(); }
    else if (a === 'save') {
      if (on && !(await checkPin(val('alk-old')))) { say(U('الرمز الحالي غير صحيح.', 'Code actuel incorrect.', 'Current code is wrong.')); return; }
      const n = val('alk-new');
      if (!validPin(n)) { say(U(`الرمز يجب أن يكون من ${MIN} إلى ${MAX} أرقام.`, `Le code doit avoir ${MIN} à ${MAX} chiffres.`, `The code must be ${MIN}–${MAX} digits.`)); return; }
      if (n !== val('alk-new2')) { say(U('الرمزان غير متطابقين.', 'Les deux codes diffèrent.', 'The two codes do not match.')); return; }
      await setPin(n); saveFail(0, 0); toast(U('حُفظ رمز القفل', 'Code enregistré', 'Lock code saved')); close();
    }
  });
  back.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/** "Delete all data" window: a red warning, then the lock code (or a typed word when no code is set) and a tick box before the button works. */
export function wipeDialog(U: T, backupNow: () => Promise<void>, wipe: () => Promise<void>) {
  css();
  const back = mk('alk-back', '');
  const word = U('حذف', 'SUPPRIMER', 'DELETE'), locked = hasLock();
  const list = [U('جميع الوثائق المحفوظة والمحذوفات (السلة)', 'Tous les documents et la corbeille', 'All saved documents and the trash'), U('سجل الزبائن وملفاتهم المرفقة', 'Le carnet de clients et leurs fichiers joints', 'The clients book and their attached files'), U('الحقائب والأسعار والاقتراحات والقوالب والنماذج الخاصة', 'Les dossiers, tarifs, suggestions, modèles et formulaires personnels', 'File bags, prices, suggestions, templates and own models'), U('سجل النسخ والإصدارات السابقة للوثائق', 'L’historique des versions des documents', 'The version history of the documents')];
  back.innerHTML = `<div class="alk-box" style="border-color:#e5484d;box-shadow:0 0 0 2px rgba(229,72,77,.25),0 20px 60px rgba(0,0,0,.5)"><div class="alk-ico" aria-hidden="true">⚠️</div><h2 style="color:#ff6b6b">${U('تحذير: حذف جميع البيانات نهائيا', 'Attention : suppression définitive de toutes les données', 'Warning: delete all data permanently')}</h2>`
    + `<p style="font-size:.88rem">${U('سيُحذف من هذا الجهاز:', 'Sera supprimé de cet appareil :', 'This will be deleted from this device:')}</p><ul style="margin:0;padding-inline-start:20px;font-size:.85rem;display:grid;gap:3px">${list.map(x => `<li>${x}</li>`).join('')}</ul>`
    + `<p style="font-size:.85rem;color:#ff9a9a"><b>${U('لا يمكن التراجع عن هذا الإجراء ولا استرجاع البيانات بعده.', 'Cette action est irréversible : les données ne pourront pas être récupérées.', 'This cannot be undone and the data cannot be recovered.')}</b></p>`
    + `<p class="muted" style="font-size:.8rem">${U('يبقى رمز القفل والمظهر واللغة.', 'Le code de verrouillage, le style et la langue sont conservés.', 'The lock code, style and language are kept.')}</p>`
    + `<button type="button" class="outline" data-a="bk">💾 ${U('نسخة احتياطية قبل الحذف', 'Sauvegarder avant de supprimer', 'Back up before deleting')}</button>`
    + (locked ? `<label>${U('أدخل رمز القفل للتأكيد', 'Saisissez le code de verrouillage', 'Enter the lock code to confirm')}<input id="alk-wipe" type="password" inputmode="numeric" autocomplete="off" maxlength="${MAX}" dir="ltr"></label>`
      : `<label>${U(`لا يوجد رمز قفل. اكتب كلمة «${word}» للتأكيد`, `Aucun code défini. Tapez « ${word} » pour confirmer`, `No lock code set. Type “${word}” to confirm`)}<input id="alk-wipe" type="text" autocomplete="off" dir="auto" style="letter-spacing:normal;font-size:1.1rem"></label>`)
    + `<label style="display:flex;gap:8px;align-items:center;font-size:.85rem"><input type="checkbox" id="alk-ok" style="width:auto;margin:0"> ${U('أفهم أن الحذف نهائي', 'Je comprends que c’est définitif', 'I understand this is permanent')}</label>`
    + `<p class="alk-msg" aria-live="polite"></p><div class="alk-row"><button type="button" class="primary" data-a="go" style="background:#e5484d;border-color:#e5484d;color:#fff">🗑 ${U('احذف كل شيء', 'Tout supprimer', 'Delete everything')}</button><button type="button" class="outline" data-a="cancel">${U('إلغاء', 'Annuler', 'Cancel')}</button></div></div>`;
  const q = <E extends HTMLElement>(s: string) => back.querySelector<E>(s)!, msg = (t: string) => { q('.alk-msg').textContent = t; };
  if (locked) digitsOnly(q<HTMLInputElement>('#alk-wipe'));
  q<HTMLInputElement>('#alk-wipe').focus();
  back.addEventListener('click', async e => {
    if (e.target === back) { back.remove(); return; }
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'cancel') { back.remove(); return; }
    if (a === 'bk') { try { await backupNow(); msg(U('تم حفظ النسخة الاحتياطية.', 'Sauvegarde enregistrée.', 'Backup saved.')); } catch { msg(U('تعذر إنشاء النسخة الاحتياطية.', 'Échec de la sauvegarde.', 'Backup failed.')); } return; }
    if (a !== 'go') return;
    const inp = q<HTMLInputElement>('#alk-wipe'), btn = q<HTMLButtonElement>('[data-a=go]');
    if (!q<HTMLInputElement>('#alk-ok').checked) { msg(U('ضع علامة على «أفهم أن الحذف نهائي».', 'Cochez « Je comprends que c’est définitif ».', 'Tick “I understand this is permanent”.')); return; }
    if (locked) {
      const left = waitLeft(); if (left > 0) { msg(U(`محاولات كثيرة خاطئة. انتظر ${left} ثانية.`, `Trop d’essais. Attendez ${left} s.`, `Too many wrong tries. Wait ${left} s.`)); return; }
      btn.disabled = true; const ok = await checkPin(inp.value); btn.disabled = false;
      if (!ok) { const n = failState().n + 1; saveFail(n >= TRIES ? 0 : n, n >= TRIES ? Date.now() + WAIT_MS : 0); inp.value = ''; msg(U('الرمز غير صحيح.', 'Code incorrect.', 'Wrong code.')); return; }
      saveFail(0, 0);
    } else if (inp.value.trim().toLowerCase() !== word.toLowerCase()) { msg(U(`اكتب «${word}» تماما.`, `Tapez exactement « ${word} ».`, `Type “${word}” exactly.`)); return; }
    btn.disabled = true; msg(U('جارٍ الحذف…', 'Suppression…', 'Deleting…'));
    try { await wipe(); } catch { msg(U('تعذر إكمال الحذف.', 'La suppression a échoué.', 'Deleting failed.')); btn.disabled = false; }
  });
  back.addEventListener('keydown', e => { if (e.key === 'Escape') back.remove(); });
}
