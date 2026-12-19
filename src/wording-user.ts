/** صياغاتي: نماذج صياغة لنص الطلب الخطي يكتبها المستخدم (افتتاح، تكملة، ختام بكل لغة)، تظهر بجانب الصياغات الجاهزة وتُعدَّل وتُحذف. */
import { CLOSING_L, MODELS, MODEL_TXT, OPEN_L, type DLang, type ModelTxt } from './doclang';

export type Part = { open: string; extra: string; closing: string };
export type Own = { id: string; ar: string; fr: string; en: string; t: Record<DLang, Part> };
const STORE = 'ownWordings';
const emptyPart = (): Part => ({ open: '', extra: '', closing: '' });
const str = (x: unknown) => (typeof x === 'string' ? x : '');
const part = (x: any): Part => ({ open: str(x?.open), extra: str(x?.extra), closing: str(x?.closing) });
export function ownWordings(): Own[] {
  try {
    const a = JSON.parse(localStorage.getItem(STORE) ?? '[]');
    return (Array.isArray(a) ? a : []).filter(x => x && /^w[A-Za-z0-9]+$/.test(str(x.id))).map((x): Own => ({ id: x.id, ar: str(x.ar), fr: str(x.fr), en: str(x.en), t: { ar: part(x.t?.ar), fr: part(x.t?.fr), en: part(x.t?.en) } }));
  } catch { return []; }
}
const save = (list: Own[]) => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch { /* storage unavailable */ } };
export const getWording = (id: string) => ownWordings().find(x => x.id === id);

/** {الطلب} / {ask} / {demande}: what is asked; {سيدي} / {Monsieur} / {Sir}: the form of address (in the closing). */
const fill = (s: string, ask: string, l: DLang, madam: boolean) => s
  .replace(/\{(الطلب|ask|demande)\}/g, ask)
  .replace(/\{(سيدي|Monsieur|Sir)\}/g, l === 'fr' ? (madam ? 'Madame' : 'Monsieur') : l === 'en' ? (madam ? 'Madam' : 'Sir') : madam ? 'سيدتي' : 'سيدي');
const usual = {
  ar: { open: (ask: string) => `يشرفني أن أتقدم إلى سيادتكم المحترمة بطلبي هذا، والمتمثل في ${ask}.`, closing: (m: boolean) => `وفي انتظار ردكم الذي أرجو أن يكون إيجابيا، تقبلوا ${m ? 'سيدتي' : 'سيدي'} فائق عبارات التقدير والاحترام.` },
  fr: { open: OPEN_L.fr, closing: CLOSING_L.fr },
  en: { open: OPEN_L.en, closing: CLOSING_L.en },
};
function register(w: Own) {
  const name = w.ar || w.fr || w.en;
  const m = { id: w.id as never, ar: w.ar || name, fr: w.fr || name, en: w.en || name };
  const i = MODELS.findIndex(x => x.id === w.id); if (i < 0) MODELS.push(m); else MODELS[i] = m;
  for (const l of ['ar', 'fr', 'en'] as DLang[]) {
    const p = w.t[l], table = MODEL_TXT[l] as Record<string, ModelTxt>;
    if (!p.open.trim() && !p.extra.trim() && !p.closing.trim()) { delete table[w.id]; continue; }
    table[w.id] = {
      open: ask => (p.open.trim() ? fill(p.open.trim(), ask, l, false) : usual[l].open(ask)),
      extra: p.extra.trim(),
      closing: madam => (p.closing.trim() ? fill(p.closing.trim(), '', l, madam) : usual[l].closing(madam)),
    };
  }
}
function unregister(id: string) {
  const i = MODELS.findIndex(x => x.id === id); if (i >= 0) MODELS.splice(i, 1);
  for (const l of ['ar', 'fr', 'en'] as DLang[]) delete (MODEL_TXT[l] as Record<string, ModelTxt>)[id];
}
export const loadWordings = () => ownWordings().forEach(register);
export function removeWording(id: string) { save(ownWordings().filter(x => x.id !== id)); unregister(id); }

/** Cuts a finished text into opening (first line), closing (last line) and the rest (the extra paragraph), to start a wording from it. */
export function splitText(text: string): Part {
  const ls = text.split('\n').map(x => x.trim()).filter(Boolean);
  if (ls.length < 2) return { open: ls[0] ?? '', extra: '', closing: '' };
  return { open: ls[0], extra: ls.slice(1, -1).join('\n'), closing: ls[ls.length - 1] };
}

