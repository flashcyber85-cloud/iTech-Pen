/** نماذج المستخدم: إضافة نموذج جديد، وإخفاء (حذف) أي نموذج مع إمكانية استرجاعه. */
import { TYPES, type TalabType } from './talab';
import { TYPE_TXT } from './doclang';
import { FR_NAME, GROUPS } from './talab-more';
type Custom = { id?: string; name: string; fr: string; group: number; to: string };
const idOf = (c: Custom) => c.id ?? `u:${c.name}`;
const read = <T>(k: string): T[] => { try { const a = JSON.parse(localStorage.getItem(k) ?? '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const write = (k: string, v: unknown[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
export const hidden = () => new Set(read<string>('hiddenModels'));
function register(c: Custom) {
  const id = idOf(c), fr = c.fr || c.name;
  const t: TalabType = { id, name: c.name, group: c.group, to: c.to, merge: true, fields: ['org', 'position', 'reference', 'reason'], labels: { org: 'الجهة المرسل إليها', position: 'تكملة الموضوع' } };
  const i = TYPES.findIndex(x => x.id === id); if (i < 0) TYPES.push(t); else TYPES[i] = t;
  FR_NAME[id] = fr; TYPE_TXT.fr[id] = { name: fr, labels: { org: 'Organisme destinataire', position: 'Complément de l’objet' } };
}
export const loadModels = () => read<Custom>('customModels').forEach(register);
export const hideModel = (id: string) => write('hiddenModels', [...hidden(), id]);
export const restoreModels = () => write('hiddenModels', []);
/** نافذة إضافة نموذج؛ تعيد معرّف النموذج الجديد أو null عند الإلغاء. */
/** Add a model, or edit one the user added (editId) instead of deleting it and starting again. */
export function addModelDialog(group?: number, editId?: string): Promise<string | null> {
  return new Promise(resolve => {
    const old = editId ? read<Custom>('customModels').find(c => idOf(c) === editId) : undefined;
    const box = document.body.appendChild(document.createElement('div')); box.className = 'modal';
    box.innerHTML = `<div role="dialog" style="max-width:460px;width:100%;display:grid;gap:10px"><p><b>${old ? '✎ تعديل النموذج' : '➕ نموذج طلب جديد'}</b></p><label>عنوان النموذج<input data-n placeholder="طلب …"></label><label>العنوان بالفرنسية (اختياري)<input data-f dir="ltr" placeholder="Demande de …"></label><label>التصنيف<select data-g>${GROUPS.map((g, i) => `<option value="${i}">${g[0]}</option>`).join('')}</select></label><label>المرسل إليه<input data-t placeholder="السيد مدير"></label><div><button type="button" class="primary" data-ok>${old ? 'حفظ التعديل' : 'إضافة'}</button> <button type="button" data-no>إلغاء</button></div></div>`;
    const val = (s: string) => box.querySelector<HTMLInputElement>(s)!.value.trim();
    box.querySelector<HTMLSelectElement>('[data-g]')!.value = String(old?.group ?? group ?? GROUPS.length - 1);
    if (old) { const set = (s: string, x: string) => { box.querySelector<HTMLInputElement>(s)!.value = x; }; set('[data-n]', old.name); set('[data-f]', old.fr); set('[data-t]', old.to); }
    const done = (id: string | null) => { box.remove(); resolve(id); };
    box.addEventListener('click', e => {
      const el = e.target as HTMLElement;
      if (el === box || el.closest('[data-no]')) return done(null);
      if (!el.closest('[data-ok]')) return;
      const name = val('[data-n]'); if (!name) return box.querySelector<HTMLInputElement>('[data-n]')!.focus();
      const c: Custom = { id: old ? idOf(old) : undefined, name, fr: val('[data-f]'), group: +val('[data-g]'), to: val('[data-t]') || GROUPS[+val('[data-g]')][1] };
      const me = idOf(c), others = read<Custom>('customModels').filter(x => idOf(x) !== me);
      // The id stays the same when a model is renamed, so documents already using it keep working; two models cannot share a name.
      if (others.some(x => x.name === name)) return box.querySelector<HTMLInputElement>('[data-n]')!.focus();
      const all = read<Custom>('customModels');
      write('customModels', all.some(x => idOf(x) === me) ? all.map(x => (idOf(x) === me ? c : x)) : [...all, c]); register(c);
      write('hiddenModels', [...hidden()].filter(x => x !== me));
      done(me);
    });
  });
}
