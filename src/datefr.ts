// Every <input type="date"> of the app is shown as a text box in the French order jj/mm/aaaa (the browser would follow the system region,
// e.g. mm/dd/yyyy). The real date input stays in the page (hidden) so the rest of the app keeps reading and writing the ISO value;
// a small calendar button still opens the native picker.
const fr = (iso: string) => iso.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3/$2/$1');
const toIso = (txt: string): string | null => {
  const m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(txt.trim()); if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3], t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : null;
};
const mask = (raw: string) => { const d = raw.replace(/\D/g, '').slice(0, 8); return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

function enhance(real: HTMLInputElement) {
  if (real.dataset.frdate) return; real.dataset.frdate = '1';
  const wrap = document.createElement('span'); wrap.className = 'dfw'; wrap.style.cssText = 'position:relative;display:flex;gap:4px;align-items:center;width:100%';
  const txt = document.createElement('input'); txt.type = 'text'; txt.className = real.className; txt.inputMode = 'numeric'; txt.placeholder = 'jj/mm/aaaa'; txt.dir = 'ltr'; txt.autocomplete = 'off'; txt.maxLength = 10; txt.style.flex = '1'; txt.style.minWidth = '0';
  txt.setAttribute('aria-label', real.getAttribute('aria-label') ?? real.closest('label')?.querySelector('span')?.textContent ?? 'jj/mm/aaaa');
  if (real.disabled) txt.disabled = true;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'outline dfpick'; btn.textContent = '📅'; btn.tabIndex = -1; btn.setAttribute('aria-label', 'Calendrier'); btn.style.cssText = 'padding:6px 9px;flex:none';
  real.parentNode!.insertBefore(wrap, real); wrap.append(txt, btn, real);
  real.tabIndex = -1; real.setAttribute('aria-hidden', 'true'); real.style.cssText = 'position:absolute;inset-inline-end:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;padding:0';
  const show = () => { txt.value = fr(real.value); txt.removeAttribute('aria-invalid'); };
  show();
  let mine = false;
  const push = (iso: string) => { mine = true; real.value = iso; real.dispatchEvent(new Event('input', { bubbles: true })); real.dispatchEvent(new Event('change', { bubbles: true })); mine = false; };
  txt.addEventListener('input', () => {
    const typed = /[\/.\-]/.test(txt.value.slice(-1)) ? txt.value : mask(txt.value); // keep separators the user pastes, otherwise add the slashes
    if (txt.value !== typed && !/[.\-]/.test(txt.value)) txt.value = typed;
    if (!txt.value.trim()) { txt.removeAttribute('aria-invalid'); if (real.value) push(''); return; }
    const iso = toIso(txt.value);
    if (iso) { txt.removeAttribute('aria-invalid'); if (iso !== real.value) push(iso); } else if (txt.value.length >= 10) txt.setAttribute('aria-invalid', 'true');
  });
  txt.addEventListener('blur', () => { if (txt.value.trim() && !toIso(txt.value)) { txt.setAttribute('aria-invalid', 'true'); } else show(); });
  btn.addEventListener('click', () => { try { (real as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); } catch { /* not allowed here */ } });
  // programmatic changes (today buttons, pickers) arrive as events on the real input
  real.addEventListener('input', () => { if (!mine) show(); });
  real.addEventListener('change', () => { if (!mine) show(); });
}

export function initFrenchDates() {
  const run = () => document.querySelectorAll<HTMLInputElement>('input[type="date"]:not([data-frdate])').forEach(enhance);
  let t = 0;
  new MutationObserver(() => { clearTimeout(t); t = window.setTimeout(run, 0); }).observe(document.body, { childList: true, subtree: true });
  run();
}