const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Dialog to add or edit a wording; resolves with its id, or null when cancelled. `init` prefills it (id present = editing that wording). */
export type Init = { id?: string; ar?: string; fr?: string; en?: string; t?: Partial<Record<DLang, Partial<Part>>> };
export function wordingDialog(init: Init = {}): Promise<string | null> {
  return new Promise(resolve => {
    const editing = !!init.id, box = document.body.appendChild(document.createElement('div')); box.className = 'modal';
    const t = (l: DLang): Part => ({ ...emptyPart(), ...(init.t?.[l] ?? {}) });
    const block = (l: DLang, dir: string) => `<div style="display:grid;gap:8px" dir="${dir}">
      <label>الافتتاح (الجملة الأولى)<textarea data-o="${l}" rows="2" dir="${dir}" placeholder="${l === 'ar' ? 'أتقدم إلى سيادتكم بطلبي هذا، والمتمثل في {الطلب}.' : l === 'fr' ? 'Je vous demande {demande}.' : 'I am writing to ask you {ask}.'}">${esc(t(l).open)}</textarea></label>
      <label>تكملة (فقرة اختيارية تحل محل العبارة المعتادة قبل الختام؛ اتركها فارغة لحذفها)<textarea data-e="${l}" rows="2" dir="${dir}">${esc(t(l).extra)}</textarea></label>
      <label>الختام<textarea data-c="${l}" rows="2" dir="${dir}" placeholder="${l === 'ar' ? 'وتقبلوا {سيدي} فائق الاحترام والتقدير.' : l === 'fr' ? 'Veuillez agréer, {Monsieur}, mes salutations distinguées.' : 'Yours faithfully,'}">${esc(t(l).closing)}</textarea></label></div>`;
    box.innerHTML = `<div role="dialog" style="max-width:560px;width:100%;display:grid;gap:10px;max-height:92vh;overflow:auto"><p><b>${editing ? '✎ تعديل الصياغة' : '➕ صياغة من عندي'}</b></p>
      <label>اسم الصياغة<input data-n value="${esc(init.ar ?? '')}" placeholder="مثلا: صياغتي المختصرة"></label>
      <p class="muted"><small>اكتب بأسلوبك. في الافتتاح استعمل {الطلب} مكان موضوع الطلب (يُملأ تلقائيا حسب النموذج)، وفي الختام {سيدي} لتصير سيدتي عند اختيار «سيدتي». ما تتركه فارغا يُكتب بالصياغة المعتادة.</small></p>
      ${block('ar', 'rtl')}
      <details><summary>Français (facultatif)</summary><label>Nom<input data-nf dir="ltr" value="${esc(init.fr ?? '')}"></label>${block('fr', 'ltr')}</details>
      <details><summary>English (optional)</summary><label>Name<input data-ne dir="ltr" value="${esc(init.en ?? '')}"></label>${block('en', 'ltr')}</details>
      <div><button type="button" class="primary" data-ok>${editing ? 'حفظ التعديل' : 'إضافة'}</button> <button type="button" data-no>إلغاء</button></div></div>`;
    const v = (s: string) => box.querySelector<HTMLInputElement | HTMLTextAreaElement>(s)!.value.trim();
    // Open the other languages when they already have text.
    for (const l of ['fr', 'en'] as DLang[]) if (t(l).open || t(l).extra || t(l).closing) box.querySelector<HTMLDetailsElement>(`[data-o="${l}"]`)!.closest('details')!.open = true;
    const done = (id: string | null) => { box.remove(); resolve(id); };
    box.addEventListener('click', e => {
      const el = e.target as HTMLElement;
      if (el === box || el.closest('[data-no]')) return done(null);
      if (!el.closest('[data-ok]')) return;
      const name = v('[data-n]'); if (!name) return box.querySelector<HTMLInputElement>('[data-n]')!.focus();
      const parts = (l: DLang): Part => ({ open: v(`[data-o="${l}"]`), extra: v(`[data-e="${l}"]`), closing: v(`[data-c="${l}"]`) });
      const w: Own = { id: init.id ?? `w${Date.now().toString(36)}`, ar: name, fr: v('[data-nf]'), en: v('[data-ne]'), t: { ar: parts('ar'), fr: parts('fr'), en: parts('en') } };
      const all = ownWordings(); save(all.some(x => x.id === w.id) ? all.map(x => (x.id === w.id ? w : x)) : [...all, w]); register(w);
      done(w.id);
    });
  });
}
