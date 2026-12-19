/** بطاقة أسعار الخدمات في الرئيسية: لكل خدمة عدة أسعار (حسب عدد الأوراق مثلا). */
type Tier = { l: string; p: string };
type Svc = { n: string; t: Tier[] };
const KEY = 'priceList';
let editing = false;
const load = (): Svc[] => { try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const save = (a: Svc[]) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* storage unavailable */ } };
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** The colour of the prices is chosen for each interface style separately (stored under plc:<style>). */
const styleKey = () => `plc:${document.documentElement.dataset.ui || 'studio'}`;
const getPlc = () => { try { return localStorage.getItem(styleKey()) ?? ''; } catch { return ''; } };
const setPlc = (v: string) => { try { if (v) localStorage.setItem(styleKey(), v); else localStorage.removeItem(styleKey()); } catch { /* storage unavailable */ } };
/** Puts the colour chosen for the current style on the page (called whenever the style changes). */
export function applyPriceColor() { const c = getPlc(), s = document.documentElement.style; if (/^#[0-9a-f]{6}$/i.test(c)) s.setProperty('--plc', c); else s.removeProperty('--plc'); }
export function priceCard(U: (a: string, f: string, e: string) => string): string {
  const list = load(), title = U('أسعار الخدمات', 'Tarifs des services', 'Service prices');
  const btn = (act: string, txt: string, v = '') => `<button type="button" class="chip" data-act="${act}" data-v="${v}">${txt}</button>`;
  const body = editing
    ? list.map((s, i) => `<div class="plsvc"><div class="pltop"><input data-pl="${i}" data-f="n" value="${esc(s.n)}" placeholder="${U('نوع الخدمة', 'Service', 'Service')}">${btn('pldel', '🗑', String(i))}</div>${s.t.map((t, j) => `<div class="pltier"><input data-pl="${i}.${j}" data-f="l" value="${esc(t.l)}" placeholder="${U('الحالة (مثلا: 1–5 أوراق)', 'Cas (ex. 1–5 pages)', 'Case (e.g. 1–5 pages)')}"><input data-pl="${i}.${j}" data-f="p" inputmode="decimal" value="${esc(t.p)}" placeholder="${U('السعر', 'Prix', 'Price')}">${btn('pltdel', '✕', `${i}.${j}`)}</div>`).join('')}${btn('pltadd', `➕ ${U('سعر آخر', 'Autre prix', 'Another price')}`, String(i))}</div>`).join('') + `<p>${btn('pladd', `➕ ${U('خدمة جديدة', 'Nouveau service', 'New service')}`)}</p>`
    : list.length
      ? list.map(s => `<div class="plsvc"><b class="pltitle">${esc(s.n) || '—'}</b>${s.t.map(t => `<div class="plrow"><span>${esc(t.l)}</span><em class="plprice">${esc(t.p)}${t.p.trim() ? ` ${U('دج', 'DA', 'DZD')}` : ''}</em></div>`).join('')}</div>`).join('')
      : `<p class="sub">${U('لم تضف أسعارا بعد.', 'Aucun tarif pour le moment.', 'No prices yet.')}</p>`;
  const plc = getPlc(), colorRow = `<p class="plcolor"><label>🎨 ${U('لون الأسعار في هذا المظهر', 'Couleur des prix pour ce style', 'Price colour for this style')} <input type="color" data-plc value="${/^#[0-9a-f]{6}$/i.test(plc) ? plc : '#10b981'}"></label>${plc ? btn('plcreset', U('الأصلي', 'Défaut', 'Default')) : ''}</p>`;
  return `<section class="panel plcard" aria-label="${title}"><h3>${title}</h3>${body}${colorRow}<p>${btn('pledit', editing ? `✔ ${U('تم', 'Terminé', 'Done')}` : `✏️ ${U('تعديل الأسعار', 'Modifier les tarifs', 'Edit prices')}`)}</p></section>`;
}
/** يعيد true إذا كان الإجراء يخص الأسعار (فيعاد رسم الصفحة). */
export function priceAct(act: string, v: string): boolean {
  const a = load(), [i, j] = v.split('.').map(Number);
  if (act === 'plcreset') { setPlc(''); applyPriceColor(); }
  else if (act === 'pledit') editing = !editing;
  else if (act === 'pladd') { a.push({ n: '', t: [{ l: '', p: '' }] }); editing = true; }
  else if (act === 'pldel') a.splice(i, 1);
  else if (act === 'pltadd') a[i]?.t.push({ l: '', p: '' });
  else if (act === 'pltdel') a[i]?.t.splice(j, 1);
  else return false;
  save(a); return true;
}
document.addEventListener('input', e => {
  const el = e.target as HTMLInputElement, key = el.dataset?.pl; if (key === undefined) return;
  const a = load(), [i, j] = key.split('.').map(Number), s = a[i]; if (!s) return;
  if (el.dataset.f === 'n') s.n = el.value; else if (s.t[j]) s.t[j][el.dataset.f as 'l' | 'p'] = el.value;
  save(a);
});
document.addEventListener('input', e => {
  const el = e.target as HTMLInputElement; if (el.dataset?.plc === undefined) return;
  setPlc(el.value); applyPriceColor();
});
