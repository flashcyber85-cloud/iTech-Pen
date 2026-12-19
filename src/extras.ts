/** Signature and stamp pictures (kept once, placed in any document), automatic numbering of outgoing documents with its register,
 *  and the pieces shared by the client file (picture preparation). Everything stays on the device. */
import { CV, Resume, paperOf } from './model';
import { esc } from './render';

export type T = (ar: string, fr: string, en: string) => string;
export type DLang = 'ar' | 'fr' | 'en';
export interface ExCtx {
  U: T; toast: (m: string) => void;
  doc: () => { id: string; cv: CV } | null;
  kind: () => string; kindName: (k: string) => string; lang: () => DLang;
  /** The document changed: save it and redraw the preview. */
  commit: () => void;
  /** Redraw the entry form too (a field the window wrote into, such as the invoice number). */
  refresh: () => void;
  resumes: () => Resume[]; open: (id: string) => void;
}

const lsGet = <V,>(k: string, d: V): V => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) as V : d; } catch { return d; } };
const lsSet = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/* ---------------- pictures ---------------- */
/** Reads a picture file, shrinks it, and (for a signature or a stamp) turns the white paper transparent. */
export async function prepImage(file: File, o: { max?: number; clear?: boolean; jpeg?: boolean } = {}): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = url; });
    const sc = Math.min(1, (o.max ?? 700) / Math.max(img.naturalWidth, img.naturalHeight, 1));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * sc)); c.height = Math.max(1, Math.round(img.naturalHeight * sc));
    const g = c.getContext('2d')!;
    if (o.jpeg) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(img, 0, 0, c.width, c.height);
    if (o.clear) {
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const lum = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114; if (lum > 232) p[i + 3] = 0; else if (lum > 185) p[i + 3] = Math.round(p[i + 3] * (232 - lum) / 47); }
      g.putImageData(d, 0, 0);
    }
    return o.jpeg ? c.toDataURL('image/jpeg', 0.85) : c.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}

/* ---------------- signature and stamp ---------------- */
export type SigStore = { sign?: string; stamp?: string };
const SIG = 'itech-pen-sig';
export const getSig = (): SigStore => lsGet<SigStore>(SIG, {});
const setSig = (s: SigStore) => lsSet(SIG, s);

/** Adds the outgoing number line, the signature / stamp block and the chosen client files to a document's HTML.
 *  `word` = the Word export: the pictures sit side by side (no overlap) and the extra pages are left out. */
export function decorate(html: string, cv: CV, kind: string, files: Map<string, string>, word = false): string {
  const x = cv.x ?? {}; let top = '', end = '', att = '';
  if (x.outno && x.outnoShow !== '0' && kind !== 'inv' && kind !== 'cv' && kind !== 'letter') top = `<p class="ex-no" style="margin:0 0 5mm;font-weight:700;text-align:start">${esc(x.outlbl || 'N°')} ${esc(x.outno)}</p>`;
  const s = getSig(), sign = x.sigOn === '1' ? s.sign : '', stamp = x.stampOn === '1' ? s.stamp : '';
  if ((sign || stamp) && (x.free !== '1' || word)) {
    const pos = ['left', 'center', 'right'].includes(x.sigPos) ? x.sigPos : 'left', sw = Math.min(90, Math.max(10, Number(x.sigW) || 40)), tw = Math.min(90, Math.max(10, Number(x.stampW) || 32));
    const img = (src: string, w: number, st = '') => `<img src="${src}" alt="" style="width:${w}mm;height:auto;${st}">`;
    let body: string;
    if (sign && stamp && x.over === '1' && !word) { const W = Math.max(sw, tw); body = `<span style="display:inline-block;position:relative;width:${W}mm;height:${Math.round(W * 0.75)}mm">${img(stamp, tw, 'position:absolute;left:0;top:0')}${img(sign, sw, `position:absolute;left:${Math.round((W - sw) / 2)}mm;top:${Math.round(W * 0.2)}mm`)}</span>`; }
    else body = [stamp ? img(stamp, tw, 'vertical-align:middle') : '', sign ? img(sign, sw, 'vertical-align:middle;margin:0 3mm') : ''].filter(Boolean).join(' ');
    end += `<div class="ex-sig" style="margin-top:6mm;text-align:${pos};break-inside:avoid;page-break-inside:avoid">${body}</div>`;
  }
  if (!word) {
    const ids = (() => { try { const a = JSON.parse(x.attach || '[]'); return Array.isArray(a) ? a.filter((i): i is string => typeof i === 'string') : []; } catch { return []; } })();
    const h = Math.max(100, paperOf(cv).h - 45);
    for (const id of ids) { const src = files.get(id); if (src) att += `<div class="ex-att" style="break-before:column;page-break-before:always;break-inside:avoid;text-align:center"><img src="${src}" alt="" style="max-width:100%;max-height:${h}mm;object-fit:contain"></div>`; }
  }
  if (!top && !end && !att) return html;
  // Every kind of document is one <div class="cvpage …"> that is at least a page tall: the additions go inside it, not after it.
  const root = /^\s*<div\b[^>]*>/.exec(html), last = html.lastIndexOf('</div>');
  // The pictures of the client file go after the page, each one starting a new sheet.
  if (root && last > root[0].length) return html.slice(0, root[0].length) + top + html.slice(root[0].length, last) + end + html.slice(last) + att;
  return top + html + end + att;
}

/* ---------------- free placement: drag the pictures anywhere on the sheet, on the pages you choose ---------------- */
const num = (v: string | undefined, d: number) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);
/** 'all' | 'first' | 'last' | a list of sheet numbers such as "1,3"; the sheet i (from 0) of n. */
export function pageMatch(spec: string | undefined, i: number, n: number): boolean {
  const s = (spec || 'last').trim().toLowerCase();
  if (s === 'all') return true; if (s === 'first') return i === 0; if (s === 'last') return i === n - 1;
  return s.split(',').map(v => parseInt(v, 10)).filter(v => v > 0).includes(i + 1);
}
const defPos = (cv: CV, item: 'sign' | 'stamp') => { const p = paperOf(cv); return item === 'stamp' ? { x: 20, y: Math.round(p.h - 100) } : { x: 62, y: Math.round(p.h - 95) }; };
export const posOf = (cv: CV, item: 'sign' | 'stamp') => { const x = cv.x ?? {}, d = defPos(cv, item); return item === 'sign' ? { x: num(x.sigX, d.x), y: num(x.sigY, d.y) } : { x: num(x.stX, d.x), y: num(x.stY, d.y) }; };
/** The pictures of sheet i (from 0) of n when they are placed freely; empty otherwise. Goes inside the page frame, so it prints too. */
export function overlays(cv: CV, i: number, n: number): string {
  const x = cv.x ?? {}; if (x.free !== '1') return '';
  const s = getSig(); let out = '';
  const one = (item: 'sign' | 'stamp', src: string | undefined, on: boolean, spec: string | undefined, w: number) => {
    if (!on || !src || !pageMatch(spec, i, n)) return; const p = posOf(cv, item);
    out += `<img class="ex-free" data-ex="${item}" src="${src}" alt="" draggable="false" style="position:absolute;left:${p.x}mm;top:${p.y}mm;width:${w}mm;height:auto;z-index:6;touch-action:none">`;
  };
  one('stamp', s.stamp, x.stampOn === '1', x.stampPg, Math.min(90, Math.max(10, num(x.stampW, 32))));
  one('sign', s.sign, x.sigOn === '1', x.sigPg, Math.min(90, Math.max(10, num(x.sigW, 40))));
  return out;
}
/** Press and hold a picture in the preview and move it; every copy of it follows, and the place is saved with the document. */
export function initDrag(c: { doc: () => { cv: CV } | null; commit: () => void }) {
  document.addEventListener('pointerdown', e => {
    const el = (e.target as HTMLElement | null)?.closest?.('#paper .ex-free') as HTMLElement | null, d = c.doc();
    if (!el || !d || e.button > 0) return;
    e.preventDefault();
    const pg = el.closest('.pg') as HTMLElement, p = paperOf(d.cv), k = pg.getBoundingClientRect().width / p.w || 1, item = el.dataset.ex as 'sign' | 'stamp';
    const x0 = parseFloat(el.style.left) || 0, y0 = parseFloat(el.style.top) || 0, sx = e.clientX, sy = e.clientY;
    const w = el.getBoundingClientRect().width / k, h = el.getBoundingClientRect().height / k;
    const copies = [...document.querySelectorAll<HTMLElement>(`#paper .ex-free[data-ex="${item}"]`)];
    let nx = x0, ny = y0; document.body.style.userSelect = 'none'; copies.forEach(c2 => { c2.style.cursor = 'grabbing'; });
    const move = (ev: PointerEvent) => {
      nx = Math.min(Math.max(0, x0 + (ev.clientX - sx) / k), Math.max(0, p.w - w)); ny = Math.min(Math.max(0, y0 + (ev.clientY - sy) / k), Math.max(0, p.h - h));
      copies.forEach(c2 => { c2.style.left = `${nx.toFixed(1)}mm`; c2.style.top = `${ny.toFixed(1)}mm`; });
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.body.style.userSelect = '';
      const xx = (d.cv.x = d.cv.x ?? {}); const [kx, ky] = item === 'sign' ? ['sigX', 'sigY'] : ['stX', 'stY']; xx[kx] = nx.toFixed(1); xx[ky] = ny.toFixed(1); c.commit();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/* ---------------- shared small window ---------------- */
function css() {
  if (document.getElementById('extras-css')) return;
  const s = document.head.appendChild(document.createElement('style')); s.id = 'extras-css';
  s.textContent = `.ex-back{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:12px;background:rgba(0,0,0,.55);backdrop-filter:blur(2px)}
.ex-box{width:min(560px,100%);max-height:92vh;overflow:auto;display:grid;gap:12px;padding:18px;border-radius:16px;background:var(--card,#141c2e);color:var(--text,#e8eefc);border:1px solid var(--line,#2a3550);box-shadow:0 20px 60px rgba(0,0,0,.45)}
.ex-box.wide{width:min(860px,100%)}.ex-box h2,.ex-box h3,.ex-box p{margin:0}.ex-box h2{font-size:1.1rem}.ex-box h3{font-size:.95rem;color:var(--mut,#9fb0d0)}
.ex-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.ex-row>*{flex:0 1 auto}.ex-grow{flex:1 1 140px!important}
.ex-box label.exf{display:grid;gap:4px;font-size:.82rem;color:var(--mut,#9fb0d0)}.ex-box input[type=text],.ex-box input[type=number],.ex-box select,.ex-box input[type=search]{width:100%;padding:8px 10px;border-radius:10px;border:1px solid var(--line,#2a3550);background:var(--field,#0f1626);color:inherit}
.ex-box .ck{display:flex;gap:8px;align-items:center;font-size:.9rem}
.ex-pic{display:grid;gap:6px;justify-items:center;padding:10px;border:1px dashed var(--line,#2a3550);border-radius:12px;min-width:150px;flex:1 1 150px}
.ex-pic .pv{width:100%;height:84px;display:grid;place-items:center;background:repeating-conic-gradient(#ffffff14 0 25%,transparent 0 50%) 0 0/16px 16px;border-radius:8px}.ex-pic img{max-width:100%;max-height:80px}
.ex-msg{min-height:1.2em;font-size:.85rem;color:#ff8d8d}.ex-msg.ok{color:#7ee0a8}
.ex-tbl{width:100%;border-collapse:collapse;font-size:.88rem}.ex-tbl th,.ex-tbl td{padding:6px 8px;border-bottom:1px solid var(--line,#2a3550);text-align:start}.ex-tbl tr.go{cursor:pointer}.ex-tbl tr.go:hover{background:#ffffff0d}
.ex-sec{display:grid;gap:8px;padding:10px;border:1px solid var(--line,#2a3550);border-radius:12px}`;
}
export function modal(wide = false): { back: HTMLElement; box: HTMLElement; close: () => void } {
  css();
  const back = document.body.appendChild(document.createElement('div')); back.className = 'ex-back'; back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true');
  const box = back.appendChild(document.createElement('div')); box.className = 'ex-box' + (wide ? ' wide' : '');
  const close = () => back.remove();
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  back.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  return { back, box, close };
}

/* ---------------- signature / stamp window ---------------- */
export function sigDialog(c: ExCtx) {
  const d = c.doc(); if (!d) return;
  const { U } = c, { box, close } = modal();
  const draw = () => {
    const s = getSig(), x = (d.cv.x = d.cv.x ?? {});
    const pic = (kind: 'sign' | 'stamp', title: string) => `<div class="ex-pic"><b>${title}</b><div class="pv">${s[kind] ? `<img src="${s[kind]}" alt="">` : `<small class="muted">${U('لا صورة', 'Aucune image', 'No picture')}</small>`}</div><div class="ex-row"><button type="button" class="outline" data-x="up-${kind}">${s[kind] ? U('تغيير', 'Changer', 'Change') : U('رفع صورة', 'Charger', 'Upload')}</button>${s[kind] ? `<button type="button" class="outline danger" data-x="rm-${kind}">✕</button>` : ''}</div><input type="file" accept="image/*" hidden data-file="${kind}"></div>`;
    const on = (k: string, label: string, dis: boolean) => `<label class="ck"><input type="checkbox" data-k="${k}" ${x[k] === '1' ? 'checked' : ''} ${dis ? 'disabled' : ''}> ${label}</label>`;
    const pages = (k: 'sigPg' | 'stampPg', label: string, dis: boolean) => {
      const v = (x[k] || 'last'), custom = /^[\d,\s]+$/.test(v), sel = custom ? 'custom' : v;
      return `<div class="ex-row"><label class="exf ex-grow">${label}<select data-pg="${k}" ${dis ? 'disabled' : ''}>${[['last', U('الأخيرة', 'La dernière', 'The last')], ['first', U('الأولى', 'La première', 'The first')], ['all', U('كل الأوراق', 'Toutes', 'Every sheet')], ['custom', U('أوراق محددة…', 'Feuilles précises…', 'Chosen sheets…')]].map(([o, n]) => `<option value="${o}" ${sel === o ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${custom ? `<label class="exf ex-grow">${U('أرقام الأوراق (مثال: 1,3)', 'Numéros (ex. 1,3)', 'Sheet numbers (e.g. 1,3)')}<input type="text" dir="ltr" data-pgl="${k}" value="${esc(v)}" ${dis ? 'disabled' : ''}></label>` : ''}</div>`;
    };
    const range = (k: string, label: string, def: number, min: number, max: number) => `<label class="exf">${label}: <b>${Number(x[k]) || def} mm</b><input type="range" min="${min}" max="${max}" value="${Number(x[k]) || def}" data-r="${k}"></label>`;
    box.innerHTML = `<h2>✍ ${U('الإمضاء والختم', 'Signature et cachet', 'Signature and stamp')}</h2>`
      + `<p class="muted" style="font-size:.85rem">${U('ارفع الصورتين مرة واحدة (تُحفظان على هذا الجهاز) ثم أظهرهما في أي وثيقة بنقرة. الخلفية البيضاء تُزال تلقائيًا.', 'Chargez les deux images une fois (gardées sur cet appareil), puis affichez-les dans n’importe quel document. Le fond blanc est retiré automatiquement.', 'Upload the two pictures once (kept on this device), then show them in any document. The white background is removed automatically.')}</p>`
      + `<div class="ex-row">${pic('sign', U('الإمضاء', 'Signature', 'Signature'))}${pic('stamp', U('الختم', 'Cachet', 'Stamp'))}</div>`
      + `<div class="ex-sec"><h3>${U('في هذه الوثيقة', 'Dans ce document', 'In this document')}</h3>`
      + `${on('sigOn', U('إظهار الإمضاء', 'Afficher la signature', 'Show the signature'), !s.sign)}${on('stampOn', U('إظهار الختم', 'Afficher le cachet', 'Show the stamp'), !s.stamp)}`
      + `${on('free', U('مكان حر: اسحب الصورة بالفأرة داخل المعاينة', 'Placement libre : faites glisser l’image dans l’aperçu', 'Free placement: drag the picture in the preview'), !(s.sign || s.stamp))}`
      + (x.free === '1'
        ? `<small class="muted">${U('اضغط على الصورة في المعاينة واستمر بالضغط ثم حرّكها إلى المكان الذي تريده.', 'Appuyez sur l’image dans l’aperçu, maintenez, puis déplacez-la où vous voulez.', 'Press and hold the picture in the preview, then move it where you want.')}</small>`
          + pages('sigPg', U('ورقة الإمضاء', 'Feuille de la signature', 'Sheet of the signature'), !(s.sign && x.sigOn === '1')) + pages('stampPg', U('ورقة الختم', 'Feuille du cachet', 'Sheet of the stamp'), !(s.stamp && x.stampOn === '1'))
          + `<div class="ex-row"><button type="button" class="outline" data-x="reset">${U('إعادة المكان الافتراضي', 'Remettre à la place par défaut', 'Reset the places')}</button></div>`
        : `${on('over', U('الإمضاء فوق الختم (متراكبان)', 'Signature sur le cachet (superposés)', 'Signature over the stamp (overlapped)'), !(s.sign && s.stamp))}`
          + `<label class="exf">${U('المكان في الورقة', 'Place sur la feuille', 'Place on the page')}<select data-k="sigPos">${(['left', 'center', 'right'] as const).map(p => `<option value="${p}" ${(x.sigPos || 'left') === p ? 'selected' : ''}>${{ left: U('يسار', 'Gauche', 'Left'), center: U('وسط', 'Centre', 'Centre'), right: U('يمين', 'Droite', 'Right') }[p]}</option>`).join('')}</select></label>`)
      + `${range('sigW', U('عرض الإمضاء', 'Largeur de la signature', 'Signature width'), 40, 15, 90)}${range('stampW', U('عرض الختم', 'Largeur du cachet', 'Stamp width'), 32, 15, 90)}</div>`
      + `<p class="ex-msg" aria-live="polite"></p><div class="ex-row"><button type="button" class="primary" data-x="close">${U('تم', 'Terminé', 'Done')}</button></div>`;
  };
  const say = (t: string, ok = false) => { const m = box.querySelector<HTMLElement>('.ex-msg'); if (m) { m.textContent = t; m.classList.toggle('ok', ok); } };
  draw();
  box.addEventListener('click', e => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-x]')?.dataset.x; if (!a) return;
    if (a === 'close') close();
    else if (a.startsWith('up-')) box.querySelector<HTMLInputElement>(`[data-file="${a.slice(3)}"]`)?.click();
    else if (a === 'reset') { const x = (d.cv.x = d.cv.x ?? {}); for (const k of ['sigX', 'sigY', 'stX', 'stY']) delete x[k]; c.commit(); draw(); }
    else if (a.startsWith('rm-')) { const s = getSig(), k = a.slice(3) as 'sign' | 'stamp'; delete s[k]; setSig(s); if (d.cv.x) delete d.cv.x[k === 'sign' ? 'sigOn' : 'stampOn']; draw(); c.commit(); }
  });
  box.addEventListener('change', async e => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.file && el.files?.[0]) {
      const k = el.dataset.file as 'sign' | 'stamp', f = el.files[0]; el.value = '';
      try { const data = await prepImage(f, { max: 700, clear: true }), s = getSig(); s[k] = data; if (!setSig(s)) { say(U('تعذّر الحفظ: المساحة ممتلئة.', 'Enregistrement impossible : espace plein.', 'Could not save: storage is full.')); return; } (d.cv.x = d.cv.x ?? {})[k === 'sign' ? 'sigOn' : 'stampOn'] = '1'; draw(); c.commit(); say(U('حُفظت الصورة وأُظهرت في الوثيقة.', 'Image enregistrée et affichée.', 'Picture saved and shown in the document.'), true); }
      catch { say(U('تعذّر قراءة الصورة.', 'Image illisible.', 'Could not read the picture.')); }
      return;
    }
    if (el.dataset.pg) { const x = (d.cv.x = d.cv.x ?? {}); x[el.dataset.pg] = el.value === 'custom' ? '1' : el.value; c.commit(); draw(); return; }
    if (el.dataset.pgl) { const x = (d.cv.x = d.cv.x ?? {}), v = el.value.replace(/[^\d,\s]/g, '').trim(); x[el.dataset.pgl] = v || 'last'; c.commit(); draw(); return; }
    const k = el.dataset.k; if (!k) return; const x = (d.cv.x = d.cv.x ?? {});
    if (el.type === 'checkbox') { if (el.checked) x[k] = '1'; else delete x[k]; } else x[k] = el.value;
    c.commit(); if (k === 'sigOn' || k === 'stampOn' || k === 'free') draw();
  });
  box.addEventListener('input', e => { const el = e.target as HTMLInputElement; if (!el.dataset.r) return; (d.cv.x = d.cv.x ?? {})[el.dataset.r] = el.value; const b = el.parentElement?.querySelector('b'); if (b) b.textContent = `${el.value} mm`; c.commit(); });
}

/* ---------------- numbering ---------------- */
export const NUM_KINDS = ['inv', 'talab', 'honor', 'sale', 'admin', 'pay'];
type NumCfg = { on: boolean; prefix: string; pad: number; suffix: string; next: number; yearly: boolean; year: number };
const CFG = 'itech-pen-numcfg', REG = 'itech-pen-outreg';
const defCfg = (kind: string): NumCfg => ({ on: false, prefix: '', pad: 3, suffix: '/{YYYY}', next: 1, yearly: true, year: new Date().getFullYear(), ...(kind === 'inv' ? { prefix: '', pad: 4 } : {}) });
export const getCfg = (kind: string): NumCfg => ({ ...defCfg(kind), ...(lsGet<Record<string, Partial<NumCfg>>>(CFG, {})[kind] ?? {}) });
const setCfg = (kind: string, c: NumCfg) => { const all = lsGet<Record<string, NumCfg>>(CFG, {}); all[kind] = c; lsSet(CFG, all); };
export type RegEntry = { id: string; kind: string; no: string; at: string; title: string };
export const getReg = (): RegEntry[] => { const a = lsGet<unknown>(REG, []); return Array.isArray(a) ? a.filter((e): e is RegEntry => !!e && typeof (e as RegEntry).id === 'string' && typeof (e as RegEntry).no === 'string') : []; };
const setReg = (r: RegEntry[]) => lsSet(REG, r);
const year = () => new Date().getFullYear();
export const formatNo = (c: NumCfg, y = year()) => `${c.prefix}${String(c.next).padStart(Math.min(8, Math.max(1, c.pad)), '0')}${c.suffix.replace(/\{YYYY\}/g, String(y)).replace(/\{YY\}/g, String(y).slice(2))}`;
const noOf = (cv: CV, kind: string) => (kind === 'inv' ? cv.inv.no : cv.x?.outno) ?? '';
function note(id: string, kind: string, no: string, title: string) {
  const r = getReg().filter(e => e.id !== id);
  if (no.trim()) r.unshift({ id, kind, no: no.trim(), at: new Date().toISOString(), title });
  setReg(r.slice(0, 5000));
}
/** Takes the next number of this kind (a new year restarts at 1 when the yearly reset is on) and writes it into the document. */
export function assignNumber(d: { id: string; cv: CV }, kind: string, lang: DLang, title = ''): string {
  const cfg = getCfg(kind), y = year();
  if (cfg.yearly && cfg.year !== y) { cfg.next = 1; cfg.year = y; }
  const no = formatNo(cfg, y); cfg.next += 1; cfg.year = y; setCfg(kind, cfg);
  if (kind === 'inv') d.cv.inv.no = no; else { const x = (d.cv.x = d.cv.x ?? {}); x.outno = no; x.outlbl = lang === 'ar' ? 'رقم:' : 'N° :'; }
  note(d.id, kind, no, title); return no;
}
/** A new document gets its number at once when the automatic numbering of its kind is on. */
export function autoAssign(d: { id: string; cv: CV }, kind: string, lang: DLang): boolean {
  if (!NUM_KINDS.includes(kind) || !getCfg(kind).on) return false;
  assignNumber(d, kind, lang); return true;
}
/** Keeps the register in step when the number of an open document is typed by hand. */
export function syncNumber(d: { id: string; cv: CV }, kind: string, title: string) {
  if (!NUM_KINDS.includes(kind)) return; const no = noOf(d.cv, kind), cur = getReg().find(e => e.id === d.id);
  if ((cur?.no ?? '') !== no.trim()) note(d.id, kind, no, title);
}

export function numberDialog(c: ExCtx) {
  const d = c.doc(); if (!d) return; const kind = c.kind(), { U } = c;
  if (!NUM_KINDS.includes(kind)) { c.toast(U('هذا النوع من الوثائق لا يُرقَّم.', 'Ce type de pièce n’est pas numéroté.', 'This kind of document is not numbered.')); return; }
  const { box, close } = modal();
  const title = () => d.cv.inv.client?.split('\n')[0] || d.cv.talab.name || d.cv.admin.aName || d.cv.pay.name || d.cv.honor.name || d.cv.sale.aName || '';
  const draw = () => {
    const cfg = getCfg(kind), x = d.cv.x ?? {};
    box.innerHTML = `<h2>🔢 ${U('ترقيم الوثيقة', 'Numérotation', 'Document numbering')} — ${esc(c.kindName(kind))}</h2>`
      + `<div class="ex-sec"><label class="exf">${U('رقم هذه الوثيقة', 'Numéro de ce document', 'Number of this document')}<input type="text" dir="ltr" data-no value="${esc(noOf(d.cv, kind))}" placeholder="${esc(formatNo(cfg))}"></label>`
      + `<div class="ex-row"><button type="button" class="primary" data-x="assign">${U('أعطِني الرقم التالي', 'Donner le numéro suivant', 'Give the next number')}</button><button type="button" class="outline" data-x="clear">${U('إزالة الرقم', 'Retirer', 'Remove')}</button></div>`
      + (kind === 'inv' ? '' : `<label class="ck"><input type="checkbox" data-show ${x.outnoShow !== '0' ? 'checked' : ''}> ${U('إظهار الرقم في أعلى الوثيقة', 'Afficher le numéro en haut du document', 'Show the number at the top of the document')}</label>`) + `</div>`
      + `<div class="ex-sec"><h3>${U('إعدادات الترقيم لهذا النوع', 'Réglages pour ce type', 'Settings for this kind')}</h3>`
      + `<label class="ck"><input type="checkbox" data-c="on" ${cfg.on ? 'checked' : ''}> ${U('ترقيم تلقائي عند إنشاء كل وثيقة جديدة', 'Numéroter automatiquement chaque nouveau document', 'Number every new document automatically')}</label>`
      + `<div class="ex-row"><label class="exf ex-grow">${U('بادئة', 'Préfixe', 'Prefix')}<input type="text" dir="ltr" data-c="prefix" value="${esc(cfg.prefix)}"></label><label class="exf ex-grow">${U('عدد الخانات', 'Chiffres', 'Digits')}<input type="number" min="1" max="8" data-c="pad" value="${cfg.pad}"></label><label class="exf ex-grow">${U('لاحقة ({YYYY} = السنة)', 'Suffixe ({YYYY} = année)', 'Suffix ({YYYY} = year)')}<input type="text" dir="ltr" data-c="suffix" value="${esc(cfg.suffix)}"></label><label class="exf ex-grow">${U('الرقم التالي', 'Prochain numéro', 'Next number')}<input type="number" min="1" data-c="next" value="${cfg.next}"></label></div>`
      + `<label class="ck"><input type="checkbox" data-c="yearly" ${cfg.yearly ? 'checked' : ''}> ${U('العودة إلى 1 مع كل سنة جديدة', 'Repartir de 1 chaque année', 'Restart at 1 every new year')}</label>`
      + `<small class="muted">${U('الرقم التالي سيكون:', 'Le prochain numéro sera :', 'The next number will be:')} <b dir="ltr">${esc(formatNo(cfg))}</b></small></div>`
      + `<div class="ex-row"><button type="button" class="outline" data-x="reg">📒 ${U('سجل الصادر', 'Registre des départs', 'Outgoing register')}</button><span class="ex-grow"></span><button type="button" class="primary" data-x="close">${U('تم', 'Terminé', 'Done')}</button></div>`;
  };
  draw();
  box.addEventListener('click', e => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-x]')?.dataset.x; if (!a) return;
    if (a === 'close') close();
    else if (a === 'assign') { assignNumber(d, kind, c.lang(), title()); c.commit(); c.refresh(); draw(); }
    else if (a === 'clear') { if (kind === 'inv') d.cv.inv.no = ''; else if (d.cv.x) { delete d.cv.x.outno; delete d.cv.x.outlbl; } note(d.id, kind, '', ''); c.commit(); c.refresh(); draw(); }
    else if (a === 'reg') { close(); registerDialog(c); }
  });
  box.addEventListener('change', e => {
    const el = e.target as HTMLInputElement;
    if (el.matches('[data-no]')) { const v = el.value.trim(); if (kind === 'inv') d.cv.inv.no = v; else { const x = (d.cv.x = d.cv.x ?? {}); if (v) { x.outno = v; x.outlbl = x.outlbl || (c.lang() === 'ar' ? 'رقم:' : 'N° :'); } else { delete x.outno; delete x.outlbl; } } syncNumber(d, kind, title()); c.commit(); c.refresh(); draw(); }
    else if (el.matches('[data-show]')) { const x = (d.cv.x = d.cv.x ?? {}); if (el.checked) delete x.outnoShow; else x.outnoShow = '0'; c.commit(); }
    else if (el.dataset.c) { const cfg = getCfg(kind), k = el.dataset.c as keyof NumCfg; if (el.type === 'checkbox') (cfg[k] as boolean) = el.checked; else if (k === 'pad' || k === 'next') (cfg[k] as number) = Math.max(1, Math.min(k === 'pad' ? 8 : 999999999, Math.round(Number(el.value) || 1))); else (cfg[k] as string) = el.value; setCfg(kind, cfg); draw(); }
  });
}

/* ---------------- outgoing register ---------------- */
export function registerDialog(c: ExCtx) {
  const { U } = c, { box, close } = modal(true); let q = '', kf = '';
  const live = (id: string) => c.resumes().find(r => r.id === id);
  const rows = () => getReg().filter(e => (!kf || e.kind === kf) && (!q || `${e.no} ${live(e.id)?.name ?? e.title}`.toLowerCase().includes(q.toLowerCase())));
  const draw = () => {
    const list = rows();
    box.innerHTML = `<h2>📒 ${U('سجل الصادر', 'Registre des départs', 'Outgoing register')}</h2>`
      + `<div class="ex-row"><input class="ex-grow" type="search" data-q value="${esc(q)}" placeholder="${U('بحث بالرقم أو الاسم…', 'Rechercher un numéro ou un nom…', 'Search a number or a name…')}"><select data-kf style="width:auto"><option value="">${U('كل الأنواع', 'Tous les types', 'All kinds')}</option>${NUM_KINDS.map(k => `<option value="${k}" ${kf === k ? 'selected' : ''}>${esc(c.kindName(k))}</option>`).join('')}</select><button type="button" class="outline" data-x="csv">⤓ CSV</button></div>`
      + (list.length ? `<div style="overflow:auto"><table class="ex-tbl"><thead><tr><th>${U('الرقم', 'N°', 'No.')}</th><th>${U('النوع', 'Type', 'Kind')}</th><th>${U('التاريخ', 'Date', 'Date')}</th><th>${U('الاسم / الموضوع', 'Nom / objet', 'Name / subject')}</th></tr></thead><tbody>${list.map(e => { const r = live(e.id); return `<tr class="${r ? 'go' : ''}" data-id="${esc(e.id)}"><td dir="ltr"><b>${esc(e.no)}</b></td><td>${esc(c.kindName(e.kind))}</td><td dir="ltr">${esc(e.at.slice(0, 10).split('-').reverse().join('/'))}</td><td>${esc(r?.name || e.title || '—')}${r ? '' : ` <small class="muted">(${U('محذوفة', 'supprimé', 'deleted')})</small>`}</td></tr>`; }).join('')}</tbody></table></div>` : `<p class="muted">${U('لا أرقام مسجّلة بعد. فعّل الترقيم من زر 🔢 داخل أي وثيقة.', 'Aucun numéro pour l’instant. Activez la numérotation avec le bouton 🔢 dans un document.', 'No numbers yet. Turn numbering on with the 🔢 button inside a document.')}</p>`)
      + `<div class="ex-row"><span class="muted ex-grow">${list.length} ${U('رقم', 'numéro(s)', 'number(s)')}</span><button type="button" class="primary" data-x="close">${U('إغلاق', 'Fermer', 'Close')}</button></div>`;
  };
  draw();
  box.addEventListener('input', e => { const el = e.target as HTMLInputElement; if (el.matches('[data-q]')) { q = el.value; const p = el.selectionStart; draw(); const n = box.querySelector<HTMLInputElement>('[data-q]'); n?.focus(); if (p !== null) n?.setSelectionRange(p, p); } });
  box.addEventListener('change', e => { const el = e.target as HTMLSelectElement; if (el.matches('[data-kf]')) { kf = el.value; draw(); } });
  box.addEventListener('click', e => {
    const t = e.target as HTMLElement, a = t.closest<HTMLElement>('[data-x]')?.dataset.x;
    if (a === 'close') close();
    else if (a === 'csv') {
      const esq = (s: string) => `"${s.replace(/"/g, '""')}"`, lines = [[U('الرقم', 'N°', 'No.'), U('النوع', 'Type', 'Kind'), U('التاريخ', 'Date', 'Date'), U('الاسم / الموضوع', 'Nom / objet', 'Name / subject')].map(esq).join(';'), ...rows().map(r => [r.no, c.kindName(r.kind), r.at.slice(0, 10), live(r.id)?.name ?? r.title].map(v => esq(String(v ?? ''))).join(';'))];
      const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })), l = document.createElement('a'); l.href = url; l.download = 'register.csv'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    } else { const tr = t.closest<HTMLElement>('tr.go'); if (tr?.dataset.id) { close(); c.open(tr.dataset.id); } }
  });
}
